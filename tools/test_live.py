#!/usr/bin/env python3
"""인생여권(lifesimul) 라이브 스모크 테스트 — 배포된 URL 을 모바일 세로뷰(390×844)로 확인.

사용법: python3 tools/test_live.py https://lifesimul.vercel.app/ [name]
  · 타이틀 → 인트로 → 출생지 공개 → 8살부터 플레이 → 활동/다음 해
  · Phaser 3 캔버스 · 아트 이미지(200 OK, naturalWidth > 0) · 콘솔 에러 0
  · 스크린샷: downloads/lifesimul-passport-home.png, downloads/lifesimul-passport-play.png
"""
import os
import sys
import time

_VL = '/workspace/vendor-libs/root/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_VL):
    os.environ['LD_LIBRARY_PATH'] = _VL + ':/workspace/vendor-libs/root/lib/x86_64-linux-gnu:' + os.environ.get('LD_LIBRARY_PATH', '')

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'https://lifesimul.vercel.app/'
OUT = os.environ.get('SHOT_DIR', '/workspace/downloads')
os.makedirs(OUT, exist_ok=True)
fails = []


def check(label, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + label + (f' — {extra}' if extra else ''))
    if not cond:
        fails.append(label)


def wait_until(fn, timeout=8.0, step=0.15):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if fn():
                return True
        except Exception:
            pass
        time.sleep(step)
    return False


with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = c.new_page()
    errs, failsreq = [], []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.on('requestfailed', lambda r: failsreq.append(r.url + ' :: ' + str(r.failure)))
    pg.on('response', lambda r: failsreq.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    pg.goto(url, wait_until='load')
    pg.wait_for_timeout(2600)

    check('title', '인생여권' in pg.title(), pg.title())
    check('title screen visible', pg.is_visible('#titleScreen'))
    check('hero art loaded', pg.eval_on_selector('.title-bg', 'e => e.complete && e.naturalWidth > 0'), pg.eval_on_selector('.title-bg', 'e => e.naturalWidth'))
    check('Phaser booted', pg.evaluate("() => !!(window.__phaserGame && window.__phaserGame.canvas)"))
    check('mobile no horizontal overflow', pg.evaluate('document.documentElement.scrollWidth - window.innerWidth') <= 2)
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-passport-home.png'))

    pg.click('#titleScreen')
    pg.wait_for_timeout(400)
    check('intro screen', pg.is_visible('#introScreen'))
    check('cover art loaded', pg.eval_on_selector('.intro-cover', 'e => e.complete && e.naturalWidth > 0'))
    pg.fill('#nameInput', '김여권')
    # 외국 출생 검증: 직접 고르기로 이집트 선택
    pg.click('#birthChoose')
    pg.wait_for_timeout(200)
    check('birth country select present', pg.is_visible('#birthCountrySelect'))
    pg.select_option('#birthCountrySelect', 'EGY')
    pg.wait_for_timeout(200)
    pg.click('#introScreen .start-btn')
    pg.wait_for_timeout(800)
    check('birth reveal screen', pg.is_visible('#birthScreen'))
    country = pg.inner_text('#birthCountry').strip()
    check('birth reveal heading is chosen country (이집트)', country == '이집트', country)
    check('birth reveal heading is not default 대한민국', country != '대한민국', country)
    check('birth reveal flag matches (🇪🇬)', pg.inner_text('#birthFlag').strip() == '🇪🇬', pg.inner_text('#birthFlag').strip())
    check('birth country drawn', len(country) > 0, country)
    pg.click('#btnBirthGo')
    pg.wait_for_timeout(1700)
    check('header visible', pg.is_visible('#header'))
    check('age 8 start', pg.inner_text('#ageBadge').replace('\n', '').replace(' ', '').startswith('8'))
    check('birth label in header', len(pg.inner_text('#birthLabel').strip()) > 3, pg.inner_text('#birthLabel'))
    check('log has entries', pg.locator('#logFeed .entry').count() >= 8, pg.locator('#logFeed .entry').count())
    check('Phaser character sprite', wait_until(lambda: pg.evaluate("() => { const g=window.__phaserGame; const s=g&&g.scene&&g.scene.keys&&g.scene.keys.stage; return !!(s && s.char); }"), timeout=7))
    check('Phaser stage backgrounds', pg.evaluate("() => { const s=window.__phaserGame.scene.keys.stage; return Object.keys(s.bgs||{}).length >= 6; }"))

    # 행동력 소비 (활동 → 공부하기)
    smart0 = pg.evaluate("() => window.LifeGame.S.stats.smart")
    pg.click('#btnActivity')
    pg.wait_for_timeout(350)
    check('activity sheet opens', pg.is_visible('#sheetBackdrop'))
    pg.locator('.sheet-option').first.click()
    pg.wait_for_timeout(450)
    smart1 = pg.evaluate("() => window.LifeGame.S.stats.smart")
    check('study raises 지능', smart1 > smart0, f'{smart0} -> {smart1}')
    check('AP consumed', pg.inner_text('#apCount').strip() == '3/4', pg.inner_text('#apCount'))
    # 중복 옛 DOM 방/캐릭터 일러스트가 로그에 남지 않아야 한다
    check('log feed has no legacy illus-card', pg.locator('#logFeed .illus-card').count() == 0, pg.locator('#logFeed .illus-card').count())
    geo = pg.evaluate("""() => { const h=document.getElementById('header').getBoundingClientRect(); const w=document.getElementById('achToastWrap').getBoundingClientRect(); const lf=document.getElementById('logFeed').getBoundingClientRect(); const sw=document.getElementById('stageWindow').getBoundingClientRect(); return {headerBottom: Math.round(h.bottom), wrapTop: Math.round(w.top), logTop: Math.round(lf.top), stageBottom: Math.round(sw.bottom)}; }""")
    check('achievement toast below header (no overlap)', geo['wrapTop'] >= geo['headerBottom'], geo)
    check('log feed starts right under Phaser stage', abs(geo['logTop'] - geo['stageBottom']) <= 2, geo)
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-passport-play.png'))
    import shutil
    shutil.copyfile(os.path.join(OUT, 'lifesimul-passport-play.png'), os.path.join(OUT, 'lifesimul-passport-play-fixed.png'))

    age0 = pg.evaluate("() => window.LifeGame.S.age")
    pg.click('button.next-year-btn')
    pg.wait_for_timeout(700)
    age1 = pg.evaluate("() => window.LifeGame.S.age")
    check('next year advances age', age1 == age0 + 1, f'{age0} -> {age1}')
    check('AP refilled', pg.inner_text('#apCount').strip() == '4/4', pg.inner_text('#apCount'))

    # 아트 이미지 전부 로드 확인
    imgs_ok = pg.evaluate("() => Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)")
    check('all <img> loaded (naturalWidth > 0)', imgs_ok)
    bg_ok = pg.evaluate("() => { const s=window.__phaserGame.scene.keys.stage; return Object.values(s.bgs||{}).every(b => b._loaded); }")
    check('all stage art textures loaded', bg_ok)

    check('zero page/console errors', len(errs) == 0, errs[:4])
    check('no failed/4xx requests', len(failsreq) == 0, failsreq[:4])
    b.close()

print('RESULT', url, 'PASS' if not fails else 'FAIL ' + str(fails))
sys.exit(0 if not fails else 1)
