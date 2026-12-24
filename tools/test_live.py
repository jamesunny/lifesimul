#!/usr/bin/env python3
"""Smoke test a deployed Starlight Chronicle URL in headless Chromium."""
import os, sys, time
from playwright.sync_api import sync_playwright

url = sys.argv[1]
OUT = os.environ.get('SHOT_DIR', '/workspace/downloads')
name = sys.argv[2] if len(sys.argv) > 2 else 'live'
fails = []
def check(label, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + label + (f' — {extra}' if extra else ''))
    if not cond: fails.append(label)

with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width': 1320, 'height': 900}, locale='ko-KR')
    pg = c.new_page()
    errs, failsreq = [], []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.on('requestfailed', lambda r: failsreq.append(r.url + ' :: ' + str(r.failure)))
    pg.on('response', lambda r: failsreq.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    pg.goto(url, wait_until='load'); pg.wait_for_timeout(2200)
    check('title', '별빛 연대기' in pg.title(), pg.title())
    check('hero', pg.is_visible('.hero-title'))
    check('chart 12 bars', pg.locator('#birth-chart .bar-row').count() == 12)
    check('fonts: Gowun Batang loaded', pg.evaluate("() => document.fonts.check(\"16px 'Gowun Batang'\")"))
    check('fonts: Cormorant Garamond loaded', pg.evaluate("() => document.fonts.check(\"16px 'Cormorant Garamond'\")"))
    check('world map drawn', pg.evaluate("() => { const c=document.querySelector('#world-map'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>10) n++; return n; }") > 500)
    pg.screenshot(path=os.path.join(OUT, f'lifesimul-live-{name}-home.png'))
    pg.click('#btn-start'); pg.wait_for_timeout(1100)
    check('birth screen', pg.locator('#screen-birth.active').count() == 1)
    check('birth card', '태어난 곳' in pg.inner_text('#birth-card'))
    pg.click('#btn-enter-life'); pg.wait_for_timeout(400)
    check('life screen', pg.locator('#screen-life.active').count() == 1)
    pg.evaluate("() => { window.__lifesimul.play.speed = 150; }")
    t0 = time.time(); ok = False
    while time.time() - t0 < 30:
        if pg.locator('#ms-continue').count() and pg.evaluate("() => !document.querySelector('#overlay').hidden"):
            pg.fill('#ms-note', '별빛 아래에서'); pg.click('#ms-continue'); pg.wait_for_timeout(120)
        elif pg.locator('#offer-opts').count() and pg.evaluate("() => !document.querySelector('#overlay').hidden"):
            pg.locator('.offer-opt').first.click(); pg.wait_for_timeout(150)
        age = pg.evaluate("() => window.__lifesimul.life.age")
        if age >= 20: ok = True; break
        pg.wait_for_timeout(150)
    check('life advances past age 20', ok, pg.evaluate("() => window.__lifesimul.life.age"))
    pg.screenshot(path=os.path.join(OUT, f'lifesimul-live-{name}-life.png'))
    # clear any pending overlay before switching language
    for _ in range(30):
        if pg.evaluate("() => document.querySelector('#overlay').hidden"): break
        if pg.locator('#ms-continue').count(): pg.locator('#ms-continue').click()
        elif pg.locator('#offer-opts').count(): pg.locator('.offer-opt').first.click()
        pg.wait_for_timeout(150)
    pg.evaluate("() => document.querySelector('#btn-lang').click()"); pg.wait_for_timeout(400)
    check('language switch', pg.evaluate('document.documentElement.lang') == 'en')
    pg.evaluate("() => document.querySelector('#btn-lang').click()"); pg.wait_for_timeout(200)
    check('no page/console errors', len(errs) == 0, errs[:4])
    check('no failed/4xx requests', len(failsreq) == 0, failsreq[:4])
    b.close()

print('RESULT', name, 'PASS' if not fails else 'FAIL ' + str(fails))
sys.exit(0 if not fails else 1)
