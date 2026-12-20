"""Run with python3 tools/test_chess_endings.py [webkit|chromium] and Playwright."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright, expect

HTML = (Path(__file__).resolve().parents[1] / 'schaak/index.html').read_text(encoding='utf-8')

# Start one move before the end. Keep the game's actual taps, computer, result and log.
FIXTURE = """
  S.mute = true;
  window.startFrom = ([mode, rows]) => {
    const original = PBY[mode].start;
    PBY[mode].start = () => setup(rows);
    show(game(mode));
    PBY[mode].start = original;
  };
"""


def move(page, mode, rows, start, end):
    page.goto('http://localhost/schaak/')
    page.evaluate('args => startFrom(args)', [mode, rows])
    for square in (start, end):
        page.locator(f'.sq[aria-label="{square}"]').tap()


def result(page, mode, expected, moves=1):
    page.locator('.over').wait_for()
    log = page.evaluate("Object.values(JSON.parse(localStorage['thiago-schaak-log-v1']))")
    assert [(entry['piece'], entry['result'], entry['moves']) for day in log for entry in day['levels']] == [
        ('spel:' + mode, expected, moves)]
    if expected == 'draw':
        progress = page.evaluate("JSON.parse(localStorage['thiago-schaak-v1'])")
        assert not progress['play'] and not progress.get('lost')
        expect(page.locator('.card h2')).to_have_text('Gelijkspel!')


with sync_playwright() as pw:
    browser = getattr(pw, sys.argv[1] if len(sys.argv) > 1 else 'chromium').launch()
    page = browser.new_page(viewport=dict(width=820, height=1180), is_mobile=True, has_touch=True)
    page.set_default_timeout(4000)
    page.add_init_script('localStorage.clear()')
    page.route('**/*', lambda route: route.abort())
    page.route('**/schaak/', lambda route: route.fulfill(
        content_type='text/html', body=HTML.replace('\n  show(home());\n', FIXTURE)))

    # The human takes the last rook, or the computer is forced to take it on a7.
    for mode, n in [('samen', 8), ('full', 8), ('mini', 6)]:
        rows = [row.ljust(n, '.') for row in ['k'] + [''] * (n-3) + ['....r', '....K']]
        move(page, mode, rows, 'e1', 'e2')
        result(page, mode, 'draw')
        expect(page.locator('#msg')).to_have_text('Gelijkspel!')
        expect(page.locator('.tok')).to_have_count(2)
        page.locator('#next').tap()
        expect(page.locator('.tok')).to_have_count(4*n)

    for mode in ['full', 'samen']:
        move(page, mode, ['k.......', '.RK.....'] + ['........'] * 6, 'b7', 'a7')
        if mode == 'samen':
            expect(page.locator('#msg')).to_have_text('Schaak!')
            for square in ('a8', 'a7'):
                page.locator(f'.sq[aria-label="{square}"]').tap()
        result(page, mode, 'draw', moves=2)
        expect(page.locator('#msg')).to_have_text('Gelijkspel!')

    # Distinguish mate and stalemate, and allow play to continue with a rook left.
    move(page, 'samen', ['k.......', '........', '.QK.....'] + ['........'] * 5, 'b6', 'b7')
    result(page, 'samen', 'wwin')
    move(page, 'samen', ['k.......', '........', '..K.....', '..Q.....'] + ['........'] * 4, 'c5', 'b6')
    result(page, 'samen', 'draw')
    assert page.locator('#msg').inner_text().startswith('Pat!')
    move(page, 'samen', ['k.......'] + ['........'] * 5 + ['....r...', '....K..R'], 'e1', 'e2')
    expect(page.locator('#msg')).to_have_text('Nu is zwart aan de beurt.')
    browser.close()
    print('Passed chess endings, computer capture and replay')
