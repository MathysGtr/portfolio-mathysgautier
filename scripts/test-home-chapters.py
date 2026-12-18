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
LABELS = ["Mes coups de cœur.", "Datajournaliste en devenir", "À la une", "Portfolio", "Dataviz", "Parcours", "Contact"]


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

        # Page /recit : sept chapitres, un seul h1 placé avant tous les h2.
        await expect(page.locator(".story-chapter")).to_have_count(7)
        await expect(page.locator("h1")).to_have_count(1)
        await expect(page.locator("#profil h1")).to_have_count(1)
        order = await page.evaluate("[...document.querySelectorAll('main h1, main h2')].map((h) => h.tagName)")
        assert order[0] == "H1" and "H1" not in order[1:], order
        nav = page.get_by_role("navigation", name="Navigation principale", exact=True).filter(visible=True)
        await expect(nav).to_have_count(1)
        links = nav.get_by_role("link")
        await expect(links).to_have_count(7)
        assert [(await links.nth(i).text_content()).strip() for i in range(7)] == LABELS
        assert not re.search(r"\d", await nav.inner_text()), "chapter nav must not show numbers"
        await expect(nav.locator('[aria-current="location"]')).to_have_count(1)
        await expect(links.nth(0)).to_have_attribute("aria-current", "location")

        # Clic sur un chapitre : défilement, focus sur son titre, point actif et ancre.
        await links.nth(4).click()
        await expect(page.locator("#dataviz")).to_be_in_viewport()
        await expect(page.locator("#dataviz h2").first).to_be_focused()
        await expect(links.nth(4)).to_have_attribute("aria-current", "location")
        await expect(page).to_have_url(BASE + "/recit#dataviz")
        await links.nth(6).focus()
        await links.nth(6).press("Enter")
        await expect(page.locator("#contact h2").first).to_be_focused()
        await expect(links.nth(6)).to_have_attribute("aria-current", "location")
        await page.screenshot(path=str(ROOT / "recit-1280.png"))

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


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        await desktop(browser)
        await mobile(browser)
        await browser.close()


asyncio.run(main())
