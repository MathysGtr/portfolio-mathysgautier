"""Chapitres « à la une » et « portfolio » de /recit, et données légères des chapitres suivants."""
import asyncio
import re
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
ROOT = Path("/tmp/browser/recit-portfolio")
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20000)
YEAR = re.compile(r"(?:^|\D)((?:19|20)\d{2})(?!\d)")
SCROLL_TO = "(top) => window.scrollTo({ top, behavior: 'instant' })"
COVERS = "[...document.querySelectorAll('.story-card')].map((c) => parseFloat(c.style.getPropertyValue('--cover')))"


async def open_page(context, path):
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(BASE + path, wait_until="domcontentloaded")
    if path in ("/", "/recit"):
        await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
    else:
        await expect(page.locator("main h1").first).to_be_visible()
    return page, errors


async def reference(browser):
    context = await browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page, _ = await open_page(context, "/")
    home = await page.evaluate("""() => ({
      highlights: document.querySelector('[aria-labelledby="highlights-title"]').textContent,
      link: document.querySelector('.editorial-discover a[href="/portfolio"]').textContent,
    })""")
    await page.close()
    page, _ = await open_page(context, "/portfolio")
    cover = await page.evaluate("document.querySelector('main h1').parentElement.parentElement.textContent")
    await context.close()
    return {**home, "cover": cover}


async def desktop(browser, ref):
    context = await browser.new_context(viewport={"width": 1280, "height": 800})
    page, errors = await open_page(context, "/recit")
    try:
        # À la une : HomeHighlights inchangé, filet et lettrine en pur CSS, entrée propre à chaque article.
        une = page.locator("#a-la-une")
        assert await une.locator('[aria-labelledby="highlights-title"]').text_content() == ref["highlights"]
        article = une.locator("article").first
        await expect(article).to_have_attribute("data-in", "false")
        assert (await article.evaluate("(el) => getComputedStyle(el, '::before').width")) == "1px"
        assert (await une.locator("article > p").first.evaluate("(el) => getComputedStyle(el, '::first-letter').float")) == "left"
        await article.evaluate("(el) => el.scrollIntoView({ behavior: 'instant', block: 'center' })")
        await expect(article).to_have_attribute("data-in", "true")
        await expect(une.locator("figure > div").first).to_have_css("clip-path", re.compile(r"^inset\(0(px)? round"))
        await page.screenshot(path=str(ROOT / "une-1280.png"))

        # Portfolio : couverture existante, cinq fiches ArticleCard sans texte ajouté, lien existant.
        chapter = page.locator("#portfolio")
        assert await chapter.locator(".story-cover").text_content() == ref["cover"]
        await expect(chapter.locator("h1")).to_have_count(0)
        cards = chapter.locator("ol.story-stack > li.story-card")
        await expect(cards).to_have_count(5)
        await expect(chapter.locator("ol.story-stack > li.story-card > a")).to_have_count(5)
        stack_text = await chapter.locator("ol.story-stack").text_content()
        assert stack_text == "".join([await cards.nth(i).locator("> a").text_content() for i in range(5)]), "text added to the stack"
        tops = [await cards.nth(i).evaluate("(el) => parseFloat(getComputedStyle(el).top)") for i in range(5)]
        assert all(abs(top - (64 + i * 52)) < 0.5 for i, top in enumerate(tops)), tops
        assert await cards.nth(0).evaluate("(el) => getComputedStyle(el).position") == "sticky"
        tilts = [await cards.nth(i).evaluate("(el) => getComputedStyle(el).getPropertyValue('--tilt').trim()") for i in range(5)]
        assert tilts == ["-1.2", ".9", "-1.2", ".9", "-1.2"], tilts

        # Empilement : la première fiche finit recouverte, son bord supérieur reste visible sous la suivante.
        stack = await page.evaluate("(() => { const r = document.querySelector('.story-stack').getBoundingClientRect(); return { top: r.top + scrollY, height: r.height }; })()")
        for step in range(13):
            await page.evaluate(SCROLL_TO, stack["top"] - 400 + stack["height"] * 0.62 * step / 12)
            await page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))")
        await page.wait_for_function(f"(() => {{ const c = {COVERS}; return c[0] === 1 && c[4] === 0; }})()")
        boxes = [await cards.nth(i).evaluate("(el) => el.getBoundingClientRect().top") for i in range(2)]
        assert 30 < boxes[1] - boxes[0] < 70, boxes
        assert abs(float(await cards.nth(0).locator("> a").evaluate("(el) => getComputedStyle(el).opacity")) - 0.7) < 0.01
        await expect(cards.nth(0)).to_have_css("opacity", "1")
        await page.screenshot(path=str(ROOT / "stack-1280.png"))

        link = chapter.locator("a.story-loop-link")
        await expect(link).to_have_attribute("href", "/portfolio")
        assert await link.text_content() == ref["link"]
        await expect(link.locator("svg")).to_have_count(1)

        # Chapitres suivants : un projet, six jalons triés par année croissante (l'année n'est pas affichée à part).
        await expect(page.locator("#dataviz h2.font-serif")).to_have_count(1)
        periods = await page.evaluate("[...document.querySelectorAll('#parcours ol > li > div:first-of-type > p')].map((p) => p.textContent)")
        assert len(periods) == 6, periods
        years = [int(YEAR.search(period).group(1)) for period in periods]
        assert years == sorted(years), periods
        assert not errors, errors
        print("1280 motion: highlights unchanged, rule and drop cap, cover, 5-card stack, cover progress, link, 1 project, 6 sorted entries OK")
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
        cards = page.locator("#portfolio li.story-card")
        await expect(cards).to_have_count(5)
        await cards.nth(1).evaluate("(el) => el.scrollIntoView({ behavior: 'instant', block: 'center' })")
        if reduced:
            await expect(cards.nth(0)).to_have_css("position", "static")
            await expect(cards.nth(0)).to_have_css("transform", "none")
        else:
            tops = [await cards.nth(i).evaluate("(el) => parseFloat(getComputedStyle(el).top)") for i in range(5)]
            assert all(abs(top - (844 * 0.06 + i * 44)) < 0.5 for i, top in enumerate(tops)), tops
            assert await cards.nth(0).evaluate("(el) => el.offsetHeight >= innerHeight * 0.58 - 1")
            tilts = [await cards.nth(i).evaluate("(el) => getComputedStyle(el).getPropertyValue('--tilt').trim()") for i in range(2)]
            assert tilts == ["-.6", ".45"], tilts
        await page.screenshot(path=str(ROOT / f"stack-390-{'reduced' if reduced else 'motion'}.png"))
        assert not await page.evaluate("document.documentElement.scrollWidth > innerWidth"), "horizontal overflow"
        assert not errors, errors
        print(f"390 {'reduced' if reduced else 'motion'}: stack OK, no overflow")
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
