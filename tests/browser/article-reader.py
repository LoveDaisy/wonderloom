"""Exercise a real static build. Requires Python Playwright + Chromium.

python3 tests/browser/article-reader.py --dist dist --artifacts /absolute/ledger/artifacts
Use --phase before to record the same image/viewport matrix without new-layout assertions.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--dist', type=Path, default=Path('dist'))
parser.add_argument('--artifacts', type=Path, required=True)
parser.add_argument('--phase', choices=['before', 'after'], default='after')
parser.add_argument('--only', choices=['all', 'landscape'], default='all')
args = parser.parse_args()
args.artifacts.mkdir(parents=True, exist_ok=True)
assert (args.dist / 'writing/articles/mountains-2/index.html').is_file()


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(args.dist.resolve())))
thread = Thread(target=server.serve_forever)
thread.start()
base = f'http://127.0.0.1:{server.server_port}'
matrix = [(320, 690), (390, 844), (844, 390), (1440, 900)]
scenes = [
    ('paper2', 'mountains-2', '[data-paper-figure]'),
    ('paper4', 'mountains-4', '[data-paper-figure]'),
    ('profile', 'mountains-2', '[data-reader-detail="valley-profile"]'),
    ('long', 'mountains-2', 'figure:has(a[href*="cfb5bcdd0ee391c58f77be0fb2dc2f0c0781f26a944bd72fbea4edbe3d69bf39"])'),
]
results, errors, supplemental, landscapes = [], [], {}, []
landscape_sizes = [(690, 320), (568, 320), (740, 320), (667, 375), (780, 360),
                   (800, 360), (844, 390), (852, 393), (932, 430)]


def metrics(page):
    return page.locator('dialog').evaluate('''d => {
      const v = d.querySelector('.article-reader-viewport');
      const rect = e => { const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}; };
      const scrollports = '.article-reader-notes-content, .article-reader-paper-options > div';
      return {viewport:rect(v), availableHeight:v.clientHeight, image:rect(v.querySelector('img')),
        paperValue:d.querySelector('input')?.value, paperOutput:d.querySelector('[data-paper-controls] output')?.textContent,
        dialog:rect(d), scrollHeight:d.scrollHeight, clientHeight:d.clientHeight,
        controls:[...d.querySelectorAll('button, summary, input, a')].filter(e=>e.checkVisibility()).map(e=>({text:e.textContent||e.getAttribute('aria-label'),inDisclosure:!!e.closest(scrollports),touchTarget:e.matches('button, summary, [data-reader-original]'),...rect(e)})),
        scrollports:[...d.querySelectorAll(scrollports)].filter(e=>e.checkVisibility()).map(rect),
        overflow:document.documentElement.scrollWidth>innerWidth};
    }''')


def bounds(page):
    m = metrics(page)
    assert not m['overflow'], m
    d = m['dialog']
    assert d['y'] >= -1 and d['y'] + d['height'] <= page.viewport_size['height'] + 1, m
    assert m['scrollHeight'] <= m['clientHeight'] + 1, m
    for r in m['controls'] + m['scrollports']:
        # Content can scroll beyond its own panel. Persistent tools and the panel
        # itself must fit on screen, even while a disclosure is expanded.
        if not r.get('inDisclosure', False):
            assert r['x'] >= 0 and r['x'] + r['width'] <= page.viewport_size['width'] + 1, r
            assert r['y'] >= 0 and r['y'] + r['height'] <= page.viewport_size['height'] + 1, r
        if r.get('touchTarget', False):
            assert r['height'] >= 44, r
    return m


def resize(page, width, height):
    page.set_viewport_size({'width': width, 'height': height})
    page.wait_for_function('size=>innerWidth===size[0]&&innerHeight===size[1]', arg=[width, height])
    # Let Chromium apply the new viewport and responsive layout before comparing
    # the dialog's geometry to Playwright's updated viewport dimensions.
    page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')


def closed(page):
    # close() removes `open` immediately; its close event restores scroll and
    # clears the reader asynchronously. Wait for that actual completion state.
    page.wait_for_function('''()=>!document.querySelector('dialog').open
      && document.documentElement.style.overflow!=='hidden'
      && !document.querySelector('.article-reader-viewport img')''')


def landscape_regression(browser):
    """Input state alone missed the old zero-height image. Test the visible edge too."""
    for article in [2, 4]:
        for order in ['expand-rotate', 'rotate-expand']:
            context = browser.new_context(viewport={'width': 320, 'height': 690},
                                          has_touch=True, is_mobile=True, reduced_motion='reduce')
            context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base + '/') else route.abort())
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(f'{base}/writing/articles/mountains-{article}/')
            opener = page.locator('.article-prose [data-paper-figure] .article-image-enlarge').first
            opener.scroll_into_view_if_needed()
            reading_top = opener.evaluate('e=>e.getBoundingClientRect().top/innerHeight')
            opener.tap()
            page.locator('dialog img').evaluate('i=>i.decode()')
            expected_guidance = page.locator('.article-prose [data-paper-controls] > p').all_text_contents()
            expected_caption = page.locator('.article-reader-caption').text_content()
            expected_links = page.locator('.article-reader-caption a').evaluate_all('es=>es.map(e=>e.href)')
            original = page.locator('[data-reader-original]').get_attribute('href')
            cd = context.new_cdp_session(page)
            for width, height in landscape_sizes:
                resize(page, height, width)
                page.locator('dialog [data-paper-cover]').tap()
                fine = page.locator('.article-reader-paper-options summary')
                notes = page.locator('.article-reader-information summary')
                if order == 'expand-rotate':
                    fine.tap()
                resize(page, width, height)
                if order == 'rotate-expand':
                    fine.tap()
                record = {'article': article, 'order': order, 'size': [width, height], 'states': {}}
                landscapes.append(record)
                stem = f'{args.phase}-{article}-{order}-{width}x{height}'

                def capture(state):
                    m = metrics(page)
                    record['states'][state] = m
                    page.screenshot(path=str(args.artifacts / f'{stem}-{state}.png'))
                    if args.phase == 'after':
                        bounds(page)
                        # A 100px picture at the shortest size preserves mountain
                        # context on either side of the live paper edge. This is
                        # deliberately independent of whether the slider works.
                        assert m['availableHeight'] >= 100, (state, m)
                        assert m['viewport']['width'] >= 240, (state, m)
                    return m

                slider = page.locator('#reader-paper-range')
                slider.scroll_into_view_if_needed()
                box = slider.bounding_box()
                # Fix the camera before touching the range. Leave room for the
                # whole tested sweep (up to 80% of a paper window), including
                # the taller paper in the fourth article. Do not pan mid-drag.
                page.locator('.article-reader-viewport').evaluate('''v=>{
                  const w=v.querySelector('.article-paper-window');
                  const top=Math.max(12,Math.min(v.clientHeight*.35,v.clientHeight-w.clientHeight*.8-12));
                  v.scrollTo(0,w.offsetTop-top);
                }''')
                # Native touch down/move/up on the actual range at two intermediate
                # values. No programmatic value assignment or synthetic input.
                values, edges = [], []
                for fraction in [.35, .65]:
                    start = box['x'] + 8 + (box['width'] - 16) * (.1 if fraction == .35 else .35)
                    end = box['x'] + 8 + (box['width'] - 16) * fraction
                    y = box['y'] + box['height'] / 2
                    cd.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': start, 'y': y}]})
                    for step in range(1, 7):
                        cd.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': start + (end-start)*step/6, 'y': y}]})
                        page.wait_for_timeout(20)
                    value = int(slider.input_value())
                    assert 20 < value < 80, value
                    values.append(value)
                    m = capture(f'fine-{int(fraction*100)}')
                    edge = page.locator('dialog .article-paper-sheet').first.evaluate('e=>e.getBoundingClientRect().top')
                    edges.append(edge)
                    m['paperEdge'] = edge
                    m['paperValue'] = value
                    if args.phase == 'after':
                        assert page.locator('.article-prose [data-paper-controls] input').input_value() == str(value)
                        assert page.locator('dialog [data-paper-controls] output').inner_text() == f'纸已移开 {value}%'
                        assert page.locator('.article-prose [data-paper-controls] output').inner_text() == f'纸已移开 {value}%'
                        assert m['viewport']['y'] + 8 < edge < m['viewport']['y'] + m['availableHeight'] - 8, m
                        assert page.locator('dialog .article-reader-canvas').evaluate('e=>e.style.getPropertyValue("--paper-open")') == str(value / 100)
                    # Geometry, screenshot and synchronization above are checked
                    # while the finger is still down, not merely on release.
                    cd.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                if args.phase == 'after':
                    assert values[1] - values[0] >= 20, values
                    assert edges[1] - edges[0] >= 5, edges
                    assert record['states']['fine-35']['image'] == record['states']['fine-65']['image'], 'camera must stay fixed while dragging'
                    slider.focus()
                    page.keyboard.press('ArrowRight')
                    assert slider.input_value() == str(values[-1] + 1)
                    page.keyboard.press('ArrowLeft')
                # The old footer can be entirely outside the dialog at 568px.
                # Baseline capture still records that broken state for comparison.
                if args.phase == 'before':
                    notes.evaluate('e=>e.click()')
                else:
                    notes.tap()
                page.wait_for_function('document.querySelector(".article-reader-information").open && !document.querySelector(".article-reader-paper-options").open')
                if order == 'expand-rotate':
                    resize(page, height, width)
                    if args.phase == 'after':
                        bounds(page)
                    resize(page, width, height)
                page.locator('.article-reader-viewport').evaluate('''v=>{
                  v.scrollTop=v.querySelector('.article-paper-window').offsetTop-v.clientHeight*.35;
                }''')
                capture('notes')
                if args.phase == 'after':
                    assert page.locator('.article-reader-caption').text_content() == expected_caption
                    assert page.locator('.article-reader-caption a').evaluate_all('es=>es.map(e=>e.href)') == expected_links
                    assert page.locator('[data-reader-paper-guidance] > p').all_text_contents() == expected_guidance
                    content = page.locator('.article-reader-notes-content')
                    content.focus()
                    page.keyboard.press('End')
                    page.wait_for_function('''()=>{const e=document.querySelector('.article-reader-notes-content');return e.scrollTop+e.clientHeight>=e.scrollHeight-2}''')
                    bounds(page)
                    page.screenshot(path=str(args.artifacts / f'{stem}-notes-end.png'))
                    # Activate the persistent original entry from the notes state,
                    # then return to the live reader without navigation/reset.
                    page.locator('[data-reader-original]').evaluate('e=>e.target="_blank"')
                    with page.expect_popup() as opened:
                        page.locator('[data-reader-original]').tap()
                    popup = opened.value
                    popup.wait_for_load_state()
                    assert popup.url == original
                    popup.locator('img').evaluate('i=>i.decode()')
                    popup.close()
                    page.locator('[data-reader-original]').evaluate('e=>e.removeAttribute("target")')
                    page.locator('[data-reader-close]').tap()
                    closed(page)
                    assert opener.evaluate('e=>e===document.activeElement')
                    assert abs(opener.evaluate('e=>e.getBoundingClientRect().top/innerHeight') - reading_top) < .01
                    opener.tap()
                    page.locator('dialog img').evaluate('i=>i.decode()')
                    reading_top = opener.evaluate('e=>e.getBoundingClientRect().top/innerHeight')
                    assert slider.input_value() == str(values[-1])
                else:
                    notes.evaluate('e=>e.click()')
                page.wait_for_function('!document.querySelector(".article-reader-information").open')
                m = capture('collapsed')
                if args.phase == 'after' and width >= 800:
                    assert m['availableHeight'] >= height * .53, m
                # Rotate back with the disclosure open, retaining its native
                # value, then close in landscape and verify reading position.
                fine.tap()
                resize(page, height, width)
                if args.phase == 'after':
                    bounds(page)
                    assert slider.input_value() == str(values[-1])
                fine.tap()
                print(args.phase, article, order, width, height,
                      {k: v['availableHeight'] for k, v in record['states'].items()}, 'PASS', flush=True)
            resize(page, 690, 320)
            page.locator('[data-reader-close]').tap()
            closed(page)
            assert opener.evaluate('e=>e===document.activeElement')
            cd.detach()
            context.close()


try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        supplemental['browserVersion'] = browser.version
        landscape_regression(browser)
        for width, height in (matrix if args.only == 'all' else []):
            context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=width < 900,
                                          is_mobile=width < 900, reduced_motion='reduce', locale='zh-CN')
            context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base + '/') else route.abort())
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            def act(locator):
                if width < 900:
                    locator.tap()
                else:
                    locator.click()

            for name, article, selector in scenes:
                assert page.goto(base + '/writing/articles/' + article + '/').status == 200
                figure = page.locator('.article-prose ' + selector).first
                button = figure.get_by_role('button', name='放大谷底小框', exact=True) if name == 'profile' else figure.locator('.article-image-enlarge').first
                button.scroll_into_view_if_needed()
                expected_caption = figure.locator('figcaption').inner_text()
                expected_links = figure.locator('figcaption a').evaluate_all('es=>es.map(e=>e.href)')
                expected_original = figure.locator('a[href*="/original/"]').first.get_attribute('href')
                act(button)
                page.locator('dialog img').evaluate('i=>i.decode()')
                # Opening a dialog must not erase the original figure's caption, source, or route.
                assert ' '.join(page.locator('.article-reader-caption').text_content().split()) == ' '.join(expected_caption.split())
                assert page.locator('.article-reader-caption a').evaluate_all('es=>es.map(e=>e.href)') == expected_links
                assert page.locator('[data-reader-original]').get_attribute('href') == base + expected_original
                assert context.request.get(base + expected_original).status == 200
                saved_y = page.evaluate('scrollY')
                m = metrics(page)
                page.screenshot(path=str(args.artifacts / f'{args.phase}-{width}x{height}-{name}.png'))
                result = {'size': [width, height], 'scene': name, 'metrics': m, 'steps': []}
                results.append(result)
                if args.phase == 'after':
                    bounds(page)
                    assert m['availableHeight'] >= height * (.53 if name.startswith('paper') else .60), m
                    if name == 'paper2' and width in [320, 390]:
                        assert m['image']['height'] <= m['availableHeight'], 'all three scenes should fit together at 100%'
                    assert page.locator('dialog details[open]').count() == 0
                    assert page.locator('[data-reader-close]').evaluate('e=>e===document.activeElement')
                    caption_details = page.locator('.article-reader-information')
                    act(caption_details.locator('summary'))
                    page.locator('.article-reader-notes-content').focus()
                    page.keyboard.press('End')
                    page.wait_for_function('''() => { const e=document.querySelector('.article-reader-notes-content');
                      return e.scrollTop+e.clientHeight>=e.scrollHeight-2; }''')
                    bounds(page)
                    page.screenshot(path=str(args.artifacts / f'after-{width}x{height}-{name}-caption.png'))
                    act(caption_details.locator('summary'))
                    instructions = caption_details
                    instructions.locator('summary').focus()
                    page.keyboard.press('Enter')
                    assert instructions.get_attribute('open') is not None
                    bounds(page)
                    act(instructions.locator('summary'))
                    if name.startswith('paper'):
                        act(page.locator('.article-reader-paper-options summary'))
                        bounds(page)
                        slider = page.locator('#reader-paper-range')
                        slider.focus()
                        page.keyboard.press('Home')
                        assert slider.input_value() == '0'
                        page.keyboard.press('ArrowRight')
                        assert slider.input_value() == '1'
                        page.keyboard.press('End')
                        assert slider.input_value() == '100'
                        # Real touch interaction with the native range, not a JS input event.
                        if width < 900:
                            box = slider.bounding_box()
                            # Locator tap waits for the scrollable disclosure's
                            # range to be visible and stable before native touch.
                            slider.tap(position={'x': box['width'] * .5, 'y': box['height'] / 2})
                            assert 5 < int(slider.input_value()) < 95
                        act(caption_details.locator('summary'))
                        assert not page.locator('.article-reader-paper-options').evaluate('d=>d.open')
                        assert page.locator('dialog details[open]').count() == 1
                        act(caption_details.locator('summary'))
                        for attr, value in [('cover', '0'), ('reveal', '100'), ('cover', '0')]:
                            act(page.locator(f'dialog [data-paper-{attr}]'))
                            assert page.locator('#reader-paper-range').input_value() == value
                            assert page.locator('.article-prose [data-paper-controls] input').input_value() == value
                            assert page.locator('dialog .article-paper-window:visible').count() == (0 if value == '100' else 3 if name == 'paper2' else 1)
                        page.screenshot(path=str(args.artifacts / f'after-{width}x{height}-{name}-covered.png'))
                        result['steps'].append('cover/reveal twice; all paper windows and article state synchronized')
                    act(page.locator('[data-reader-fit]'))
                    act(page.locator('[data-reader-zoom-in]'))
                    act(page.locator('[data-reader-zoom-in]'))
                    assert page.locator('[data-reader-scale]').inner_text() == '225%'
                    # The wider photograph/profile still fits vertically at 225%
                    # now that the viewport is taller. Enlarge enough to pan both axes.
                    zoom_label = '225%'
                    if name in ['paper4', 'profile']:
                        act(page.locator('[data-reader-zoom-in]'))
                        act(page.locator('[data-reader-zoom-in]'))
                        zoom_label = '506%'
                    assert page.locator('[data-reader-scale]').inner_text() == zoom_label
                    viewport = page.locator('.article-reader-viewport')
                    viewport.focus()
                    page.keyboard.press('ArrowRight')
                    page.keyboard.press('PageDown')
                    page.wait_for_function('document.querySelector(".article-reader-viewport").scrollTop>0')
                    if width < 900:
                        cd = context.new_cdp_session(page)
                        box = viewport.bounding_box()
                        # Native two-axis pan using a finger, away from the scroll extents.
                        viewport.evaluate('e=>e.scrollTo(0,0)')
                        x, y = box['x'] + box['width'] * .85, box['y'] + box['height'] * .85
                        cd.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                        for step in range(1, 9):
                            cd.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x - step * box['width'] * .06, 'y': y - step * box['height'] * .06}]})
                        cd.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                        page.wait_for_function('document.querySelector(".article-reader-viewport").scrollTop>0 && document.querySelector(".article-reader-viewport").scrollLeft>0')
                        cd.detach()
                    else:
                        page.mouse.move(m['viewport']['x'] + 100, m['viewport']['y'] + 80)
                        page.mouse.wheel(200, 200)
                        page.wait_for_function('document.querySelector(".article-reader-viewport").scrollLeft>0')
                    page.screenshot(path=str(args.artifacts / f'after-{width}x{height}-{name}-zoom-pan.png'))
                    result['steps'].append(zoom_label + (' zoom, keyboard scroll, native touch pan' if width < 900 else ' zoom, keyboard scroll, two-axis mouse wheel'))
                    if width == 390:
                        resize(page, 844, 390)
                        bounds(page)
                        assert page.locator('[data-reader-scale]').inner_text() == zoom_label
                        if name.startswith('paper'):
                            assert page.locator('#reader-paper-range').input_value() == '0'
                        page.screenshot(path=str(args.artifacts / f'after-rotated-{name}.png'))
                        resize(page, width, height)
                        bounds(page)
                        result['steps'].append('portrait → landscape → portrait preserves zoom and paper')
                    act(page.locator('[data-reader-zoom-out]'))
                    assert page.locator('[data-reader-scale]').inner_text() == ('338%' if name in ['paper4', 'profile'] else '150%')
                    act(page.locator('[data-reader-fit]'))
                    assert page.locator('[data-reader-scale]').inner_text() == '100%'
                    assert viewport.evaluate('e=>e.scrollTop===0&&e.scrollLeft===0')
                    # Browser's native dialog focus loop includes the disclosure summaries.
                    page.locator('[data-reader-close]').focus()
                    for _ in range(16):
                        page.keyboard.press('Tab')
                        if not page.evaluate('!!document.activeElement.closest("dialog")'):
                            # Chromium can hand focus to browser chrome at the wrap.
                            # No focusable element in the underlying document may receive it.
                            assert page.evaluate('document.activeElement===document.body')
                            page.keyboard.press('Tab')
                            assert page.evaluate('!!document.activeElement.closest("dialog")')
                    result['steps'].append('Tab stays in dialog; disclosures and range work with keyboard')
                page.keyboard.press('Escape')
                closed(page)
                assert not page.locator('dialog').evaluate('d=>d.open')
                assert button.evaluate('e=>e===document.activeElement')
                assert abs(page.evaluate('scrollY') - saved_y) <= 2
                assert page.evaluate('document.documentElement.style.overflow') != 'hidden'
                result['steps'].append('Escape restores opener focus and reading scroll')
                if args.phase == 'after':
                    act(button)
                    page.locator('dialog img').evaluate('i=>i.decode()')
                    assert page.locator('dialog details[open]').count() == 0
                    assert page.locator('[data-reader-scale]').inner_text() == ('300%' if name == 'profile' else '100%')
                    act(page.locator('[data-reader-close]'))
                    closed(page)
                    assert button.evaluate('e=>e===document.activeElement')
                    result['steps'].append('reopen resets disclosures and zoom; close button restores focus')
                print(args.phase, width, height, name, round(m['availableHeight'], 1), 'PASS', flush=True)
            context.close()
        if args.phase == 'after' and args.only == 'all':
            for width, height in matrix:
                context = browser.new_context(viewport={'width': width, 'height': height}, java_script_enabled=False)
                page = context.new_page()
                for article in ['mountains-2', 'mountains-4']:
                    page.goto(base + '/writing/articles/' + article + '/')
                    assert not page.locator('dialog').is_visible()
                    assert page.locator('.article-image-enlarge').count() == 0
                    assert page.locator('.article-prose [data-paper-controls]:visible').count() == 0
                    figure = page.locator('.article-prose [data-paper-figure]')
                    figure.locator('img').evaluate('i=>i.decode()')
                    assert figure.locator('.article-paper-window:visible').count() == 0
                    assert figure.locator('figcaption').is_visible()
                    assert figure.locator('a[href*="/original/"]').count() >= 1
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    figure.scroll_into_view_if_needed()
                page.screenshot(path=str(args.artifacts / f'after-{width}x{height}-no-js.png'))
                context.close()
            # With normal motion preference there must still be no new animated controls or paper.
            context = browser.new_context(viewport={'width': 320, 'height': 690}, reduced_motion='no-preference')
            page = context.new_page()
            page.goto(base + '/writing/articles/mountains-2/')
            page.locator('.article-prose [data-paper-figure] .article-image-enlarge').click()
            assert page.locator('dialog').evaluate('d=>d.getAnimations({subtree:true}).length') == 0
            original_url = page.locator('[data-reader-original]').get_attribute('href')
            page.locator('[data-reader-original]').click()
            page.wait_for_url(original_url)
            page.locator('img').evaluate('i=>i.decode()')
            assert page.locator('img').evaluate('i=>i.naturalWidth===3600&&i.naturalHeight===4380')
            supplemental['originalNavigation'] = 'Clicked persistent original link; browser decoded full 3600×4380 image'
            context.close()
            context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            page = context.new_page()
            page.goto(base + '/writing/articles/mountains-2/')
            button = page.locator('.article-prose [data-paper-figure] .article-image-enlarge')
            button.scroll_into_view_if_needed()
            relative_top = button.evaluate('e=>e.getBoundingClientRect().top/innerHeight')
            button.tap()
            resize(page, 844, 390)
            page.locator('[data-reader-close]').tap()
            closed(page)
            assert button.evaluate('e=>e===document.activeElement')
            assert abs(button.evaluate('e=>e.getBoundingClientRect().top/innerHeight') - relative_top) < .01
            button.tap()
            assert page.locator('[data-reader-scale]').inner_text() == '100%'
            page.locator('[data-reader-close]').tap()
            closed(page)
            supplemental['rotatedClose'] = 'Closed and reopened in landscape; opener focus and relative reading position restored'
            context.close()
        assert not errors, errors
        browser.close()
finally:
    server.shutdown()
    server.server_close()
    thread.join()
    (args.artifacts / f'{args.phase}-browser.json').write_text(json.dumps({'results': results, 'landscapes': landscapes, 'errors': errors, 'supplemental': supplemental}, ensure_ascii=False, indent=2))
