#!/usr/bin/env python3
"""Headless end-to-end verification for Starlight Chronicle (별빛 연대기)."""
import http.server
import json
import os
import socketserver
import sys
import threading
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('SHOT_DIR', '/workspace/downloads')
os.makedirs(OUT, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

handler = lambda *a, **kw: Quiet(*a, directory=ROOT, **kw)
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
srv.daemon_threads = True
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{port}/index.html'

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' — ' + str(extra)) if extra else ''))

def run_playthrough(page, auto=True, max_seconds=120):
    """Play one full life quickly using the debug speed handle."""
    page.evaluate("() => { const G = window.__lifesimul; G.play.speed = 400; G.play.paused = false; }")
    if auto:
        if not page.evaluate("() => window.__lifesimul.play.auto"):
            page.click('#btn-auto')
    else:
        page.evaluate("() => { if (window.__lifesimul.play.auto) document.querySelector('#btn-auto').click(); }")
    offers_clicked = 0
    milestones = 0
    notes = ['첫 기억은 노란 저녁이었다', '천천히 걷기로 했다', '가족과 밥 먹는 시간', '엄마의 손', '바다를 보러 가고 싶다']
    t0 = time.time()
    while time.time() - t0 < max_seconds:
        st = page.evaluate("""() => ({
            screen: window.__lifesimul.screen,
            overlay: !document.querySelector('#overlay').hidden,
            hasMilestone: !!document.querySelector('#ms-continue'),
            hasOffer: !!document.querySelector('#offer-opts'),
            age: window.__lifesimul.life ? window.__lifesimul.life.age : -1,
            died: window.__lifesimul.life ? !window.__lifesimul.life.alive : false,
        })""")
        if st['screen'] == 'summary':
            break
        if st['overlay'] and st['hasMilestone']:
            page.fill('#ms-note', notes[milestones % len(notes)])
            page.click('#ms-continue')
            milestones += 1
            page.wait_for_timeout(120)
            continue
        if st['overlay'] and st['hasOffer']:
            if not auto:
                page.click('.offer-opt >> nth=0')
                offers_clicked += 1
            page.wait_for_timeout(150)
            continue
        page.wait_for_timeout(150)
    return {'milestones': milestones, 'offers_clicked': offers_clicked, 'seconds': round(time.time() - t0, 1)}

def main():
    errors, console = [], []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1320, 'height': 900}, locale='ko-KR')
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('console', lambda m: console.append((m.type, m.text)) if m.type in ('error', 'warning') else None)

        page.goto(URL, wait_until='load')
        page.wait_for_timeout(1800)

        # ---- HOME ----
        check('title (ko)', '별빛 연대기' in page.title(), page.title())
        check('hero visible', page.is_visible('.hero-title'))
        cnt = page.inner_text('#cnt-today-births')
        check('today births counter > 0', cnt not in ('0', ''), cnt)
        bars = page.locator('#birth-chart .bar-row').count()
        check('birth chart has 12 bars', bars == 12, bars)
        map_nonblank = page.evaluate("""() => { const c = document.querySelector('#world-map'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>10) n++; return n; }""")
        check('world map canvas has pixels', map_nonblank > 500, map_nonblank)
        check('origin select populated', page.locator('#origin-select option').count() > 80, page.locator('#origin-select option').count())
        check('origin defaults to KOR', page.eval_on_selector('#origin-select', 'e => e.value') == 'KOR')
        page.screenshot(path=os.path.join(OUT, 'lifesimul-01-home-desktop.png'), full_page=False)

        # language toggle
        page.click('#btn-lang')
        page.wait_for_timeout(300)
        check('language toggle -> EN', page.evaluate('document.documentElement.lang') == 'en' and 'Starlight' in page.inner_text('#hero-a'), page.inner_text('#hero-a'))
        check('chart note EN', 'Top 12' in page.inner_text('.chart-panel .hint'), page.inner_text('.chart-panel .hint'))
        page.click('#btn-lang')
        page.wait_for_timeout(300)
        check('language toggle -> KO', page.evaluate('document.documentElement.lang') == 'ko')

        # sample past/memorial previews empty initially
        check('home past empty message', page.locator('#home-past-list .empty').count() == 1)

        # setup chips & toggles
        page.click('#sampling-chips .chip[data-sampling="pop"]')
        page.wait_for_timeout(150)
        check('sampling chip switches chart', '인도' in page.inner_text('#birth-chart .bar-row >> nth=0'), page.inner_text('#birth-chart .bar-row >> nth=0').replace('\n', ' '))
        page.click('#sampling-chips .chip[data-sampling="birth"]')
        page.click('#era-chips .chip[data-era="random"]')
        check('era chip active', 'active' in page.get_attribute('#era-chips .chip[data-era="random"]', 'class'))
        page.click('#era-chips .chip[data-era="present"]')
        page.click('#pace-chips .chip[data-pace="30"]')
        page.click('#pace-chips .chip[data-pace="60"]')
        page.click('#btn-music')
        page.wait_for_timeout(400)
        check('music starts via header button', page.evaluate('window.__lifesimul.audio.playing') is True)
        page.click('#btn-music')
        page.wait_for_timeout(200)
        check('music stops via header button', page.evaluate('window.__lifesimul.audio.playing') is False)
        page.click('label.toggle:has(#opt-safe) .toggle-ui')
        page.wait_for_timeout(100)
        check('safe mode toggle off stored', page.evaluate('window.__lifesimul.settings.safeMode') is False)
        page.click('label.toggle:has(#opt-safe) .toggle-ui')
        page.wait_for_timeout(100)
        check('safe mode toggle on stored', page.evaluate('window.__lifesimul.settings.safeMode') is True)

        # ---- BIRTH ----
        page.click('#btn-start')
        page.wait_for_timeout(1200)
        check('birth screen active', page.is_visible('#screen-birth.active') or page.locator('#screen-birth.active').count() == 1)
        btext = page.inner_text('#birth-card')
        check('birth card filled', ('태어난 곳' in btext) and ('타고난 별' in btext), btext[:60].replace('\n', ' '))
        page.screenshot(path=os.path.join(OUT, 'lifesimul-02-birth.png'))
        page.click('#btn-enter-life')
        page.wait_for_timeout(500)
        check('life screen active', page.locator('#screen-life.active').count() == 1)
        check('life HUD age 0', page.inner_text('#life-age').strip() == '0', page.inner_text('#life-age'))
        check('4 stat rings', page.locator('.stat-ring').count() == 4)
        check('4 peers listed', page.locator('.peer-row').count() == 4)
        check('thread svg drawn', page.locator('#life-thread-svg path').count() >= 4, page.locator('#life-thread-svg path').count())

        # ---- PLAY auto full life ----
        info = run_playthrough(page, auto=True, max_seconds=150)
        check('auto playthrough reached summary', page.locator('#screen-summary.active').count() == 1, json.dumps(info, ensure_ascii=False))
        check('milestones paused & noted (>=4)', info['milestones'] >= 4, info['milestones'])
        check('summary shows death cause & age', page.locator('.summary-nums b').count() == 3)
        card_pixels = page.evaluate("""() => { const c = document.querySelector('#lifecard'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=400) if (d[i]>10) n++; return n; }""")
        check('life card canvas drawn', card_pixels > 100, card_pixels)
        check('comparison panel exists (origin KOR)', page.locator('.compare-panel').count() == 1)
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, 'lifesimul-03-summary.png'), full_page=True)

        # timeline & notes
        check('summary timeline entries', page.locator('.sum-log .log-item').count() > 10, page.locator('.sum-log .log-item').count())
        # enshrine
        if page.locator('#sum-enshrine').count():
            page.click('#sum-enshrine')
            page.wait_for_timeout(300)
        check('enshrined flag shown', page.locator('.enshrined-flag').count() == 1)
        past_n = page.evaluate("() => JSON.parse(localStorage.getItem('lifesimul.v1.past') || '[]').length")
        check('saved to past lives', past_n == 1, past_n)

        # ---- HOME after life ----
        page.click('#sum-home')
        page.wait_for_timeout(400)
        check('home shows 1 past preview', page.locator('#home-past-list .mini-life').count() == 1)
        check('home shows 1 memorial preview', page.locator('#home-memorial-list .mini-life').count() == 1)

        # ---- PAST ----
        page.click('.site-nav button[data-nav="past"]')
        page.wait_for_timeout(300)
        check('past list has item', page.locator('#past-list .past-item').count() == 1)
        page.click('#past-list [data-replay]')
        page.wait_for_timeout(200)
        page.click('#ov-replay-go')
        page.wait_for_timeout(500)
        check('replay opens summary (review)', page.locator('#screen-summary.active').count() == 1 and page.locator('#sum-back').count() == 1)
        page.click('#sum-back')
        page.wait_for_timeout(300)
        check('back to past', page.locator('#screen-past.active').count() == 1)
        page.screenshot(path=os.path.join(OUT, 'lifesimul-04-past.png'), full_page=False)

        # ---- MEMORIAL ----
        page.click('.site-nav button[data-nav="memorial"]')
        page.wait_for_timeout(300)
        check('memorial has 1 item', page.locator('.mem-item').count() == 1)
        check('sample lives shown', page.locator('.sample-item').count() == 6)
        page.click('.mem-candle-btn')
        page.wait_for_timeout(200)
        page.fill('[data-tribute-input]', '별빛처럼 오래 기억할게요')
        page.click('[data-tribute-send]')
        page.wait_for_timeout(200)
        check('tribute saved & shown', '별빛처럼' in page.inner_text('.mem-tributes'))
        page.screenshot(path=os.path.join(OUT, 'lifesimul-05-memorial.png'), full_page=False)

        # ---- manual choice playthrough (fast) ----
        page.click('.site-nav button[data-nav="home"]')
        page.wait_for_timeout(300)
        page.click('#btn-start')
        page.wait_for_timeout(700)
        page.click('#btn-enter-life')
        page.wait_for_timeout(300)
        info2 = run_playthrough(page, auto=False, max_seconds=150)
        check('manual playthrough reached summary', page.locator('#screen-summary.active').count() == 1, json.dumps(info2, ensure_ascii=False))
        check('manual offers clicked (>0)', info2['offers_clicked'] > 0, info2['offers_clicked'])
        past_n2 = page.evaluate("() => JSON.parse(localStorage.getItem('lifesimul.v1.past') || '[]').length")
        check('past lives now 2', past_n2 == 2, past_n2)

        # export json
        page.click('#sum-home'); page.wait_for_timeout(200)
        page.click('.site-nav button[data-nav="past"]'); page.wait_for_timeout(300)
        with page.expect_download() as dl:
            page.click('#btn-export')
        download = dl.value
        check('export json download', download.suggested_filename.endswith('.json'), download.suggested_filename)

        # import the exported file back (should merge without duplicates)
        page.click('#btn-import')
        page.wait_for_timeout(200)
        dpath = download.path()
        with open(dpath, 'r', encoding='utf-8') as fh:
            page.fill('#import-text', fh.read())
        page.click('#imp-go')
        page.wait_for_timeout(300)
        check('import keeps 2 records (no dupes)', page.evaluate("() => JSON.parse(localStorage.getItem('lifesimul.v1.past') || '[]').length") == 2)

        # fast start from hero
        page.click('.site-nav button[data-nav="home"]'); page.wait_for_timeout(200)
        page.click('#btn-fast-start'); page.wait_for_timeout(700)
        check('fast start opens birth', page.locator('#screen-birth.active').count() == 1)
        page.click('#btn-enter-life'); page.wait_for_timeout(500)
        check('fast start enters life', page.locator('#screen-life.active').count() == 1)
        # leave the life: nav confirm flow
        page.click('.site-nav button[data-nav="home"]'); page.wait_for_timeout(200)
        check('leave-life confirm shown', page.locator('#ov-leave-go').count() == 1)
        page.click('#ov-leave-stay'); page.wait_for_timeout(200)
        check('stay keeps life screen', page.locator('#screen-life.active').count() == 1)
        page.click('.site-nav button[data-nav="home"]'); page.wait_for_timeout(200)
        page.click('#ov-leave-go'); page.wait_for_timeout(300)
        check('leave goes home + resume btn', page.locator('#screen-home.active').count() == 1 and page.is_visible('#btn-resume-life'))
        page.click('#btn-resume-life'); page.wait_for_timeout(300)
        check('resume returns to life', page.locator('#screen-life.active').count() == 1)
        page.click('.site-nav button[data-nav="home"]'); page.wait_for_timeout(200)
        page.click('#ov-leave-go'); page.wait_for_timeout(200)

        # ---- mobile context ----
        mctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', is_mobile=True, has_touch=True)
        mp = mctx.new_page()
        mp.on('pageerror', lambda e: errors.append('mobile pageerror: ' + str(e)))
        mp.goto(URL, wait_until='load')
        mp.wait_for_timeout(1200)
        ov = mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('mobile home no horizontal overflow', ov <= 2, ov)
        mp.screenshot(path=os.path.join(OUT, 'lifesimul-06-home-mobile.png'))
        mp.click('#btn-start')
        mp.wait_for_timeout(800)
        mp.click('#btn-enter-life')
        mp.wait_for_timeout(500)
        mp.evaluate("() => { window.__lifesimul.play.speed = 200; }")
        mp.wait_for_timeout(1200)
        ov2 = mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('mobile life no horizontal overflow', ov2 <= 2, ov2)
        mp.screenshot(path=os.path.join(OUT, 'lifesimul-07-life-mobile.png'), full_page=False)
        mctx.close()

        ctx.close()
        browser.close()

    errs = [c for c in console if c[0] == 'error']
    check('zero page errors', len(errors) == 0, errors[:3])
    check('zero console errors', len(errs) == 0, errs[:5])
    failed = [r for r in results if not r[1]]
    print('\n==== SUMMARY: %d/%d passed ====' % (len(results) - len(failed), len(results)))
    if failed:
        for f in failed:
            print('FAILED:', f[0], f[2])
        sys.exit(1)

if __name__ == '__main__':
    main()
