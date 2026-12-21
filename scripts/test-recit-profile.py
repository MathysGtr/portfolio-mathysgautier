"""Chapitres « ouverture » et « profil » de /recit : mouvements, loupe, épinglage, textes inchangés."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
ROOT = Path("/tmp/browser/recit-profile")
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20000)

TEXTS = """() => ({
  h1: document.querySelector('#profil h1').textContent,
  intro: document.querySelector('#profil h1').closest('section').querySelector('p.text-muted-foreground').textContent,
  stats: [...document.querySelectorAll('#profil dt')].map((dt) => dt.textContent),
})"""
SCROLL_TO = "(top) => window.scrollTo({ top, behavior: 'instant' })"
PIN_VAR = "(name) => parseFloat(document.querySelector('.story-profile-pin').style.getPropertyValue(name))"


async def open_page(context, path):
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(BASE + path, wait_until="domcontentloaded")
    await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
    return page, errors


async def motion(browser, reference):
    context = await browser.new_context(viewport={"width": 1280, "height": 800})
    page, errors = await open_page(context, "/recit")
    try:
        # Textes : identiques à ceux de l'accueil, malgré le découpage en mots et en passages.
        assert await page.evaluate(TEXTS) == reference, "profile texts differ from /"
        await expect(page.locator("#profil h1 .story-word")).to_have_count(9)
        words = await page.evaluate("[...document.querySelectorAll('#profil h1 .story-word > span')].map((s) => s.textContent)")
        assert words == ["Fouiller", "et", "croiser", "les", "données,", "pour", "décrypter", "le", "réel."], words
        await expect(page.locator(".story-bar")).to_have_count(3)
        await expect(page.locator(".story-hl")).to_have_count(6)
        # Calques graphiques : aucun texte, masqués aux lecteurs d'écran.
        for selector in [".story-lens", ".story-title-rule", ".story-title-cross", ".story-stats-rule"]:
            layer = page.locator(selector)
            await expect(layer).to_have_count(1)
            await expect(layer).to_have_attribute("aria-hidden", "true")
            assert (await layer.text_content()) == "", selector

        # Écran A sans portrait ; scène des cercles : une image nommée, six libellés exemptés de la règle de texte.
        await expect(page.locator("#profil img")).to_have_count(0)
        venn = page.locator(".story-venn")
        await expect(venn).to_have_attribute("role", "img")
        await expect(venn).to_have_attribute("aria-label", "Double diplôme en sciences sociales et en mathématiques, spécialisation en datajournalisme")
        await expect(venn).to_have_attribute("data-text-exempt", "")
        labels = await venn.evaluate("(el) => [...el.querySelectorAll('.story-venn-label, .story-venn-word, .story-venn-chip')].map((n) => n.textContent)")
        assert labels == ["Sciences sociales", "Mathématiques", "Datajournalisme", "Investigation", "OSINT", "Analyse de données"], labels

        # Ouverture : les images reculent à la sortie, sans toucher aux cartes elles-mêmes.
        screen = page.locator(".story-profile-a")
        await expect(screen).to_have_attribute("data-in", "false")
        image = page.locator(".story-root .editorial-image").first
        await expect(image).to_have_css("opacity", "1")
        chapter = "document.querySelector('#ouverture')"
        await page.evaluate(SCROLL_TO, await page.evaluate(f"{chapter}.getBoundingClientRect().bottom + scrollY - innerHeight * 0.5"))
        await page.wait_for_function(f"parseFloat({chapter}.style.getPropertyValue('--p-out')) > 0.3")
        assert float(await image.evaluate("(el) => getComputedStyle(el).opacity")) < 0.9
        assert (await image.evaluate("(el) => getComputedStyle(el).scale")) != "1"
        assert (await page.locator(".story-root .editorial-artwork").first.evaluate("(el) => getComputedStyle(el).scale")) == "none"

        # Écran A : entrée, puis loupe qui suit le pointeur et repart seule après 1,5 s.
        await screen.evaluate("(el) => el.scrollIntoView({ behavior: 'instant' })")
        await expect(screen).to_have_attribute("data-in", "true")
        lens = page.locator(".story-lens")
        await expect(lens).to_be_visible()
        await expect(lens).not_to_have_attribute("data-lens", "pointer")
        await page.mouse.move(300, 300)
        await page.mouse.move(320, 330)
        await expect(lens).to_have_attribute("data-lens", "pointer")
        assert (await lens.evaluate("(el) => el.style.getPropertyValue('--lx')")) == "320px"
        await expect(lens).not_to_have_attribute("data-lens", "pointer")
        await expect(lens).not_to_have_attribute("data-lens", "leaving")
        assert (await lens.evaluate("(el) => el.style.getPropertyValue('--lx')")) == ""
        await page.screenshot(path=str(ROOT / "a-1280.png"))

        # Écran B : épinglé sur 240svh ; les phases avancent avec le défilement.
        pin = await page.evaluate("(() => { const r = document.querySelector('.story-profile-pin').getBoundingClientRect(); return { top: r.top + scrollY, span: r.height - innerHeight, screens: r.height / innerHeight }; })()")
        assert abs(pin["screens"] - 2.4) < 0.01, pin
        # Avant l'épinglage, les trois barres couvrent le paragraphe, même si le chapitre est déjà entré.
        await page.evaluate(SCROLL_TO, pin["top"] - 400)
        await expect(page.locator("#profil")).to_have_attribute("data-in", "true")
        await expect(page.locator(".story-profile-pin")).to_have_attribute("data-in", "false")
        for index in range(3):
            await expect(page.locator(".story-bar").nth(index)).to_have_css("background-size", "100% 100%")
        await expect(page.locator(".story-profile-c")).to_have_attribute("data-in", "false")
        assert (await page.locator("#profil dt a").first.evaluate("(el) => getComputedStyle(el).transform")) != "none"
        await page.evaluate(SCROLL_TO, pin["top"] + pin["span"] * 0.2)
        await page.wait_for_function("(() => { const k = parseFloat(document.querySelector('.story-profile-pin').style.getPropertyValue('--k1')); return k > 0 && k < 1; })()")
        assert await page.evaluate(PIN_VAR, "--k2") == 0
        # Avant 65 % : ni le mot du centre ni les pastilles. Après 65 % : le mot ; après 80 % : les pastilles.
        word = page.locator(".story-venn-word")
        chips = page.locator(".story-venn-chip")
        assert (await word.evaluate("(el) => getComputedStyle(el).transform")) != "none"
        await expect(chips.first).to_have_css("opacity", "0")
        await page.evaluate(SCROLL_TO, pin["top"] + pin["span"] * 0.7)
        await expect(word).to_have_css("transform", "matrix(1, 0, 0, 1, 0, 0)")
        await expect(chips.first).to_have_css("opacity", "0")
        await page.evaluate(SCROLL_TO, pin["top"] + pin["span"] * 0.86)
        for index in range(3):
            await expect(chips.nth(index)).to_have_css("opacity", "1")
            await expect(chips.nth(index)).to_have_css("transform", "matrix(1, 0, 0, 1, 0, 0)")
        assert (await chips.first.evaluate("(el) => getComputedStyle(el).animationDuration")) == "3.5s"
        geometry = await page.evaluate("""() => {
          const box = (s) => document.querySelector(s).getBoundingClientRect();
          const a = box('.story-venn-a'), b = box('.story-venn-b');
          const centre = (r) => r.left + r.width / 2;
          const labels = [...document.querySelectorAll('.story-venn-label')].map((n) => n.getBoundingClientRect());
          const size = (n) => parseFloat(getComputedStyle(n).fontSize);
          return {
            aOnly: labels[0].right <= b.left + 6, bOnly: labels[1].left >= a.right - 6,
            core: Math.abs(centre(box('.story-venn-core')) - (a.right + b.left) / 2) < 6,
            min: Math.min(...[...document.querySelectorAll('.story-venn-label, .story-venn-word, .story-venn-chip')].map(size)),
            inside: box('.story-venn-b').right <= innerWidth,
          };
        }""")
        assert geometry["aOnly"] and geometry["bOnly"] and geometry["core"] and geometry["inside"] and geometry["min"] >= 12, geometry
        assert (await page.locator(".story-profile-pin .story-pin").evaluate("(el) => Math.round(el.getBoundingClientRect().top)")) == 0
        await expect(page.locator(".story-profile-pin")).to_have_attribute("data-in", "true")
        await page.evaluate(SCROLL_TO, pin["top"] + pin["span"])
        await page.wait_for_function("parseFloat(document.querySelector('.story-profile-pin').style.getPropertyValue('--k4')) === 1")
        for name in ["--k1", "--k2", "--k3"]:
            assert await page.evaluate(PIN_VAR, name) == 1, name
        await expect(page.locator(".story-venn-fill")).to_have_css("opacity", "1")
        await expect(page.locator(".story-bar").first).to_have_css("background-size", "0% 100%")
        await page.screenshot(path=str(ROOT / "b-1280.png"))

        # Écran C : les chiffres apparaissent sans jamais changer de valeur.
        last = page.locator(".story-profile-c")
        await last.evaluate("(el) => el.scrollIntoView({ behavior: 'instant', block: 'center' })")
        await expect(last).to_have_attribute("data-in", "true")
        seen = set()
        for _ in range(12):
            seen.add(tuple(await page.evaluate("[...document.querySelectorAll('#profil dt')].map((dt) => dt.textContent)")))
            await page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))")
        assert seen == {tuple(reference["stats"])}, seen
        assert await page.evaluate(TEXTS) == reference
        await page.screenshot(path=str(ROOT / "c-1280.png"))
        assert not errors, errors
        print("1280 motion: texts unchanged, no portrait, text-free layers, Venn labels, opening exit, lens, pinned phases, stats OK")
    except Exception:
        await page.screenshot(path=str(ROOT / "failure-motion.png"))
        raise
    finally:
        await context.close()


async def reduced(browser, reference):
    context = await browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", is_mobile=True, has_touch=True)
    page, errors = await open_page(context, "/recit")
    try:
        assert await page.evaluate(TEXTS) == reference
        await expect(page.locator(".story-lens")).to_be_hidden()
        pin = page.locator(".story-profile-pin")
        await pin.evaluate("(el) => el.scrollIntoView({ behavior: 'instant' })")
        await page.wait_for_function("parseFloat(document.querySelector('.story-profile-pin').style.getPropertyValue('--k4')) === 1")
        assert await pin.evaluate("(el) => el.getBoundingClientRect().height < innerHeight * 1.5"), "pin must not hold the scroll in reduced motion"
        await expect(page.locator(".story-profile-pin .story-pin")).to_have_css("position", "relative")
        await expect(page.locator(".story-venn-fill")).to_have_css("opacity", "1")
        await expect(page.locator(".story-bar").first).to_have_css("background-size", "0% 100%")
        assert (await page.locator(".story-venn-fill").evaluate("(el) => getComputedStyle(el).clipPath")).startswith("circle("), "intersection must stay clipped"
        # Téléphone : cercles et pastilles au-dessus du paragraphe, état final, libellés d'au moins 12 px.
        assert await page.evaluate("Math.max(...[...document.querySelectorAll('.story-venn, .story-venn-chip')].map((n) => n.getBoundingClientRect().bottom)) <= document.querySelector('.story-profile-pin p').getBoundingClientRect().top"), "circles must sit above the paragraph"
        for index in range(3):
            await expect(page.locator(".story-venn-chip").nth(index)).to_have_css("opacity", "1")
        await expect(page.locator(".story-venn-word")).to_have_css("transform", "none")
        assert await page.evaluate("Math.min(...[...document.querySelectorAll('.story-venn-label, .story-venn-word, .story-venn-chip')].map((n) => parseFloat(getComputedStyle(n).fontSize))) >= 12")
        assert await page.evaluate("[...document.querySelectorAll('.story-venn-label, .story-venn-chip')].every((n) => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })"), "labels must stay on screen"
        await page.screenshot(path=str(ROOT / "b-390-reduced.png"))
        assert not await page.evaluate("document.documentElement.scrollWidth > innerWidth"), "horizontal overflow"
        assert not errors, errors
        print("390 reduced motion: final state, no lens, no pinning, no overflow OK")
    except Exception:
        await page.screenshot(path=str(ROOT / "failure-reduced.png"))
        raise
    finally:
        await context.close()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        page, _ = await open_page(context, "/")
        reference = await page.evaluate(TEXTS)
        await context.close()
        assert reference["stats"] == ["5", "18", "1000+"], reference
        await motion(browser, reference)
        await reduced(browser, reference)
        await browser.close()


asyncio.run(main())
