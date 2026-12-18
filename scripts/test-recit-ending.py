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

        # Parcours : six cartes existantes, courbe mesurée, un point par entrée, aucune année ajoutée.
        career = page.locator(".story-career")
        cards = career.locator(".story-career-list > li")
        await expect(cards).to_have_count(6)
        curve = career.locator(".story-career-curve")
        await expect(curve).to_have_attribute("aria-hidden", "true")
        assert (await curve.text_content()) == ""
        await expect(curve.locator(".story-career-dot")).to_have_count(6)
        assert float(await curve.locator("svg").evaluate("(el) => el.style.getPropertyValue('--len')")) > 100
        list_text = await career.locator(".story-career-list").text_content()
        assert list_text == "".join([await cards.nth(i).text_content() for i in range(6)]), "text added to the timeline"
        await cards.nth(2).evaluate("(el) => el.scrollIntoView({ behavior: 'instant', block: 'center' })")
        await expect(cards.nth(2)).to_have_attribute("data-active", "")
        await expect(career.locator("[data-active]")).to_have_count(2)
        await expect(curve.locator(".story-career-dot").nth(2)).to_have_attribute("data-active", "")
        await expect(cards.nth(2)).to_have_css("opacity", "1")
        await expect(cards.nth(1)).to_have_css("opacity", "0.45")
        await expect(curve).to_have_css("position", "sticky")
        progress = float(await career.evaluate("(el) => el.style.getPropertyValue('--p')"))
        assert 0.2 < progress < 0.8, progress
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
        print("1280 motion: dot phases, no iframe, project reveal, career curve and active card, contact texts and links OK")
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
        await expect(page.locator(".story-career-curve")).to_be_hidden()
        await expect(page.locator(".story-career-rail")).to_be_visible()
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
