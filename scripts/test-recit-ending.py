"""Chapitres « dataviz », « parcours » et « contact » de /recit."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
ROOT = Path("/tmp/browser/recit-ending")
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20000)
SCROLL_TO = "(top) => window.scrollTo({ top, behavior: 'instant' })"
K = "(name) => parseFloat(document.querySelector('.story-dataviz').style.getPropertyValue(name))"


async def open_page(context, path):
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(BASE + path, wait_until="domcontentloaded")
    await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
    return page, errors


async def reference(browser):
    """Existing labels and texts, read on the site itself."""
    context = await browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page, _ = await open_page(context, "/")
    top = page.get_by_role("navigation", name="Navigation supérieure", exact=True)
    ref = {
        "dataviz": (await top.locator('a[href="/dataviz"]').text_content()).strip(),
        "parcours": await page.locator('#profil a[href="/parcours"]').first.text_content(),
        "contact": await page.locator('#profil a[href="/contact"]').first.text_content(),
    }
    await page.goto(BASE + "/contact", wait_until="domcontentloaded")
    await expect(page.locator("main h1")).to_be_visible()
    ref["contact_title"] = await page.locator("main h1").text_content()
    ref["topics"] = await page.locator("main h2 + ul").text_content()
    await page.goto(BASE + "/parcours", wait_until="domcontentloaded")
    await expect(page.locator("main h1")).to_be_visible()
    ref["labels"] = [await page.locator(f"#{slug} > h2").text_content() for slug in ["journalisme", "autres", "engagements", "formations"]]
    ref["counts"] = [await page.locator(f"#{slug} h4").count() for slug in ["journalisme", "autres", "engagements", "formations"]]
    await context.close()
    return ref


async def desktop(browser, ref):
    context = await browser.new_context(viewport={"width": 1280, "height": 800})
    page, errors = await open_page(context, "/recit")
    try:
        # Dataviz : ton nocturne, 64 points sans texte, trois phases, aucun cadre externe avant activation.
        chapter = page.locator("#dataviz")
        await expect(chapter).to_have_attribute("data-tone", "night")
        morph = chapter.locator(".story-dotmorph")
        await expect(morph).to_have_attribute("aria-hidden", "true")
        assert (await morph.text_content()) == ""
        await expect(morph.locator('.story-dots[data-size="l"] .story-dot')).to_have_count(64)
        await expect(morph.locator('.story-dots[data-size="s"]')).to_be_hidden()
        pin = await page.evaluate("(() => { const r = document.querySelector('.story-dataviz-pin').getBoundingClientRect(); return { top: r.top + scrollY, span: r.height - innerHeight, screens: r.height / innerHeight }; })()")
        assert abs(pin["screens"] - 4.2) < 0.01, pin
        dot = morph.locator('.story-dots[data-size="l"] .story-dot').nth(9)
        project = chapter.locator(".story-dataviz-project")
        positions = []
        for share, expected in [(0.0, (0, 0, 0)), (0.3, (1, 0, 0)), (0.6, (1, 1, 0)), (0.86, (1, 1, 1))]:
            await page.evaluate(SCROLL_TO, pin["top"] + pin["span"] * share)
            await page.wait_for_function(f"Math.abs(parseFloat(document.querySelector('.story-dataviz').style.getPropertyValue('--p')) - {share}) < 0.01")
            phases = tuple([round(await page.evaluate(K, name)) for name in ["--k1", "--k2", "--k3"]])
            assert phases == expected, (share, phases)
            positions.append(await dot.evaluate("(el) => getComputedStyle(el).transform"))
            if share == 0.0:
                await expect(project).to_have_css("visibility", "hidden")
            if share == 0.6:
                await page.screenshot(path=str(ROOT / "bars-1280.png"))
        assert len(set(positions[:3])) == 3, "dots must move between grid, cloud and bars"
        await expect(project).to_have_css("visibility", "visible")
        await expect(project).to_have_css("opacity", "1")
        await expect(chapter.locator(".story-dots").first).to_have_css("opacity", "0")
        await expect(chapter.locator("iframe")).to_have_count(0)
        link = chapter.locator('a.story-loop-link[href="/dataviz"]')
        assert (await link.text_content()).strip() == ref["dataviz"]
        await expect(link.locator("svg")).to_have_count(1)

        # Parcours : expériences (trois sous-parties) puis formations, libellés et cartes de la page Parcours.
        career = page.locator(".story-career")
        blocks = career.locator(".story-career-block")
        await expect(blocks).to_have_count(2)
        assert [await blocks.nth(i).get_attribute("data-block") for i in range(2)] == ["experiences", "formations"]
        titles = career.locator("h3.story-career-title")
        assert [await titles.nth(i).text_content() for i in range(await titles.count())] == ref["labels"]
        await expect(blocks.nth(0).locator("h3")).to_have_count(3)
        await expect(blocks.nth(1).locator("h3")).to_have_count(1)
        lists = career.locator(".story-career-list")
        assert [await lists.nth(i).locator("> li").count() for i in range(4)] == ref["counts"]
        cards = career.locator(".story-career-list > li")
        total = sum(ref["counts"])
        await expect(cards).to_have_count(total)
        # Aucun texte ajouté : le bloc ne contient que ses libellés et ses cartes.
        expected = ""
        for index in range(4):
            expected += ref["labels"][index] + await lists.nth(index).text_content()
        assert (await blocks.nth(0).text_content()) + (await blocks.nth(1).text_content()) == expected, "text added to the CV"
        # Un seul style de frise : un fil par bloc, sans texte, visible à toutes les largeurs ; plus de courbe.
        await expect(page.locator(".story-career-curve")).to_have_count(0)
        threads = career.locator(".story-career-thread")
        await expect(threads).to_have_count(2)
        for index in range(2):
            await expect(threads.nth(index)).to_be_visible()
            await expect(threads.nth(index)).to_have_attribute("aria-hidden", "true")
            assert (await threads.nth(index).text_content()) == ""
            assert await blocks.nth(index).evaluate("(el) => Math.abs(el.querySelector('.story-career-thread').getBoundingClientRect().height - el.getBoundingClientRect().height) < 1")
            await expect(threads.nth(index).locator("svg")).to_have_attribute("viewBox", "0 0 16 1000")
            await expect(threads.nth(index).locator("svg")).to_have_attribute("preserveAspectRatio", "none")
        # Teinte propre à chaque bloc, liste centrée de 48rem au plus, filet et respiration de 30svh entre les blocs.
        accents = [await blocks.nth(i).evaluate("(el) => getComputedStyle(el.querySelector('.story-career-line')).stroke") for i in range(2)]
        assert accents[0] != accents[1], accents
        assert [await blocks.nth(i).evaluate("(el) => getComputedStyle(el.querySelector('.story-career-list > li')).borderLeftColor") for i in range(2)] == accents
        assert [await blocks.nth(i).evaluate("(el) => getComputedStyle(el.querySelector('.story-career-list > li > span')).backgroundColor") for i in range(2)] == accents
        box = await blocks.nth(0).bounding_box()
        assert box["width"] == 768 and abs(box["x"] + box["width"] / 2 - 640) < 1, box
        gap = await page.evaluate("(() => { const b = document.querySelectorAll('.story-career-block'); return b[1].getBoundingClientRect().top - b[0].getBoundingClientRect().bottom; })()")
        assert abs(gap - 800 * 0.3) < 1, gap
        await expect(career.locator(".story-career-gap .story-rule")).to_have_count(1)
        # Le fil suit le défilement du bloc : 0 quand son haut atteint 60 % de l'écran, 1 quand son bas l'atteint.
        first = blocks.nth(0)
        top = await first.evaluate("(el) => el.getBoundingClientRect().top + scrollY")
        height = await first.evaluate("(el) => el.offsetHeight")
        P = "(el) => parseFloat(el.style.getPropertyValue('--p'))"
        await page.evaluate(SCROLL_TO, top - 800 * 0.6 - 2)
        await page.wait_for_function("parseFloat(document.querySelector('.story-career-block').style.getPropertyValue('--p')) === 0")
        assert await first.locator(".story-career-line").evaluate("(el) => parseFloat(getComputedStyle(el).strokeDashoffset.replace(/[^0-9.]/g, ''))") == 1
        # Lecture continue jusqu'à la moitié du bloc, pour que chaque carte croisée soit entrée.
        position = top - 800 * 0.6
        while position < top - 800 * 0.6 + height * 0.5:
            await page.evaluate(SCROLL_TO, position)
            await page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))")
            position += 300
        await page.evaluate(SCROLL_TO, top - 800 * 0.6 + height * 0.5)
        await page.wait_for_function("Math.abs(parseFloat(document.querySelector('.story-career-block').style.getPropertyValue('--p')) - 0.5) < 0.01")
        # Tête lumineuse au bout du tracé ; cartes éclairées jusqu'au point atteint, à 45 % au-delà.
        head = await first.evaluate("(el) => { const h = el.querySelector('.story-career-head').getBoundingClientRect(); return (h.top + h.height / 2 - el.getBoundingClientRect().top) / el.offsetHeight; }")
        assert abs(head - 0.5) < 0.02, head
        await expect(first.locator(".story-career-head .story-ping")).to_have_count(1)
        state = await first.evaluate("(el) => [...el.querySelectorAll('.story-career-list > li')].map((li) => ({ t: parseFloat(li.style.getPropertyValue('--t')), opacity: getComputedStyle(li).opacity, dot: (li.firstElementChild.getBoundingClientRect().top + 4 - el.getBoundingClientRect().top) / el.offsetHeight }))")
        # Une carte pas encore entrée est décalée de 24 px : la mesure tolère ce décalage.
        assert all(abs(item["t"] - item["dot"]) < 0.015 for item in state), state
        assert any(item["t"] <= 0.5 for item in state) and any(item["t"] > 0.5 for item in state), state
        for index, item in enumerate(state):
            card = first.locator(".story-career-list > li").nth(index)
            if item["t"] > 0.5:
                # Carte entrée à l'écran que le fil n'a pas encore atteinte.
                await card.evaluate("(el) => el.setAttribute('data-in', 'true')")
            await expect(card).to_have_css("opacity", "1" if item["t"] <= 0.5 else "0.45")
        await page.evaluate(SCROLL_TO, top - 800 * 0.6 + height + 2)
        await page.wait_for_function("parseFloat(document.querySelector('.story-career-block').style.getPropertyValue('--p')) === 1")
        assert await first.locator(".story-career-line").evaluate("(el) => parseFloat(getComputedStyle(el).strokeDashoffset.replace(/[^0-9.]/g, ''))") == 0
        # La carte au milieu de l'écran est la seule marquée : son point pulse.
        await cards.nth(2).evaluate("(el) => el.scrollIntoView({ behavior: 'instant', block: 'center' })")
        await expect(cards.nth(2)).to_have_attribute("data-active", "")
        await expect(career.locator("[data-active]")).to_have_count(1)
        assert (await cards.nth(2).evaluate("(el) => getComputedStyle(el.firstElementChild, '::after').animationName")) == "story-ping"
        await page.screenshot(path=str(ROOT / "career-1280.png"))
        end = page.locator('#parcours a[href="/parcours"]').last
        assert await end.text_content() == ref["parcours"]

        # Contact : titre identique sous ses barres, quatre annonces au même texte, lien existant.
        contact = page.locator("#contact")
        assert await contact.locator("h2").first.text_content() == ref["contact_title"]
        await expect(contact.locator(".story-redact-word")).to_have_count(6)
        await contact.evaluate("(el) => el.scrollIntoView({ behavior: 'instant' })")
        await expect(contact.locator(".story-contact-intro")).to_have_attribute("data-in", "true")
        assert await contact.locator(".story-ads ul").text_content() == ref["topics"]
        await expect(contact.locator(".story-ads li")).to_have_count(4)
        await expect(contact.locator(".story-ads li").first).to_have_css("border-top-style", "dashed")
        cta = contact.locator('a.story-contact-cta[href="/contact"]')
        assert await cta.text_content() == ref["contact"]
        await expect(cta.locator("svg")).to_have_count(1)
        await page.screenshot(path=str(ROOT / "contact-1280.png"))
        assert not errors, errors
        print("1280 motion: dot phases, no iframe, project reveal, two CV blocks, thread progress, lit cards, active card, contact texts and links OK")
    except Exception:
        await page.screenshot(path=str(ROOT / "failure-1280.png"))
        raise
    finally:
        await context.close()


async def mobile(browser, reduced):
    options = {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True}
    if reduced:
        options["reduced_motion"] = "reduce"
    context = await browser.new_context(**options)
    page, errors = await open_page(context, "/recit")
    try:
        await expect(page.locator('#dataviz .story-dots[data-size="s"] .story-dot')).to_have_count(40)
        await expect(page.locator('#dataviz .story-dots[data-size="l"]')).to_be_hidden()
        # Même frise que sur ordinateur : un fil par bloc, mêmes valeurs de progression.
        await expect(page.locator(".story-career-curve")).to_have_count(0)
        await expect(page.locator(".story-career-thread")).to_have_count(2)
        block = page.locator(".story-career-block").first
        top = await block.evaluate("(el) => el.getBoundingClientRect().top + scrollY")
        height = await block.evaluate("(el) => el.offsetHeight")
        await page.evaluate(SCROLL_TO, top - 844 * 0.6 + height * 0.5)
        await expect(page.locator(".story-career-thread").first).to_be_visible()
        if reduced:
            await page.wait_for_function("parseFloat(document.querySelector('.story-career-block').style.getPropertyValue('--p')) === 1")
            await expect(block.locator(".story-career-head")).to_be_hidden()
            await expect(block.locator(".story-career-list > li").last).to_have_css("opacity", "1")
        else:
            await page.wait_for_function("Math.abs(parseFloat(document.querySelector('.story-career-block').style.getPropertyValue('--p')) - 0.5) < 0.01")
        await page.screenshot(path=str(ROOT / f"career-390-{'reduced' if reduced else 'motion'}.png"))
        pin = page.locator(".story-dataviz-pin")
        await pin.evaluate("(el) => el.scrollIntoView({ behavior: 'instant' })")
        if reduced:
            assert await pin.evaluate("(el) => el.getBoundingClientRect().height < innerHeight"), "no pinning in reduced motion"
            await expect(page.locator('#dataviz .story-dots[data-size="s"]')).to_have_css("opacity", "1")
            await expect(page.locator(".story-dataviz-project")).to_be_visible()
        await page.screenshot(path=str(ROOT / f"dataviz-390-{'reduced' if reduced else 'motion'}.png"))
        assert not await page.evaluate("document.documentElement.scrollWidth > innerWidth"), "horizontal overflow"
        assert not errors, errors
        print(f"390 {'reduced' if reduced else 'motion'}: 40 dots, vertical rail, no overflow OK")
    except Exception:
        await page.screenshot(path=str(ROOT / "failure-390.png"))
        raise
    finally:
        await context.close()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        ref = await reference(browser)
        await desktop(browser, ref)
        await mobile(browser, False)
        await mobile(browser, True)
        await browser.close()


asyncio.run(main())
