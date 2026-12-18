"""Text policy check: every text of /recit must already exist on the site.

Corpus: body textContent of /, /portfolio, /dataviz, /parcours and /contact
(cookie banner refused), folded lists read both folded and unfolded. Target: /recit in reduced motion, fully scrolled.
Whitespace (non-breaking included) is removed on both sides before comparing.
"""
import asyncio
import re
import sys
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
CORPUS_PAGES = ["/", "/portfolio", "/dataviz", "/parcours", "/contact"]
TARGET = "/recit"
SELECTOR = "h1, h2, h3, p, li, dt, dd, figcaption, button, a"
FOLDED = re.compile(r"^Voir \d+ autres? ")
expect.set_options(timeout=15000)


def squash(text):
    # \s covers the non-breaking spaces; the others are zero-width or BOM.
    return re.sub(r"[\s\u200b\u2060\ufeff]+", "", text or "")


SCROLL_ALL = """async () => {
  const step = Math.max(200, window.innerHeight / 2);
  let y = 0;
  while (y < document.documentElement.scrollHeight) {
    window.scrollTo(0, y);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    y += step;
  }
  window.scrollTo(0, document.documentElement.scrollHeight);
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}"""

COLLECT = """(selector) => [...document.querySelectorAll(selector)]
  .filter((el) => !el.closest('[data-text-exempt]') && !el.closest('iframe'))
  .map((el) => ({ tag: el.tagName.toLowerCase(), text: el.textContent || '' }))"""


async def open_page(page, path):
    response = await page.goto(BASE + path, wait_until="domcontentloaded")
    if path == TARGET and response is not None and response.status == 404:
        print(f"OK : {TARGET} n’existe pas encore, rien à contrôler")
        sys.exit(0)
    if response is None or response.status != 200:
        status = "aucune réponse" if response is None else response.status
        print(f"ÉCHEC : {path} ne répond pas 200 ({status})")
        sys.exit(1)
    await expect(page.locator("main").first).to_be_visible()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1280, "height": 1800}, reduced_motion="reduce"
        )
        page = await context.new_page()

        corpus = ""
        for index, path in enumerate(CORPUS_PAGES):
            await open_page(page, path)
            if index == 0:
                refuse = page.get_by_role("button", name="Refuser", exact=True)
                await expect(refuse).to_be_visible()
                await refuse.click()
                await expect(refuse).to_have_count(0)
            await page.evaluate(SCROLL_ALL)
            corpus += await page.evaluate("document.body.textContent || ''")
            # Folded lists (« Voir 4 autres articles ») are site text too: unfold them and read again.
            folded = page.get_by_role("button", name=FOLDED, expanded=False)
            if await folded.count():
                while await folded.count():
                    remaining = await folded.count()
                    await folded.first.click()
                    await expect(folded).to_have_count(remaining - 1)
                await page.evaluate(SCROLL_ALL)
                corpus += await page.evaluate("document.body.textContent || ''")
        corpus = squash(corpus)

        await open_page(page, TARGET)
        await page.evaluate(SCROLL_ALL)
        items = await page.evaluate(COLLECT, SELECTOR)
        await browser.close()

    missing = []
    for item in items:
        text = squash(item["text"])
        if text and text not in corpus:
            missing.append(item)

    if missing:
        print(f"ÉCHEC : {len(missing)} texte(s) de {TARGET} absent(s) du site existant")
        for item in missing:
            print(f"  <{item['tag']}> {item['text'].strip()!r}")
        sys.exit(1)
    print(f"OK : {len(items)} éléments de {TARGET}, tous présents dans le corpus")


asyncio.run(main())
