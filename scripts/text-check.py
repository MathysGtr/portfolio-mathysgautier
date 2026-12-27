"""Text policy check: every text of / must already exist on the Onglets site.

Corpus: body textContent of /onglets, /portfolio, /dataviz, /parcours and /contact
(cookie banner refused), folded lists read both folded and unfolded. Target: / in reduced motion, fully scrolled.
Whitespace (non-breaking included) is removed on both sides before comparing.
Exempt, marked data-text-exempt: the view selector, the Venn scene labels, the back-to-top button
and the admissions chart, whose texts and values come from lib/admissions-data.ts.
The exempt list is closed: any other marked element, or any other text in one, fails the check.
"""
import asyncio
import ast
import re
import sys
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
CORPUS_PAGES = ["/onglets", "/portfolio", "/dataviz", "/parcours", "/contact"]
TARGET = "/"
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

# Closed exemptions; chart text is read from the author's shared data, not duplicated here.
EXEMPT_ALLOWED = {
    "Onglets", "Scrollytelling", "Vue",
    "Sciences sociales", "Mathématiques", "Datajournalisme", "Investigation", "OSINT", "Analyse de données",
    "Double diplôme en sciences sociales et en mathématiques, spécialisation en datajournalisme",
    "Remonter en haut de la page",
}
def admissions_texts():
    source = (Path(__file__).resolve().parents[1] / "src/lib/admissions-data.ts").read_text()
    allowed = {str(tick) for tick in range(0, 56, 5)} | {"Filière"}
    for key in ("TITLE", "SUBTITLE", "NOTE", "CREDIT"):
        match = re.search(rf"export const ADMISSIONS_{key}\s*=\s*([\"'])(.*?)\1\s*;", source, re.S)
        if not match:
            raise ValueError(f"ADMISSIONS_{key} introuvable dans la source partagée")
        value = ast.literal_eval(match.group(1) + match.group(2) + match.group(1))
        allowed.add(value)
        if key == "TITLE":
            allowed.add(value + " (%)")
    allowed.update(re.findall(r'name:\s*"([^"]+)"', source))
    years = re.search(r"ADMISSIONS_YEARS\s*=\s*(\[[^]]+\])", source)
    if not years:
        raise ValueError("ADMISSIONS_YEARS introuvable")
    allowed.update(str(year) for year in ast.literal_eval(years.group(1)))
    for values in re.findall(r"values:\s*(\[[^]]+\])", source):
        allowed.update(str(value).replace(".", ",") for value in ast.literal_eval(values))
    return allowed


EXEMPT = """() => [...document.querySelectorAll('[data-text-exempt]')].map((root) => {
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode.textContent.trim());
  for (const el of [root, ...root.querySelectorAll('[aria-label]')]) texts.push((el.getAttribute('aria-label') || '').trim());
  const kind = root.matches('figure.story-admissions') ? 'admissions'
    : root.matches('[role="radiogroup"][aria-label="Vue"], button, .story-venn') ? 'standard' : 'unknown';
  return {kind, texts: texts.filter(Boolean)};
})"""

COLLECT = """(selector) => [...document.querySelectorAll(selector)]
  .filter((el) => !el.closest('[data-text-exempt]') && !el.closest('iframe'))
  .map((el) => ({ tag: el.tagName.toLowerCase(), text: el.textContent || '' }))"""


async def open_page(page, path):
    response = await page.goto(BASE + path, wait_until="domcontentloaded")
    if response is None or response.status != 200:
        status = "aucune réponse" if response is None else response.status
        print(f"ÉCHEC : {path} ne répond pas 200 ({status})")
        sys.exit(1)
    await expect(page.get_by_role("main")).to_be_visible()
    if path in ("/", "/onglets"):
        await expect(page.locator(".editorial-scene")).to_have_attribute("data-intro", "ready")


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
        await expect(page.locator(".story-chapter")).to_have_count(6)
        await page.evaluate(SCROLL_ALL)
        items = await page.evaluate(COLLECT, SELECTOR)
        exempt = await page.evaluate(EXEMPT)
        await browser.close()

    missing = []
    for item in items:
        text = squash(item["text"])
        if text and text not in corpus:
            missing.append(item)

    chart_allowed = admissions_texts()
    unknown = sorted({text for group in exempt for text in group["texts"]
                      if text not in (chart_allowed if group["kind"] == "admissions"
                                      else EXEMPT_ALLOWED if group["kind"] == "standard" else set())})
    if unknown:
        print(f"ÉCHEC : texte(s) exempté(s) hors de la liste autorisée : {unknown}")
        sys.exit(1)
    if missing:
        print(f"ÉCHEC : {len(missing)} texte(s) de {TARGET} absent(s) du site existant")
        for item in missing:
            print(f"  <{item['tag']}> {item['text'].strip()!r}")
        sys.exit(1)
    print(f"OK : {len(items)} éléments de {TARGET}, tous présents dans le corpus")


asyncio.run(main())
