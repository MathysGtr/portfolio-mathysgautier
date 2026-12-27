"""Visual reference of the Onglets view.

  python3 scripts/visual-check.py --record   writes scripts/baseline/*.png
  python3 scripts/visual-check.py --check    fails when a capture differs

Successive viewport captures covering each public page at two sizes and both themes, with
reduced motion. --check fails when more than 0.2 % of the pixels differ (a
pixel differs when a channel moves by more than 8/255) and writes the
difference images to /tmp/browser/visual-diff.
"""
import asyncio
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
PAGES = ["/onglets", "/portfolio", "/dataviz", "/parcours", "/contact"]
VIEWPORTS = [(1280, 1800), (390, 844)]
THEMES = ["light", "dark"]
BASELINE = Path(__file__).resolve().parent / "baseline"
WORK = Path("/tmp/browser/visual-check")
DIFF = Path("/tmp/browser/visual-diff")
MAX_RATIO = 0.002
CHANNEL_TOLERANCE = 8
MASKS = [
    "header",
    'nav[aria-label="Navigation principale"]',
    "iframe",
    "video",
    ":has(> video)",
    '[role="dialog"][aria-label="Préférences de cookies"]',
]
expect.set_options(timeout=15000)

SCROLL_ALL = """async () => {
  const step = Math.max(200, window.innerHeight / 2);
  const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await frame();
  }
  window.scrollTo(0, 0);
  await frame();
}"""


def name_of(path, width, theme):
    slug = "accueil" if path == "/onglets" else path.strip("/")
    return f"{slug}-{width}-{theme}.png"


async def capture(browser, path, width, height, theme, target_dir):
    context = await browser.new_context(
        viewport={"width": width, "height": height},
        reduced_motion="reduce",
        color_scheme=theme,
        is_mobile=width < 900,
        has_touch=width < 900,
    )
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        response = await page.goto(BASE + path, wait_until="domcontentloaded")
        assert response is not None and response.status == 200, f"{path}: {response and response.status}"
        refuse = page.get_by_role("button", name="Refuser", exact=True)
        await expect(refuse).to_be_visible()
        await refuse.click()
        await expect(refuse).to_have_count(0)
        await page.evaluate(SCROLL_ALL)
        await page.evaluate("document.fonts.ready")
        await page.evaluate("""() => Promise.all([...document.images].map((image) => image.complete
          ? Promise.resolve() : new Promise((done) => {
            image.addEventListener('load', done, {once: true});
            image.addEventListener('error', done, {once: true});
          })))""")
        await expect(page.locator("html")).to_have_class("dark" if theme == "dark" else "")
        masks = [page.locator(selector) for selector in MASKS]
        if path == "/onglets":
            await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")
            masks.append(page.locator(".editorial-scene"))
        # Garder la couverture de toute la page sans capture pleine page ; anciennes
        # références conservées, nouvelles références à enregistrer explicitement.
        maximum = await page.evaluate("Math.max(0, document.documentElement.scrollHeight - innerHeight)")
        positions = sorted({*range(0, maximum + 1, height), maximum})
        names = []
        for index, position in enumerate(positions):
            await page.evaluate("(top) => window.scrollTo({top, behavior: 'instant'})", position)
            await page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
            stem = Path(name_of(path, width, theme)).stem
            name = f"{stem}-vue-{index + 1}.png"
            await page.screenshot(path=str(target_dir / name), mask=masks, animations="disabled", caret="hide")
            names.append(name)
        assert not errors, errors
        return names
    except Exception:
        print(await page.locator("body").aria_snapshot())
        WORK.mkdir(parents=True, exist_ok=True)
        await page.screenshot(path=str(WORK / "failure.png"))
        raise
    finally:
        await context.close()


def compare(name):
    reference = BASELINE / name
    if not reference.exists():
        return f"{name}: référence absente (lancer --record)"
    before = Image.open(reference).convert("RGB")
    after = Image.open(WORK / name).convert("RGB")
    if before.size != after.size:
        return f"{name}: dimensions {before.size} → {after.size}"
    a = np.asarray(before, dtype=np.int16)
    b = np.asarray(after, dtype=np.int16)
    changed = np.abs(a - b).max(axis=2) > CHANNEL_TOLERANCE
    # Une vidéo peut changer de taille intrinsèque au chargement : ne comparer
    # que les pixels visibles, jamais deux versions différentes d'un masque.
    masked = np.all(a == (255, 0, 255), axis=2) | np.all(b == (255, 0, 255), axis=2)
    changed &= ~masked
    ratio = float(changed.mean())
    if ratio <= MAX_RATIO:
        return None
    DIFF.mkdir(parents=True, exist_ok=True)
    out = (np.asarray(after, dtype=np.float32) * 0.35 + 255 * 0.65).astype(np.uint8)
    out[changed] = (220, 30, 30)
    Image.fromarray(out).save(DIFF / name)
    return f"{name}: {ratio * 100:.2f} % de pixels différents → {DIFF / name}"


async def main(mode):
    target_dir = BASELINE if mode == "--record" else WORK
    target_dir.mkdir(parents=True, exist_ok=True)
    names = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        for path in PAGES:
            for width, height in VIEWPORTS:
                for theme in THEMES:
                    try:
                        names.extend(await capture(browser, path, width, height, theme, target_dir))
                    except Exception:
                        print(f"ÉCHEC de capture : {path}, {width}, {theme}")
                        raise
        await browser.close()
    if mode == "--record":
        print(f"OK : {len(names)} captures de référence dans {BASELINE}")
        return
    failures = [message for message in map(compare, names) if message]
    if failures:
        print(f"ÉCHEC : {len(failures)} capture(s) sur {len(names)} diffèrent de la référence")
        for message in failures:
            print("  " + message)
        sys.exit(1)
    print(f"OK : {len(names)} captures identiques à la référence")


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("--record", "--check"):
        print("usage : python3 scripts/visual-check.py --record | --check")
        sys.exit(2)
    asyncio.run(main(sys.argv[1]))
