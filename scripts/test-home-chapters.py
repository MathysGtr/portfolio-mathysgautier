"""Contrôle des deux vues : sélecteur, préférence mg-view, redirection et page /recit."""
import asyncio
import re
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
ROOT = Path("/tmp/browser/home-chapters")
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15000)
STORY_CODE = re.compile(r"components/story/|hooks/use-story|lib/story-|lib/recit-queries|routes/recit\.tsx\?tsr-split")
FRAME = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))"
LABELS = ["Ma sélection d’articles data.", "Datajournaliste en devenir", "Portfolio", "Dataviz", "Parcours", "Contact"]


async def refuse_cookies(page):
    refuse = page.get_by_role("button", name="Refuser", exact=True)
    await expect(refuse).to_be_visible()
    await refuse.click()
    await expect(refuse).to_have_count(0)


async def desktop(browser):
    context = await browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    page = await context.new_page()
    errors = []
    requests = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    try:
        # Vue Onglets par défaut : pas de redirection, aucun code du récit chargé.
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await refuse_cookies(page)
        top = page.get_by_role("navigation", name="Navigation supérieure", exact=True)
        group = top.get_by_role("radiogroup", name="Vue", exact=True)
        onglets = group.get_by_role("radio", name="Onglets", exact=True)
        recit = group.get_by_role("radio", name="Scrollytelling", exact=True)
        await expect(onglets).to_have_attribute("aria-checked", "true")
        await expect(recit).to_have_attribute("aria-checked", "false")
        await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
        assert page.url == BASE + "/", page.url
        loaded = [url for url in requests if STORY_CODE.search(url)]
        assert not loaded, f"story code loaded on /: {loaded}"
        assert await page.evaluate("localStorage.getItem('mg-view')") is None
        await expect(top.get_by_role("link", name="Accueil", exact=True)).to_have_attribute("href", "/")

        # « Onglets » ne déplace pas le visiteur hors de /recit.
        await onglets.click()
        assert page.url == BASE + "/", page.url

        # Bascule vers le récit : préférence écrite, navigation, lien Accueil mis à jour.
        await recit.click()
        await expect(page).to_have_url(BASE + "/recit")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "recit"
        await expect(recit).to_have_attribute("aria-checked", "true")
        await expect(top.get_by_role("link", name="Accueil", exact=True)).to_have_attribute("href", "/recit")

        # Page /recit : six chapitres, un seul h1 placé avant tous les h2.
        await expect(page.locator(".story-chapter")).to_have_count(6)
        await expect(page.locator("h1")).to_have_count(1)
        await expect(page.locator("#profil h1")).to_have_count(1)
        order = await page.evaluate("[...document.querySelectorAll('main h1, main h2')].map((h) => h.tagName)")
        assert order[0] == "H1" and "H1" not in order[1:], order
        nav = page.get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True)
        await expect(nav).to_have_count(1)
        links = nav.get_by_role("link")
        await expect(links).to_have_count(6)
        assert [(await links.nth(i).text_content()).strip() for i in range(6)] == LABELS
        assert not re.search(r"\d", await nav.inner_text()), "chapter nav must not show numbers"
        await expect(nav.locator('[aria-current="location"]')).to_have_count(1)
        await expect(links.nth(0)).to_have_attribute("aria-current", "location")

        # Clic sur un chapitre : défilement, focus sur son titre, point actif et ancre.
        await links.nth(3).click()
        await expect(page.locator("#dataviz")).to_be_in_viewport()
        await expect(page.locator("#dataviz h2").first).to_be_focused()
        await expect(links.nth(3)).to_have_attribute("aria-current", "location")
        await expect(page).to_have_url(BASE + "/recit#dataviz")
        await links.nth(5).focus()
        await links.nth(5).press("Enter")
        await expect(page.locator("#contact h2").first).to_be_focused()
        await expect(links.nth(5)).to_have_attribute("aria-current", "location")
        await page.screenshot(path=str(ROOT / "recit-1280.png"))

        # Bouton « remonter » : visible après 80 % d'un écran, sous la recherche, retour en haut et focus au début.
        top_button = page.get_by_role("button", name="Remonter en haut de la page", exact=True)
        await expect(top_button).to_be_visible()
        await expect(top_button).to_have_attribute("data-text-exempt", "")
        box = await top_button.bounding_box()
        assert round(box["width"]) == 44 and round(box["height"]) == 44, box
        assert abs(1280 - box["x"] - box["width"] - 20) < 1 and abs(900 - box["y"] - box["height"] - 20) < 1, box
        assert int(await top_button.evaluate("(el) => getComputedStyle(el).zIndex")) < 50
        await top_button.focus()
        await top_button.press("Enter")
        await page.wait_for_function("scrollY === 0")
        await expect(page.locator("#ouverture")).to_be_focused()
        await expect(top_button).to_be_hidden()
        await page.evaluate("window.scrollTo({ top: innerHeight * 0.7, behavior: 'instant' })")
        await page.evaluate(FRAME)
        await expect(top_button).to_be_hidden()
        await page.evaluate("window.scrollTo({ top: innerHeight * 0.9, behavior: 'instant' })")
        await expect(top_button).to_be_visible()
        await page.evaluate("window.scrollTo({ top: 0, behavior: 'instant' })")
        await expect(top_button).to_be_hidden()
        await page.goto(BASE + "/portfolio", wait_until="domcontentloaded")
        await expect(page.locator("main h1").first).to_be_visible()
        await expect(page.locator(".back-to-top")).to_have_count(0)
        await page.goto(BASE + "/recit", wait_until="domcontentloaded")
        await expect(page.locator(".story-chapter")).to_have_count(6)

        # Métadonnées : celles de l'accueil.
        home_title = "Mathys Gautier — Datajournaliste en devenir"
        await expect(page).to_have_title(home_title)
        await expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", "https://mathysgautier.com/")
        await expect(page.locator('meta[property="og:url"]')).to_have_attribute("content", "https://mathysgautier.com/")
        await expect(page.locator('meta[property="og:image"]')).to_have_attribute("content", "https://mathysgautier.com/og-image.jpg")
        await expect(page.locator('meta[name="twitter:image"]')).to_have_attribute("content", "https://mathysgautier.com/og-image.jpg")

        # Persistance : un rechargement garde la vue, « / » redirige en gardant l'ancre.
        await page.reload(wait_until="domcontentloaded")
        await expect(recit).to_have_attribute("aria-checked", "true")
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/recit")
        await page.goto(BASE + "/#profil", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/recit#profil")
        # La redirection ne concerne que « / ».
        await page.goto(BASE + "/portfolio", wait_until="domcontentloaded")
        await expect(page).to_have_url(BASE + "/portfolio")
        await expect(recit).to_have_attribute("aria-checked", "true")
        await onglets.click()
        await expect(onglets).to_have_attribute("aria-checked", "true")
        assert page.url == BASE + "/portfolio", page.url
        assert await page.evaluate("localStorage.getItem('mg-view')") == "onglets"

        # Retour aux onglets depuis /recit, au clavier, puis persistance.
        await page.goto(BASE + "/recit", wait_until="domcontentloaded")
        await expect(recit).to_have_attribute("aria-checked", "true")
        await recit.focus()
        await recit.press("ArrowLeft")
        await expect(page).to_have_url(BASE + "/")
        await expect(onglets).to_be_focused()
        await expect(onglets).to_have_attribute("aria-checked", "true")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "onglets"
        await page.reload(wait_until="domcontentloaded")
        await expect(onglets).to_have_attribute("aria-checked", "true")
        assert page.url == BASE + "/", page.url
        await expect(page.locator("h1")).to_have_count(1)

        # Rail des pages internes : bouton icône.
        await page.goto(BASE + "/parcours", wait_until="domcontentloaded")
        await expect(onglets).to_have_attribute("aria-checked", "true")
        await page.evaluate("window.scrollTo({ top: 600, behavior: 'instant' })")
        rail = page.get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True)
        await expect(rail.get_by_role("button", name="Scrollytelling", exact=True)).to_be_visible()
        assert not errors, errors
        print("1280: default view, no story code on /, toggle both ways, keyboard, persistence, redirect only from /, chapters, metadata OK")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(ROOT / "failure-1280.png"))
        raise
    finally:
        await context.close()


async def mobile(browser):
    context = await browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    try:
        await page.goto(BASE + "/", wait_until="domcontentloaded")
        await refuse_cookies(page)
        dock = page.get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True)
        await expect(dock).to_have_count(1)
        await expect(dock.get_by_role("button", name="Rechercher")).to_be_visible()
        await expect(dock.get_by_role("button", name="Activer le thème sombre", exact=True)).to_be_visible()
        await dock.get_by_role("button", name="Scrollytelling", exact=True).tap()
        await expect(page).to_have_url(BASE + "/recit")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "recit"
        dock = page.get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True)
        await expect(dock).to_have_count(1)
        await expect(dock.get_by_role("link", name="Accueil", exact=True)).to_have_attribute("href", "/recit")
        await expect(page.locator(".chapter-nav nav")).to_be_hidden()
        bar = page.locator(".chapter-nav > div")
        await expect(bar).to_have_count(1)
        assert (await bar.text_content()) == ""
        await page.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })")
        await page.wait_for_function("parseFloat(document.querySelector('.chapter-nav').style.getPropertyValue('--story-progress')) > 0.95")
        await expect(bar).to_be_visible()
        # Bouton « remonter » : au-dessus du dock, puis au-dessus du bandeau de cookies quand il revient.
        top_button = page.get_by_role("button", name="Remonter en haut de la page", exact=True)
        await expect(top_button).to_be_visible()
        box = await top_button.bounding_box()
        dock_box = await dock.bounding_box()
        assert abs(844 - box["y"] - box["height"] - 80) < 1, box
        assert box["y"] + box["height"] <= dock_box["y"], (box, dock_box)
        await page.evaluate("localStorage.removeItem('mg-cookie-consent'); window.dispatchEvent(new CustomEvent('mg-consent-change', { detail: null }))")
        banner = page.get_by_role("dialog", name="Préférences de cookies", exact=True)
        await expect(banner).to_be_visible()
        await page.wait_for_function("document.querySelector('.back-to-top').style.getPropertyValue('--cookie-lift') !== ''")
        panel = await banner.locator("> div").bounding_box()
        box = await top_button.bounding_box()
        assert box["y"] + box["height"] <= panel["y"], (box, panel)
        await page.screenshot(path=str(ROOT / "recit-390-banner.png"))
        await banner.get_by_role("button", name="Refuser", exact=True).tap()
        await expect(banner).to_have_count(0)
        await page.wait_for_function("document.querySelector('.back-to-top').style.getPropertyValue('--cookie-lift') === ''")
        await page.screenshot(path=str(ROOT / "recit-390.png"))
        overflow = await page.evaluate("document.documentElement.scrollWidth > innerWidth")
        assert not overflow, "horizontal overflow on /recit"
        await dock.get_by_role("button", name="Onglets", exact=True).tap()
        await expect(page).to_have_url(BASE + "/")
        assert await page.evaluate("localStorage.getItem('mg-view')") == "onglets"
        overflow = await page.evaluate("document.documentElement.scrollWidth > innerWidth")
        assert not overflow, "horizontal overflow on /"
        assert not errors, errors
        print("390: dock button both ways, progress bar without text, no overflow OK")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(ROOT / "failure-390.png"))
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
        await page.goto(BASE + "/recit", wait_until="domcontentloaded")
        await refuse_cookies(page)
        await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
        links = page.locator(".chapter-nav nav a")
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
            await expect(page.locator('.chapter-nav nav a[aria-current="location"]')).to_have_count(1)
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
        await page.screenshot(path=str(ROOT / f"failure-walk-{width}{'-reduced' if reduced else ''}.png"))
        raise
    finally:
        await context.close()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        await desktop(browser)
        await mobile(browser)
        await walk(browser, 1280, 900)
        await walk(browser, 959, 954)
        await walk(browser, 390, 844, touch=True)
        await walk(browser, 390, 844, reduced=True, touch=True)
        await browser.close()


asyncio.run(main())
