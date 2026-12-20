"""Run with python3 tools/test_name_taps.py [webkit|chromium] and Playwright."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'thiago_2/index.html').read_text(encoding='utf-8')

# Pick one known target in each scene in a disposable browser. Keep the real
# render, tap, answer and progress handlers. Record speech without playing it.
FIXTURE = """
  window.startScene = i => {
    const sc = SCENES[i], word = sc.things[0][0];
    scenePairs.splice(0, scenePairs.length, [sc, word]);
    S.lvl.zoek = sceneStep(word);
    HIST.zoek = [];
    window.spoken = [];
    show(game('zoek'));
  };
  window.sceneCount = SCENES.length;
  window.progress = () => [S.log, S.retry, HIST.zoek, S.lvl.zoek];
  say = async (...parts) => window.spoken.push(...parts);
"""


def check_scene(page, index):
    page.evaluate('i => startScene(i)', index)
    mon = page.locator('.mon-in')
    mon.wait_for()
    box = mon.bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    dx, dy = box['width']/2 + 8, box['height']/2 + 8
    before = page.evaluate('progress()')
    for a, b in [(0, 0), (0, 0), (dx, 0), (-dx, 0), (0, dy), (0, -dy)]:
        page.touchscreen.tap(x+a, y+b)
    assert page.evaluate('spoken') == [mon.get_attribute('aria-label')] * 6, index
    assert page.evaluate('progress()') == before, index

    # The enlarged button must not steal taps from neighboring answer pictures.
    assert page.locator('.thing').evaluate_all("""things => things.every(t => {
      const r = t.getBoundingClientRect();
      return [r.left+1, r.right-1].every(x => [r.top+1, r.bottom-1].every(y =>
        !document.elementFromPoint(x, y)?.closest('.mon-in')));
    })"""), index
    page.locator('.thing').first.tap()
    log, retry, history, _ = page.evaluate('progress()')
    row = next(iter(log.values()))
    assert row['firstTry'] == row['answered'] == index+1 and not row.get('helped'), row
    assert not row['wrong'] and not retry['zoek'] and history == [0], row
    assert page.locator('.stars .on').count() == 1


with sync_playwright() as pw:
    browser = getattr(pw, sys.argv[1] if len(sys.argv) > 1 else 'chromium').launch()
    for width, height in [(820, 1180), (1024, 768)]:
        page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True, is_mobile=True)
        page.set_default_timeout(4000)
        page.route('**/*', lambda route: route.abort())
        page.route('**/img/25.png', lambda route: route.fulfill(path=ROOT / 'img/25.png'))
        page.route('**/thiago_2/', lambda route: route.fulfill(
            content_type='text/html', body=HTML.replace('  show(home());\n', FIXTURE)))
        page.goto('http://localhost/thiago_2/')
        for index in range(page.evaluate('sceneCount')):
            check_scene(page, index)

        # A real wrong choice after listening must still count exactly once.
        page.evaluate('startScene(0)')
        page.locator('.mon-in').tap()
        page.locator('.thing').nth(1).tap()
        log, retry, _, _ = page.evaluate('progress()')
        assert next(iter(log.values()))['wrong'] == 1 and len(retry['zoek']) == 1
        print(f'Passed scene name and answer taps at {width} × {height}')
        page.close()
    browser.close()
