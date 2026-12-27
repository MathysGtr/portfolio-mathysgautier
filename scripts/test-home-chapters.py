"""Contrôle des deux vues : Scrollytelling à /, Onglets à /onglets, liens directs et recherche."""
import asyncio
import re
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
ROOT = Path("/tmp/browser/home-chapters")
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15000)
STORY_CODE = re.compile(r"components/story/|hooks/use-story|lib/story-|lib/recit-queries|routes/index\.tsx\?tsr-split")
FRAME = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))"
LABELS = ["Ma sélection d’articles data.", "Profil", "Portfolio", "Dataviz", "Parcours", "Contact"]


async def refuse_cookies(page):
    refuse = page.get_by_role("button", name="Refuser", exact=True)
    await expect(refuse).to_be_visible()
    await refuse.click()
    await expect(refuse).to_have_count(0)


async def desktop(browser):
    context = await browser.new_context(viewport={"width": 1280, "height": 1800}, reduced_motion="reduce", color_scheme="light")
    page = await context.new_page()
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url))
    try:
        # Une visite directe d'Onglets ne charge aucun chapitre du récit.
        await page.goto(BASE + "/onglets", wait_until="domcontentloaded")
        await refuse_cookies(page)
        await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
        top = page.get_by_role("navigation", name="Navigation supérieure", exact=True)
        group = top.get_by_role("radiogroup", name="Vue", exact=True)
        onglets = group.get_by_role("radio", name="Onglets", exact=True)
        recit = group.get_by_role("radio", name="Scrollytelling", exact=True)
        await expect(onglets).to_have_attribute("aria-checked", "true")
        await expect(top.get_by_role("link", name="Accueil", exact=True)).to_have_attribute("href", "/onglets")
        assert not [url for url in requests if STORY_CODE.search(url)], requests
        assert await page.evaluate("localStorage.getItem('mg-view')") is None

        # Le choix par défaut est le récit, sans écrire de préférence lors d'une simple visite.
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await expect(page.locator(".story-chapter")).to_have_count(6)
        await expect(recit).to_have_attribute("aria-checked", "true")
        await expect(top.get_by_role("link")).to_have_count(0)
        await expect(top.get_by_role("button", name="Rechercher sur le site", exact=True)).to_be_visible()
        await expect(page.locator(".story-lens")).to_have_count(1)
        await expect(page.locator(".story-lens")).to_be_hidden()
        await expect(page.locator("h1")).to_have_count(1)
        await expect(page.locator("#profil h1")).to_have_count(1)
        order = await page.evaluate("[...document.querySelectorAll('main h1, main h2')].map((h) => h.tagName)")
        assert order[0] == "H1" and "H1" not in order[1:], order
        nav = page.locator(".chapter-nav").get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True)
        links = nav.get_by_role("link")
        await expect(links).to_have_count(6)
        assert [await links.nth(i).get_attribute("aria-label") for i in range(6)] == LABELS
        await expect(links.locator("svg")).to_have_count(6)
        await expect(links.nth(0)).to_have_css("width", "36px")
        await expect(links.nth(0)).to_have_attribute("aria-current", "location")
        await links.nth(3).click()
        await expect(page.locator("#dataviz h2").first).to_be_focused()
        await expect(links.nth(3)).to_have_attribute("aria-current", "location")
        await expect(page).to_have_url(BASE + "/#dataviz")
        await links.nth(5).focus()
        await links.nth(5).press("Enter")
        await expect(page.locator("#contact h2").first).to_be_focused()
        await expect(links.nth(5)).to_have_attribute("aria-current", "location")
        top_button = page.get_by_role("button", name="Remonter en haut de la page", exact=True)
        await expect(top_button).to_be_visible()
        await expect(top_button).to_have_attribute("data-text-exempt", "")
        await top_button.click()
        await page.wait_for_function("scrollY === 0")
        await expect(page.locator("#ouverture")).to_be_focused()
        await expect(top_button).to_be_hidden()

        await expect(page).to_have_title("Mathys Gautier — Datajournaliste en devenir")
        await expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://mathysgautier.com/")
        await expect(page.locator('meta[property="og:url"]')).to_have_attribute("content", "https://mathysgautier.com/")
        for selector in ('meta[property="og:image"]', 'meta[name="twitter:image"]'):
            await expect(page.locator(selector)).to_have_attribute("content", "https://mathysgautier.com/og-image.jpg")
        await expect(page.locator('meta[property="og:image:width"]')).to_have_attribute("content", "1200")
        await expect(page.locator('meta[property="og:image:height"]')).to_have_attribute("content", "640")

        # Choix Onglets, rechargement, redirection de / uniquement ; bascule clavier vers le récit.
        await onglets.click()
        await expect(page).to_have_url(BASE + "/onglets")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "onglets"
        await page.reload(wait_until="domcontentloaded")
        await expect(onglets).to_have_attribute("aria-checked", "true")
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/onglets")
        await onglets.focus()
        await onglets.press("ArrowRight")
        await expect(page).to_have_url(BASE + "/")
        await expect(recit).to_have_attribute("aria-checked", "true")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "recit"
        await page.reload(wait_until="domcontentloaded")
        await expect(recit).to_have_attribute("aria-checked", "true")
        await page.goto(BASE + "/#profil", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/#profil")
        await expect(page.locator("#profil")).to_be_in_viewport()
        await page.goto(BASE + "/recit", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/")
        await expect(page.locator(".story-chapter")).to_have_count(6)
        await page.goto(BASE + "/portfolio", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/portfolio")
        await expect(page.get_by_role("main").get_by_role("heading", level=1)).to_be_visible()
        await expect(page.locator(".back-to-top")).to_have_count(0)
        await expect(page.locator('meta[property="og:image"]')).to_have_attribute("content", "https://mathysgautier.com/og-image.jpg")
        await page.screenshot(path=str(ROOT / "vues-1280.png"))
        assert not errors, errors
        print("1280 : deux vues, préférence, redirections, clavier, icônes, métadonnées OK")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(ROOT / "failure-1280.png"))
        raise
    finally:
        await context.close()


async def mobile(browser):
    context = await browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", color_scheme="light", is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await refuse_cookies(page)
        await expect(page.get_by_role("navigation", name="Navigation supérieure", exact=True)).to_be_hidden()
        dock = page.get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True).filter(has=page.get_by_role("button", name="Rechercher sur le site", exact=True))
        await expect(dock).to_have_count(1)
        await expect(dock.get_by_role("button")).to_have_count(3)
        await expect(dock.get_by_role("link")).to_have_count(0)
        await expect(dock.get_by_role("button", name="Onglets", exact=True)).to_be_visible()
        await expect(dock.get_by_role("button", name="Activer le thème sombre", exact=True)).to_be_visible()
        chapter_nav = page.locator(".chapter-nav-mobile").get_by_role("navigation", name="Navigation principale", exact=True)
        links = chapter_nav.get_by_role("link")
        await expect(links).to_have_count(6)
        await expect(links.locator("svg")).to_have_count(6)
        await expect(links.nth(0)).to_have_css("width", "32px")
        await expect(page.locator(".chapter-nav-desktop")).to_be_hidden()
        await links.nth(5).tap()
        await expect(page.locator("#contact h2").first).to_be_focused()
        await expect(links.nth(5)).to_have_attribute("aria-current", "location")
        await page.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })")
        await page.wait_for_function("parseFloat(document.querySelector('.chapter-nav').style.getPropertyValue('--story-progress')) > 0.95")
        await expect(page.locator(".chapter-nav-mobile-progress")).to_be_visible()
        top_button = page.get_by_role("button", name="Remonter en haut de la page", exact=True)
        await expect(top_button).to_be_visible()
        box, dock_box = await top_button.bounding_box(), await dock.bounding_box()
        assert box["y"] + box["height"] <= dock_box["y"], (box, dock_box)
        await page.get_by_role("button", name="Gérer mes cookies", exact=True).tap()
        banner = page.get_by_role("dialog", name="Préférences de cookies", exact=True)
        await expect(banner).to_be_visible()
        await page.wait_for_function("document.querySelector('.back-to-top').style.getPropertyValue('--cookie-lift') !== ''")
        panel, box = await banner.locator("> div").bounding_box(), await top_button.bounding_box()
        assert box["y"] + box["height"] <= panel["y"], (box, panel)
        await banner.get_by_role("button", name="Refuser", exact=True).tap()
        await expect(banner).to_have_count(0)
        await page.wait_for_function("document.querySelector('.back-to-top').style.getPropertyValue('--cookie-lift') === ''")
        await page.screenshot(path=str(ROOT / "recit-390.png"))
        assert not await page.evaluate("document.documentElement.scrollWidth > innerWidth"), "débordement sur /"
        await dock.get_by_role("button", name="Onglets", exact=True).tap()
        await expect(page).to_have_url(BASE + "/onglets")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "onglets"
        await expect(dock.get_by_role("link", name="Accueil", exact=True)).to_have_attribute("href", "/onglets")
        await dock.get_by_role("button", name="Scrollytelling", exact=True).tap()
        await expect(page).to_have_url(BASE + "/")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "recit"
        assert not errors, errors
        print("390 : dock de trois boutons, icônes tactiles, progression, cookies et deux vues OK")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(ROOT / "failure-390.png"))
        raise
    finally:
        await context.close()


async def article_anchors(browser):
    """Régression : même article replié via lien direct, recherche depuis / et recherche sur Portfolio."""
    context = await browser.new_context(viewport={"width": 1280, "height": 1800}, reduced_motion="reduce")
    page = await context.new_page()
    try:
        await page.goto(BASE + "/portfolio", wait_until="domcontentloaded")
        await refuse_cookies(page)
        folded = page.get_by_role("button", name=re.compile(r"^Voir \d+ autres? articles$"), expanded=False)
        await expect(folded.first).to_be_visible()
        button = folded.first
        panel_id = await button.get_attribute("aria-controls")
        await button.click()
        panel = page.locator(f'[id="{panel_id}"]')
        await expect(panel).to_have_attribute("aria-hidden", "false")
        article = panel.locator("li[id]").first
        await expect(article).to_be_visible()
        anchor = await article.get_attribute("id")
        title = (await article.get_by_role("heading").inner_text()).strip()
        assert anchor and title, "L'article de régression doit avoir une ancre et un titre"
        # Aucun titre ni identifiant de publication n'est figé dans le contrôle.
        await page.goto(BASE + "/portfolio", wait_until="domcontentloaded")
        await expect(page.locator(f'[id="{anchor}"]')).to_have_count(0)
        await page.goto(BASE + "/portfolio#" + anchor, wait_until="domcontentloaded")
        target = page.locator(f'[id="{anchor}"]')
        await expect(target).to_be_visible()
        await expect(target).to_be_in_viewport()
        await expect(target.locator("xpath=ancestor::div[@aria-hidden][1]")).to_have_attribute("aria-hidden", "false")
        # Les résultats doivent fonctionner depuis une autre page ET sur Portfolio déjà ouvert.
        for start in ("/", "/portfolio"):
            await page.goto(BASE + start, wait_until="domcontentloaded")
            if start == "/":
                await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
            search = page.get_by_role("button", name="Rechercher sur le site", exact=True).filter(visible=True)
            await expect(search).to_have_count(1)
            await search.click()
            dialog = page.get_by_role("dialog", name="Recherche", exact=True)
            await dialog.get_by_role("combobox").fill(title)
            result = dialog.get_by_role("option").filter(has_text=title)
            await expect(result).to_have_count(1)
            await result.click()
            await expect(dialog).to_have_count(0)
            await expect(page).to_have_url(BASE + "/portfolio#" + anchor)
            await expect(target).to_be_visible()
            await expect(target).to_be_in_viewport()
        print("Articles : lien direct et recherche, depuis / et Portfolio, ouvrent le même article replié OK")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(ROOT / "failure-article-anchor.png"))
        raise
    finally:
        await context.close()


CLS_SCRIPT = """
window.__cls = 0; window.__shifts = [];
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.hadRecentInput) continue;
    window.__cls += entry.value;
    window.__shifts.push({ value: +entry.value.toFixed(4), y: Math.round(scrollY),
      nodes: (entry.sources || []).map((s) => s.node && (s.node.nodeName + '.' + String(s.node.className || '').slice(0, 60))) });
  }
}).observe({ type: 'layout-shift', buffered: true });
"""
CHAPTER_IDS = ["ouverture", "profil", "portfolio", "dataviz", "parcours", "contact"]


async def walk(browser, width, height, reduced=False, touch=False):
    """Scroll the story chapter by chapter: progress, active chapter, errors, overflow, layout stability."""
    options = {"viewport": {"width": width, "height": height}, "reduced_motion": "reduce" if reduced else "no-preference"}
    if touch:
        options.update(is_mobile=True, has_touch=True)
    context = await browser.new_context(**options)
    await context.add_init_script(CLS_SCRIPT)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    tag = f"{width}{' reduced' if reduced else ''}"
    try:
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await refuse_cookies(page)
        await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
        links = page.locator(".chapter-nav").get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True).get_by_role("link")
        await expect(links).to_have_count(6)
        # Measured from here on: the dev server paints once without its stylesheet, on « / » as well,
        # which is not a shift of the story. What counts is the stability while reading.
        await page.evaluate("window.__cls = 0; window.__shifts = []")
        for index, chapter in enumerate(CHAPTER_IDS):
            section = f"document.getElementById('{chapter}')"
            read_p = f"parseFloat({section}.style.getPropertyValue('--p'))"
            box = await page.evaluate(f"(() => {{ const r = {section}.getBoundingClientRect(); return {{ top: r.top + scrollY, height: r.height }}; }})()")
            seen = set()
            position = box["top"] - height * 0.6
            while position < box["top"] + box["height"] - height * 0.4:
                await page.evaluate("(top) => window.scrollTo({ top, behavior: 'instant' })", max(position, 0))
                await page.evaluate(FRAME)
                seen.add(await page.evaluate(read_p))
                position += height * 0.5
            if reduced:
                assert seen == {1.0}, f"{chapter}: --p must be settled at 1 in reduced motion, got {seen}"
            else:
                assert len(seen) > 1 and max(seen) > min(seen), f"{chapter}: --p does not move ({seen})"
            # Milieu du chapitre au milieu de l'écran : c'est lui que désigne la navigation.
            await page.evaluate("(top) => window.scrollTo({ top, behavior: 'instant' })", box["top"] + box["height"] / 2 - height / 2)
            await expect(links.nth(index)).to_have_attribute("aria-current", "location")
            await expect(page.locator('.chapter-nav a[aria-current="location"]').filter(visible=True)).to_have_count(1)
        await page.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })")
        await page.evaluate(FRAME)
        assert not await page.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{tag}: horizontal overflow"
        if reduced:
            animated = await page.evaluate("[...document.querySelectorAll('[class*=\"story-\"]')].filter((el) => getComputedStyle(el).animationName !== 'none').map((el) => String(el.className))")
            assert not animated, f"animations left in reduced motion: {sorted(set(animated))}"
        cls = await page.evaluate("window.__cls")
        assert cls <= 0.01, f"{tag}: CLS {cls:.4f} > 0.01 — {await page.evaluate('window.__shifts')}"
        assert not errors, errors
        print(f"{tag}: chapters walked, --p {'settled' if reduced else 'moves'}, active chapter follows, no console error, no overflow, CLS {cls:.4f} OK")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(ROOT / f"failure-walk-{width}{'-reduced' if reduced else ''}.png"))
        raise
    finally:
        await context.close()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        await desktop(browser)
        await mobile(browser)
        await article_anchors(browser)
        await walk(browser, 1280, 1800)
        await walk(browser, 959, 954)
        await walk(browser, 390, 844, touch=True)
        await walk(browser, 390, 844, reduced=True, touch=True)
        await browser.close()


asyncio.run(main())
