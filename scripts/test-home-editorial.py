"""Contrôles de l’accueil Onglets à /onglets : ouverture actuelle, grille et encart."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

ROOT = Path("/tmp/browser/home-editorial")
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15000)
WAVE_COVERS = {"desktop": 8, "portrait": 6}

OVERLAPS = """() => {
  const boxes = [...document.querySelectorAll('.editorial-artwork')].map((el) => el.getBoundingClientRect());
  const intro = document.querySelector('.editorial-intro').getBoundingClientRect();
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const pairs = [];
  boxes.forEach((a, i) => {
    if (hit(a, intro)) pairs.push([i, 'intro']);
    boxes.forEach((b, j) => { if (j > i && hit(a, b)) pairs.push([i, j]); });
  });
  return { count: boxes.length, pairs, scroll: getComputedStyle(document.querySelector('.editorial-scene')).getPropertyValue('--editorial-scroll') };
}"""

async def layout(browser):
 # E5 : grille d'au moins six articles, sans aucune superposition, au repos et parallaxe engagée.
 for width, height in [(1280, 1800), (1440, 1800), (1920, 1800)]:
  context = await browser.new_context(viewport={"width": width, "height": height})
  page = await context.new_page()
  try:
   await page.goto('http://localhost:8080/onglets', wait_until='domcontentloaded')
   await page.get_by_role('button',name='Refuser',exact=True).click()
   await expect(page.locator('.editorial-scene')).to_have_attribute('data-intro','ready')
   await expect(page.locator('.editorial-hint')).to_have_count(0)
   rest = await page.evaluate(OVERLAPS)
   assert rest['count'] == 6, rest
   assert not rest['pairs'], f"{width}: overlap at rest {rest['pairs']}"
   await page.evaluate("window.scrollTo({top: 600, behavior: 'instant'})")
   await page.wait_for_function("parseFloat(getComputedStyle(document.querySelector('.editorial-scene')).getPropertyValue('--editorial-scroll')) > 30")
   moved = await page.evaluate(OVERLAPS)
   assert not moved['pairs'], f"{width}: overlap after scrolling {moved['pairs']}"
   assert not await page.evaluate('document.documentElement.scrollWidth > innerWidth'), 'horizontal overflow'
   await page.screenshot(path=str(ROOT/f"grid-{width}.png"))
   print(f"{width}: {rest['count']} articles, no overlap at rest or with parallax {moved['scroll']} OK")
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path=str(ROOT/f'failure-grid-{width}.png'))
   raise
  finally: await context.close()

HOLD = """() => {
  const thumb = document.querySelector('.editorial-opening-thumb');
  const animation = thumb && thumb.getAnimations()[0];
  if (!animation || animation.effect.getComputedTiming().progress < 0.55) return false;
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height, opacity: getComputedStyle(el).opacity, text: el.textContent }; };
  return {
    thumbs: [...document.querySelectorAll('.editorial-opening-thumb')].map(box),
    duration: animation.effect.getComputedTiming().duration,
    overflow: document.documentElement.scrollWidth > innerWidth,
  };
}"""

async def portrait_opening(browser):
 # E5 : ouverture verticale sur téléphone, avec et sans bandeau cookies.
 for width, height in [(390, 844), (360, 740), (430, 932)]:
  for refuse in (False, True):
   context = await browser.new_context(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True)
   page = await context.new_page()
   try:
    if refuse:
     await page.add_init_script("try { localStorage.setItem('mg-cookie-consent', JSON.stringify({necessary: true, analytics: false, date: new Date().toISOString(), version: 1})) } catch (e) {}")
    await page.goto('http://localhost:8080/onglets', wait_until='domcontentloaded')
    await expect(page.locator('.editorial-scene')).to_have_attribute('data-intro','play')
    await expect(page.locator('.editorial-opening-name')).to_have_text('Mathys Gautier')
    await expect(page.locator('.editorial-opening-word')).to_have_count(0)
    state = await (await page.wait_for_function(HOLD)).json_value()
    await page.screenshot(path=str(ROOT/f"portrait-{width}-{refuse}.png"))
    assert state['duration'] == 3000, state['duration']
    assert state['thumbs'], 'la vague verticale doit contenir des miniatures'
    for thumb in state['thumbs']:
     assert thumb['height'] > thumb['width'], f"wave thumbnail must be portrait {thumb}"
    assert not state['overflow'], 'horizontal overflow during the opening'
    await expect(page.locator('.editorial-scene')).to_have_attribute('data-intro','ready')
    assert not await page.evaluate('document.documentElement.scrollWidth > innerWidth'), 'horizontal overflow'
    await expect(page.locator('.editorial-artwork')).to_have_count(6)
    print(f"{width}x{height} banner={not refuse}: ouverture de 3 s, nom puis vague verticale, miniatures portrait, aucun débordement OK")
   except Exception:
    print(await page.locator('body').aria_snapshot())
    await page.screenshot(path=str(ROOT/f"failure-portrait-{width}.png"))
    raise
   finally: await context.close()

async def light_opening(browser):
 # saveData et les connexions 2G/3G suppriment la vague et raccourcissent l'ouverture.
 for label, connection in [('saveData', "{saveData: true, effectiveType: '4g'}"), ('3g', "{saveData: false, effectiveType: '3g'}")]:
  context = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
  await context.add_init_script(f"Object.defineProperty(navigator, 'connection', {{value: {connection}, configurable: true}})")
  page = await context.new_page()
  media_requests=[]
  page.on('request', lambda request: media_requests.append(request.url) if '/api/public/media/' in request.url else None)
  try:
   await page.goto('http://localhost:8080/onglets', wait_until='domcontentloaded')
   scene=page.locator('.editorial-scene')
   await expect(scene).to_have_attribute('data-intro','play')
   await expect(page.locator('.editorial-opening-thumb')).to_have_count(0)
   await expect(page.locator('.editorial-opening-name')).to_have_text('Mathys Gautier')
   await page.wait_for_function("document.querySelector('.editorial-image').getAnimations().length === 1")
   duration=await page.locator('.editorial-image').first.evaluate("image => image.getAnimations()[0].effect.getComputedTiming().duration")
   assert duration == 1800, duration
   await page.screenshot(path=str(ROOT/f"light-opening-{label}.png"))
   await expect(scene).to_have_attribute('data-intro','ready')
   count=await page.locator('.editorial-artwork').count()
   assert len(media_requests) <= count, f"{label}: unexpected wave media requests {media_requests}"
   print(f"390 {label}: no wave, 1800 ms opening, {len(media_requests)} card media requests OK")
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path=str(ROOT/f"failure-light-{label}.png"))
   raise
  finally: await context.close()

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  for width, height, reduced in [(1280,1800,False),(959,954,False),(390,844,False),(390,844,True)]:
   context = await browser.new_context(viewport={"width":width,"height":height}, reduced_motion="reduce" if reduced else "no-preference", color_scheme="light", is_mobile=width < 900, has_touch=width < 900)
   page = await context.new_page()
   errors=[]
   page.on('pageerror', lambda e: errors.append(str(e)))
   page.on('console', lambda m: m.type == 'error' and print('CONSOLE ERROR:',m.text))
   media_requests=[]
   page.on('request', lambda request: media_requests.append(request.url) if '/api/public/media/' in request.url else None)
   try:
    await page.add_init_script("if (location.origin === 'http://localhost:8080') localStorage.setItem('mg-view', 'onglets')")
    await page.goto('http://localhost:8080/onglets', wait_until='domcontentloaded')
    await expect(page.get_by_role('button',name='Refuser',exact=True)).to_be_visible()
    await page.get_by_role('button',name='Refuser',exact=True).click()
    cartel=page.get_by_role('complementary',name='Article sélectionné',exact=True)
    await expect(cartel).to_have_count(0)
    buttons=page.get_by_role('button',name='Découvrir :')
    count=await buttons.count()
    assert count == 6, f"expected six visual reports, got {count}"
    first=buttons.first
    name=await first.get_attribute('aria-label')
    title=name.removeprefix('Découvrir : ')
    scene=page.locator('.editorial-scene')
    if not reduced:
     # Ouverture : nom au centre, vague d'au moins sept couvertures, puis mise en place.
     await expect(scene).to_have_attribute('data-intro','play')
     opening=page.locator('.editorial-opening')
     await expect(opening.get_by_text('Mathys Gautier',exact=True)).to_have_count(1)
     thumbs=await opening.locator('.editorial-opening-thumb').count()
     assert thumbs + count >= 7, f"wave needs at least seven covers, got {thumbs + count}"
     await page.wait_for_function("document.querySelector('.editorial-opening-thumb').getAnimations()[0].effect.getComputedTiming().progress > 0.54")
     await page.screenshot(path=str(ROOT/f"wave-{width}.png"))
     await page.wait_for_function("document.querySelector('.editorial-opening-thumb').getAnimations()[0].effect.getComputedTiming().progress > 0.76")
     await page.screenshot(path=str(ROOT/f"scatter-{width}.png"))
    await expect(scene).to_have_attribute('data-intro','ready')
    await expect(page.get_by_role('heading',name='Ma sélection d’articles data.',exact=True)).to_be_visible()
    await expect(page.locator('.editorial-opening')).to_have_count(0)
    if width == 390 and not reduced:
     assert len(media_requests) <= WAVE_COVERS['portrait'] + count, f"opening media requests: {len(media_requests)} > {WAVE_COVERS['portrait'] + count}"
     print(f"390: opening used {len(media_requests)} media requests, within {WAVE_COVERS['portrait']} wave covers + {count} cards")
    assert await first.locator('.editorial-image').evaluate("image => image.getAnimations().length === 0")
    await expect(first.locator('.editorial-image')).to_have_css('opacity','1')
    await expect(first.locator('.editorial-label')).to_have_css('opacity','1')
    await page.screenshot(path=str(ROOT/f"start-{width}.png"))
    if width >= 900:
     await first.hover()
     await expect(first.locator(".editorial-choice-title")).to_have_css("transform", "matrix(1, 0, 0, 1, 16, 0)")
     await expect(first.locator(".editorial-label-bg")).to_have_css("transform", "matrix(1.16, 0, 0, 1.16, 0, 0)")
     await expect(first.locator('.editorial-index')).to_have_css('background-color','oklch(0.525 0.1146 238.7)')
     await expect(page.locator('.editorial-artwork').nth(1)).to_have_css('opacity','0.45')
     await expect(page.locator('.editorial-artwork').nth(1)).to_have_css('filter','saturate(0.6)')
     hover_image=first.get_by_test_id('editorial-photo')
     if await hover_image.count():
      await expect(hover_image).to_have_css('transform','matrix(1.06, 0, 0, 1.06, 0, 0)')
    image=first.get_by_test_id("editorial-photo")
    if await image.count():
     await expect(image).to_have_js_property("complete", True)
     assert await image.evaluate("image => image.naturalWidth > 0")
    await expect(cartel).to_have_count(0)
    if width < 900:
     await first.locator('.editorial-image').tap()
    else:
     await first.locator('.editorial-image').click()
    await expect(first).to_have_attribute('aria-expanded','true')
    await expect(cartel.get_by_role('heading',name=title,exact=True)).to_be_visible()
    if not reduced:
     await expect(first.locator(".editorial-choice-title")).to_have_css("transform", "matrix(1, 0, 0, 1, 16, 0)")
     await expect(first.locator(".editorial-label-bg")).to_have_css("transform", "matrix(1.16, 0, 0, 1.16, 0, 0)")
    else:
     await expect(first.locator(".editorial-choice-title")).to_have_css("transform", "none")
     await expect(cartel).to_have_css("animation-name", "none")
    await expect(cartel.get_by_role('link',name='Lire l’article',exact=True)).to_have_attribute('target','_blank')
    await expect(cartel).to_have_css('opacity', '1')
    await expect(cartel).to_have_css('backdrop-filter', 'blur(24px) saturate(1.4)')
    await page.screenshot(path=str(ROOT/f'light-{width}-{reduced}.png'))
    await page.get_by_role('button',name='Fermer l’encart',exact=True).click()
    await expect(cartel).to_have_count(0)
    await expect(first).to_be_focused()
    second=buttons.nth(1)
    title2=(await second.get_attribute('aria-label')).removeprefix('Découvrir : ')
    await first.press('Tab')
    await expect(second).to_be_focused()
    if not reduced:
     await expect(second.locator('.editorial-choice-title')).to_have_css('transform','matrix(1, 0, 0, 1, 16, 0)')
     await expect(page.locator('.editorial-artwork').first).to_have_css('opacity','0.45')
    await second.press('Enter')
    await expect(cartel.get_by_role('heading',name=title2,exact=True)).to_be_visible()
    image=cartel.get_by_role("img")
    await expect(image).to_be_visible()
    await expect(image).to_have_js_property("complete", True)
    assert await image.evaluate("image => image.naturalWidth > 0")
    await second.press('Escape')
    await expect(cartel).to_have_count(0)
    await first.click()
    if width==1280:
     await second.click()
     await expect(cartel.get_by_role('heading',name=title2,exact=True)).to_be_visible()
     await expect(cartel.get_by_role('heading',name=title,exact=True)).to_have_count(0)
    await page.get_by_role('button',name='Fermer l’encart',exact=True).click()
    nav=page.get_by_role('navigation',name='Navigation supérieure',exact=True)
    theme=nav.get_by_role('button',name='Activer le thème sombre',exact=True)
    await theme.click()
    await expect(page.locator('html')).to_have_class('dark')
    await page.emulate_media(color_scheme='dark')
    await expect(nav.get_by_role('button',name='Activer le thème clair',exact=True)).to_be_visible()
    assert await page.evaluate("localStorage.getItem('mg-theme')") is None
    await page.emulate_media(color_scheme='light')
    await expect(page.locator('html')).not_to_have_class('dark')
    await theme.click()
    await expect(page.locator('html')).to_have_class('dark')
    await first.click()
    await expect(cartel.get_by_role('heading',name=title,exact=True)).to_be_visible()
    await expect(cartel).to_have_css('opacity', '1')
    await page.screenshot(path=str(ROOT/f'dark-{width}-{reduced}.png'))
    await page.get_by_role('button',name='Fermer l’encart',exact=True).click()
    await page.get_by_role('link',name='Découvrir le profil',exact=True).click()
    await expect(page.get_by_role('heading',name='Fouiller et croiser les données, pour décrypter le réel.',exact=True)).to_be_in_viewport()
    await expect(nav).to_be_in_viewport()
    await expect(cartel).to_have_count(0)
    await first.click()
    await expect(cartel).to_be_visible()
    await page.get_by_role('heading',name='Fouiller et croiser les données, pour décrypter le réel.',exact=True).evaluate("heading => heading.scrollIntoView({block: 'start', behavior: 'instant'})")
    await expect(cartel).to_have_count(0)
    await expect(nav).to_be_in_viewport()
    await expect(page.get_by_role('img',name='Portrait de Mathys Gautier',exact=True)).to_be_visible()
    await page.screenshot(path=str(ROOT/f'profile-{width}.png'))
    await page.evaluate("document.querySelector('.editorial-scene').__introNode = 'preserved'")
    portfolio_link=page.get_by_role('link',name='Tout le portfolio',exact=True)
    if width < 900:
     await portfolio_link.tap()
    else:
     await portfolio_link.click()
    await expect(page).to_have_url('http://localhost:8080/portfolio')
    if width >= 900:
     await page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
     top_nav=page.get_by_role('navigation',name='Navigation supérieure',exact=True)
     await expect(page.locator('header').filter(has=top_nav)).to_have_css('opacity','1')
     await top_nav.get_by_role('link',name='Accueil',exact=True).click()
    else:
     await page.get_by_role('navigation',name='Navigation principale',exact=True).get_by_role('link',name='Accueil',exact=True).tap()
    returned_scene=page.locator('.editorial-scene')
    await expect(returned_scene).to_be_visible()
    await expect(page).to_have_url('http://localhost:8080/onglets')
    intro_state=await returned_scene.get_attribute('data-intro')
    if intro_state != 'done':
     # Le routeur peut conserver le même nœud : son animation finie ne repart pas.
     assert await returned_scene.evaluate("scene => scene.__introNode === 'preserved'")
    assert await returned_scene.locator('.editorial-image').first.evaluate("image => image.getAnimations().length === 0")
    await expect(page.get_by_role('heading',name='Ma sélection d’articles data.',exact=True)).to_be_visible()
    overflow=await page.evaluate('document.documentElement.scrollWidth > innerWidth')
    assert not overflow, 'horizontal overflow'
    assert not errors, errors
    print(f'{width} reduce={reduced}: hover without opening, click, switch, keyboard, close, themes, scroll, navigation, no overflow or JS errors OK; {count} articles')
   except Exception:
    print(await page.locator('body').aria_snapshot())
    await page.screenshot(path=str(ROOT/f'failure-{width}.png'))
    raise
   finally: await context.close()
  await layout(browser)
  await portrait_opening(browser)
  await light_opening(browser)
  await browser.close()
asyncio.run(main())
