"""Local static integration; no online fallback.

python3 tests/browser/project-journeys.py --main-dist dist \
  --altiora-dist /path/to/altiora/dist --folds-dist /path/to/folds/outputs/site \
  --artifacts /absolute/goal/artifacts --phase after
Requires Python Playwright and Chromium. Before captures the same project views.
"""
import argparse
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
for name in ['main-dist', 'altiora-dist', 'folds-dist', 'artifacts']:
    parser.add_argument('--' + name, type=Path, required=True)
parser.add_argument('--phase', choices=['before', 'after'], default='after')
args = parser.parse_args()
args.artifacts.mkdir(parents=True, exist_ok=True)
W, A, F = ['https://' + host for host in ['wonderloom.space', 'altiora.wonderloom.space', 'folds.wonderloom.space']]
roots = dict(zip([urlsplit(u).netloc for u in [W, A, F]], [p.resolve(strict=True) for p in [args.main_dist, args.altiora_dist, args.folds_dist]]))
results, requests, errors = [], [], []


def intercept(route):
    req = route.request
    url = urlsplit(req.url)
    assert url.scheme == 'https' and url.netloc in roots, 'No network fallback: ' + req.url
    root = roots[url.netloc]
    path = (root / unquote(url.path).lstrip('/')).resolve()
    assert root in path.parents or path == root
    if path.is_dir():
        path /= 'index.html'
    assert path.is_file(), 'Missing local export: ' + str(path)
    body = path.read_bytes()
    mime = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm'}.get(path.suffix) or mimetypes.guess_type(path)[0] or 'application/octet-stream'
    headers = {'Content-Type': mime, 'X-Wonderloom-Preview': 'local', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes'}
    status = 200
    if req.headers.get('range'):
        start, end = req.headers['range'].removeprefix('bytes=').split('-')
        first, last = int(start or 0), min(int(end or len(body) - 1), len(body) - 1)
        headers['Content-Range'] = f'bytes {first}-{last}/{len(body)}'
        body, status = body[first:last + 1], 206
    requests.append({'url': req.url, 'status': status, 'bytes': len(body), 'file': str(path)})
    route.fulfill(status=status, headers=headers, body=body)


try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for width, height in [(1440, 900), (390, 844), (320, 740)]:
            context = browser.new_context(viewport=dict(width=width, height=height), has_touch=width < 500,
                                          is_mobile=width < 500, reduced_motion='reduce', locale='zh-CN', service_workers='block')
            context.route('**/*', intercept)
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            steps = []
            results.append({'width': width, 'height': height, 'steps': steps})

            def check():
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), page.url
                fragment = unquote(urlsplit(page.url).fragment)
                if fragment and '=' not in fragment:
                    assert page.evaluate('id=>!!document.getElementById(id)', fragment), page.url

            def go(url):
                previous = urlsplit(page.url)
                res = page.goto(url, wait_until='load')
                if res is not None:
                    assert res.status == 200 and res.headers['x-wonderloom-preview'] == 'local'
                else:
                    # A fragment-only navigation reuses the already verified document.
                    current = urlsplit(url)
                    assert (previous.scheme, previous.netloc, previous.path, previous.query) == (current.scheme, current.netloc, current.path, current.query)
                check()
                steps.append(['open', page.url])

            def act(locator):
                locator.scroll_into_view_if_needed()
                locator.tap() if width < 500 else locator.click()

            def follow(selector):
                link = page.locator(selector).first
                dest = link.evaluate('e=>e.href')
                act(link)
                page.wait_for_url(dest, wait_until='load')
                check()
                steps.append(['follow', page.url])

            def back():
                page.go_back(wait_until='load')
                check()
                steps.append(['back', page.url])

            def shot(name, selector=None, full=False):
                if selector:
                    page.locator(selector).first.evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
                page.evaluate('document.fonts.ready')
                page.screenshot(path=str(args.artifacts / f'{args.phase}-{width}-{name}.png'), full_page=full)

            for project, series in [('altiora', 'mountains'), ('folds', 'folds')]:
                go(W + '/projects/' + project + '/')
                page.locator('.loom-opening-aside img').evaluate('i=>i.decode()')
                assert page.locator(f'main a[href="/writing/{series}/"]').count() == (4 if args.phase == 'before' else 2)
                shot(project + '-opening')
                shot(project + '-body', '#project-overview')
                shot(project + '-full', full=True)
                if args.phase == 'before':
                    continue
                # Each direct project entry can read, play, investigate and return.
                follow(f'.project-actions a[href="/writing/{series}/"]')
                back()
                follow('.project-launch')
                if project == 'altiora':
                    page.wait_for_function('!!window.experiment')
                    follow('[data-context-article]')
                    assert '/mountains-2/#hidden-valley' in page.url
                    back()
                else:
                    page.locator('#cage').wait_for()
                back()
                assert page.url == W + '/projects/' + project + '/'
                follow('a[href="#project-resources"]')
                assert page.locator('#project-resources a[href*="github.com/"]').is_visible()
                if project == 'altiora':
                    follow('#project-resources a[href="' + A + '/method.html"]')
                    assert page.locator('h1').is_visible()
                    back()
                # Historical footer bookmarks survive removal of the empty diagram.
                for anchor in ['related-works', 'connections-title']:
                    go(W + '/projects/' + project + '/#' + anchor)
                steps.append(['project read/play/research/return and old anchors', project])

            if args.phase == 'before':
                context.close()
                continue
            for trail, target in [('light', '/explore/#trail-light'), ('mountains', '/writing/articles/mountains-2/#hidden-valley'), ('morphogenesis', '/explore/topics/morphogenesis/'), ('time', '/writing/calendar/')]:
                go(W + '/#trails')
                follow('#trails a[href="' + target + '"]')
                assert page.url == W + target
                shot('trail-' + trail)
                back()
                assert page.url == W + '/#trails'

            go(W + '/')
            for value in [50, 100, 0]:
                act(page.locator(f'[data-fill="{value}"]' if value else '[data-fill-reset]'))
                page.locator(f'[data-fill-frame="{value}"]:visible img').evaluate('i=>i.decode()')
            shot('home-meili', '[data-meili-fill]')
            follow('a[href^="' + A + '/?from="]')
            page.wait_for_function('!!window.experiment')
            for value in [50, 100]:
                act(page.locator(f'[data-fill="{value}"]'))
                assert page.evaluate('experiment.amount') == value / 100
            shot('meili-experiment')
            follow('[data-context-article]')
            assert page.url == W + '/writing/articles/mountains-2/#hidden-valley'

            def reader(article):
                figure = page.locator('.article-prose [data-paper-figure]')
                act(page.locator('.article-prose [data-paper-cover]'))
                assert page.locator('.article-prose [data-paper-controls] input').input_value() == '0'
                act(figure.locator('.article-image-enlarge').first)
                page.locator('dialog img').evaluate('i=>i.decode()')
                assert page.locator('dialog details[open]').count() == 0
                assert page.locator('.article-reader-viewport').evaluate('e=>e.clientHeight') >= height * .53
                shot('reader-' + article)
                act(page.locator('dialog [data-paper-reveal]'))
                assert page.locator('#reader-paper-range').input_value() == '100'
                act(page.locator('[data-reader-zoom-in]'))
                assert page.locator('[data-reader-scale]').inner_text() == '150%'
                page.keyboard.press('Escape')
                page.wait_for_function('!document.querySelector("dialog").open && document.documentElement.style.overflow!=="hidden"')
                assert not page.locator('dialog').evaluate('e=>e.open')
                assert figure.locator('.article-image-enlarge').first.evaluate('e=>e===document.activeElement')
                check()
                steps.append(['paper, enlarge, reveal, zoom, Escape focus restored', article])

            reader('mountains-2')
            follow('a[href="/writing/mountains/"]')
            follow('a[href="/writing/articles/mountains-4/"]')
            reader('mountains-4')

            go(W + '/')
            follow('a[href="/writing/folds/"]')
            comparison = page.locator('.figure-foldsCageCompare')
            comparison.locator('img').evaluate('i=>i.decode()')
            assert '两组最终增长量并不相同' in comparison.inner_text()
            shot('folds-comparison', '.figure-foldsCageCompare')
            follow('a[href="' + F + '/web/story/?from=wonderloom#cage"]')
            assert page.locator('#cage').is_visible()
            shot('folds-cage')
            back()
            for toy in ['growth', 'cortex']:
                follow('a[href="' + F + '/web/toys/' + toy + '.html?from=wonderloom#canvas"]')
                page.locator('#play').wait_for()
                if toy == 'growth':
                    page.select_option('#preset', 'disk')
                    if page.locator('#play').inner_text() == '暂停':
                        act(page.locator('#play'))
                    act(page.locator('#paint'))
                    assert page.locator('#paint').get_attribute('aria-pressed') == 'true'
                    canvas = page.locator('#canvas')
                    canvas.scroll_into_view_if_needed()
                    box = canvas.bounding_box()
                    x, y = box['x'] + box['width'] * .4, box['y'] + box['height'] * .5
                    if width < 500:
                        cd = context.new_cdp_session(page)
                        cd.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                        for dx in [10, 20, 30]:
                            cd.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx, 'y': y}]})
                        cd.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                        cd.detach()
                    else:
                        page.mouse.move(x, y)
                        page.mouse.down()
                        page.mouse.move(x + 30, y, steps=6)
                        page.mouse.up()
                else:
                    slider = page.locator('#thickness')
                    slider.focus()
                    page.keyboard.press('End')
                    hi = float(slider.input_value())
                    page.keyboard.press('Home')
                    assert hi > float(slider.input_value())
                assert not page.locator('#error').is_visible()
                shot('folds-' + toy)
                follow('.canvas-entry [data-article-context]')
                assert '/writing/articles/folds-' in page.url
                back()
                back()
                assert page.url == W + '/writing/folds/'
            steps.append(['PASS'])
            context.close()
        assert not errors, errors
        version = browser.version
        browser.close()
finally:
    (args.artifacts / (args.phase + '-journeys.json')).write_text(json.dumps(dict(results=results, requests=requests, errors=errors, browser=locals().get('version')), ensure_ascii=False, indent=2))
print(args.phase, 'PASS', flush=True)
