#!/usr/bin/env python3
"""인생여권(lifesimul) 라이브 스모크 테스트 — 배포된 URL 을 모바일 세로뷰(390×844) + iOS Safari 하단바 가용 높이(390×660)로 확인.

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
    # 외국 출생 검증: 직접 고르기로 이집트 선택 (버튼 → 나라 고르기 시트 → 검색 → 선택)
    pg.click('#birthChoose')
    pg.wait_for_timeout(250)
    check('birth country picker button present', pg.is_visible('#birthCountryBtn'), pg.inner_text('#birthCountryBtnName'))
    pg.click('#birthCountryBtn')
    pg.wait_for_timeout(450)
    check('birth country picker sheet opens', pg.is_visible('#sheetBackdrop'))
    check('birth country picker lists 86 countries', pg.locator('#countryList .country-row').count() == 86, pg.locator('#countryList .country-row').count())
    check('birth country picker has popular chips', pg.locator('.country-chips .country-chip').count() >= 12, pg.locator('.country-chips .country-chip').count())
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-country-picker.png'))
    pg.fill('#countrySearchInput', '이집트')
    pg.wait_for_timeout(300)
    check('birth country search finds 이집트', pg.locator('#countryList .country-row[data-code="EGY"]').count() == 1, pg.locator('#countryList .country-row').count())
    pg.locator('#countryList .country-row[data-code="EGY"]').click()
    pg.wait_for_timeout(300)
    check('birth country button shows 이집트', pg.inner_text('#birthCountryBtnName').strip() == '이집트', pg.inner_text('#birthCountryBtnName'))
    check('birth preview shows 이집트', '이집트' in pg.inner_text('#birthPreview'), pg.inner_text('#birthPreview')[:60])
    check('birth country select synced (EGY)', pg.eval_on_selector('#birthCountrySelect', 'e => e.value') == 'EGY')
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-country-select.png'))
    pg.click('#introScreen .start-btn')
    pg.wait_for_timeout(800)
    check('birth reveal screen', pg.is_visible('#birthScreen'))
    country = pg.inner_text('#birthCountry').strip()
    city = pg.inner_text('#birthCity').strip()
    check('birth reveal heading is chosen country (이집트)', country == '이집트', country)
    check('birth reveal heading is not default 대한민국', country != '대한민국', country)
    check('birth reveal flag matches (🇪🇬)', pg.inner_text('#birthFlag').strip() == '🇪🇬', pg.inner_text('#birthFlag').strip())
    check('birth reveal city is Egyptian', any(x in city for x in ('카이로', '알렉산드리아', '기자', '룩소르')), city)
    check('birth reveal marks chosen country', '직접 고른 나라' in pg.inner_text('#birthNote'), pg.inner_text('#birthNote'))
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

    # ---- 이벤트 팝업 : Higgsfield 2D 일러스트(evt-*.webp) 적용, 옛 벡터 SVG 0건 ----
    for _ in range(14):
        pg.evaluate("() => { if (typeof maybeRandomEvent === 'function') maybeRandomEvent(); }")
        pg.wait_for_timeout(110)
        if pg.is_visible('#sheetBackdrop'):
            break
    check('event popup opens (예상치 못한 일)', pg.is_visible('#sheetBackdrop'))
    pg.wait_for_timeout(400)
    ev = pg.evaluate("""() => {
      const card = document.querySelector('#sheetContent .illus-card');
      const img = card ? card.querySelector('img.illus-img') : null;
      const r = card ? card.getBoundingClientRect() : null;
      return {
        src: img ? img.getAttribute('src') : '', natW: img ? img.naturalWidth : 0, natH: img ? img.naturalHeight : 0,
        complete: img ? img.complete : false, decoding: img ? img.decoding : '', loading: img ? img.getAttribute('loading') : '',
        cardW: r ? Math.round(r.width) : 0, cardH: r ? Math.round(r.height) : 0,
        svgInDoc: document.querySelectorAll('svg').length,
        dataSvgImgs: Array.from(document.images).filter(i => (i.getAttribute('src') || '').startsWith('data:image/svg')).length,
        htmlHasSvgText: document.documentElement.innerHTML.includes('<svg') || document.documentElement.innerHTML.includes('data:image/svg')
      };
    }""")
    check('event popup illus-card is a Higgsfield evt-*.webp <img>', ev['src'].startswith('assets/art/evt-') and ev['src'].endswith('.webp'), ev['src'])
    check('event popup illustration loaded (naturalWidth > 0)', ev['complete'] and ev['natW'] == 640 and ev['natH'] == 270, f"{ev['natW']}x{ev['natH']}")
    check('event popup illustration is lazy+async', ev['loading'] == 'lazy' and ev['decoding'] == 'async', ev)
    check('event popup card fixed aspect ratio 640:270 (CLS 0)', ev['cardW'] > 0 and abs(ev['cardH'] - ev['cardW'] * 270 / 640) <= 2, f"{ev['cardW']}x{ev['cardH']}")
    check('zero vector SVG anywhere on page (popup open)', ev['svgInDoc'] == 0 and ev['dataSvgImgs'] == 0 and not ev['htmlHasSvgText'], ev)
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-event-art-fixed.png'))
    pg.evaluate("() => { document.getElementById('sheetBackdrop').classList.remove('show'); }")
    pg.wait_for_timeout(150)

    art_map = pg.evaluate("""() => {
      const cats = ['weather','money','health','work','social','danger','love','family','business','property','car','pet','baby','wedding','death','diagnosis','promotion','lottery','danger2','generic','study','exercise','game','rest','selfcare','counsel','hobby','trip','party','parttime','school'];
      const out = {};
      for (const c of cats) { const h = illustrationCard(c, 'x'); const m = h.match(/assets\\/art\\/(evt-[a-z0-9-]+)\\.webp/); out[c] = (m && h.indexOf('<svg') === -1) ? m[1] : null; }
      return out;
    }""")
    missing_cats = [c for c, v in art_map.items() if not v]
    check('all 31 illustration categories map to evt-*.webp', not missing_cats, missing_cats)
    evt_files = sorted(set(v for v in art_map.values() if v))
    evt_load = pg.evaluate("""async (files) => { const res = {}; await Promise.all(files.map(f => new Promise(resolve => { const im = new Image(); im.onload = () => { res[f] = im.naturalWidth + 'x' + im.naturalHeight; resolve(); }; im.onerror = () => { res[f] = 'ERR'; resolve(); }; im.src = 'assets/art/' + f + '.webp'; }))); return res; }""", evt_files)
    bad_evt = {k: v for k, v in evt_load.items() if v == 'ERR' or not v.startswith('640x270')}
    check('all evt-*.webp illustrations load at 640x270', not bad_evt, bad_evt)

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

    # ================= iOS Safari 하단 플로팅 바 가용 높이 390×660 검증 =================
    c.close()

    def hit_ok(pg, sel):
        return pg.evaluate("""(sel) => { const el=document.querySelector(sel); if(!el) return {ok:false, why:'missing'}; const r=el.getBoundingClientRect(); const vw=innerWidth, vh=innerHeight; const rect={t:Math.round(r.top), b:Math.round(r.bottom), h:Math.round(r.height), vh}; if(r.width<=0||r.height<=0) return {ok:false, why:'zero', rect}; if(r.top<-0.5||r.left<-0.5||r.bottom>vh+0.5||r.right>vw+0.5) return {ok:false, why:'outside', rect}; const hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); const ok=!!(hit&&(hit===el||el.contains(hit))); return {ok, why: ok?'':'blocked', hit: hit?(hit.id||hit.className||hit.tagName):null, rect}; }""", sel)

    c2 = b.new_context(viewport={'width': 390, 'height': 660}, locale='ko-KR', is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = c2.new_page()
    errs2, failsreq2 = [], []
    pg.on('pageerror', lambda e: errs2.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs2.append('console: ' + m.text) if m.type == 'error' else None)
    pg.on('requestfailed', lambda r: failsreq2.append(r.url + ' :: ' + str(r.failure)))
    pg.on('response', lambda r: failsreq2.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    pg.goto(url, wait_until='load')
    pg.wait_for_timeout(2600)
    check('short660 title visible', pg.is_visible('#titleScreen'))
    check('short660 dynamic viewport (phone fills 100dvh, no root scroll)', pg.evaluate('() => document.scrollingElement.scrollHeight - window.innerHeight <= 1 && Math.abs(document.getElementById("phone").getBoundingClientRect().bottom - window.innerHeight) <= 1'))
    pg.click('#titleScreen')
    pg.wait_for_timeout(400)
    check('short660 intro screen', pg.is_visible('#introScreen'))
    h = hit_ok(pg, '#introScreen .start-btn')
    check('short660 intro start button fully visible & clickable', h['ok'], h)
    h = hit_ok(pg, '#birthChoose')
    check('short660 나라 직접 고르기 button visible & clickable', h['ok'], h)
    pg.click('#birthChoose')
    pg.wait_for_timeout(250)
    h = hit_ok(pg, '#birthCountryBtn')
    check('short660 country picker button visible & clickable', h['ok'], h)
    pg.click('#birthCountryBtn')
    pg.wait_for_timeout(400)
    check('short660 country picker sheet opens', pg.is_visible('#sheetBackdrop'))
    pg.fill('#countrySearchInput', '일본')
    pg.wait_for_timeout(300)
    row = pg.locator('#countryList .country-row[data-code="JPN"]')
    check('short660 search finds 일본', row.count() == 1, pg.locator('#countryList .country-row').count())
    h = hit_ok(pg, '#countryList .country-row[data-code="JPN"]')
    check('short660 일본 row clickable', h['ok'], h)
    row.click()
    pg.wait_for_timeout(300)
    check('short660 country button shows 일본', pg.inner_text('#birthCountryBtnName').strip() == '일본', pg.inner_text('#birthCountryBtnName'))
    h = hit_ok(pg, '#introScreen .start-btn')
    check('short660 intro start button still clickable after choosing', h['ok'], h)
    pg.fill('#nameInput', '김지호')
    pg.click('#introScreen .start-btn')
    pg.wait_for_timeout(800)
    check('short660 birth reveal screen', pg.is_visible('#birthScreen'))
    check('short660 birth reveal country is chosen 일본', pg.inner_text('#birthCountry').strip() == '일본', pg.inner_text('#birthCountry'))
    h = hit_ok(pg, '#btnBirthGo')
    check('short660 birth reveal start button fully visible & clickable', h['ok'], h)
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-safari-660-birth.png'))
    pg.click('#btnBirthGo')
    pg.wait_for_timeout(1800)
    check('short660 header visible', pg.is_visible('#header'))
    for sel, label in [('#btnActivity', '활동'), ('#btnHealth', '건강'), ('#btnLove', '관계'), ('#btnBiz', '재산'), ('button.next-year-btn', '다음 해로 넘어가기')]:
        h = hit_ok(pg, sel)
        check(f'short660 {label} button fully visible & clickable', h['ok'], h)
    geo = pg.evaluate("""() => { const q=s=>{const r=document.querySelector(s).getBoundingClientRect(); return {t:Math.round(r.top), b:Math.round(r.bottom), h:Math.round(r.height)};}; return {vh: innerHeight, dock: q('#actionDock'), next: q('.next-year-btn'), stage: q('#stageWindow'), log: q('#logFeed')}; }""")
    check('short660 action dock ends inside viewport with bottom margin', geo['dock']['b'] <= geo['vh'] and geo['next']['b'] <= geo['vh'] - 8, geo)
    check('short660 log feed starts right under Phaser stage', abs(geo['log']['t'] - geo['stage']['b']) <= 2, geo)
    check('short660 Phaser 2D character sprite', wait_until(lambda: pg.evaluate("() => { const s=window.__phaserGame && window.__phaserGame.scene && window.__phaserGame.scene.keys.stage; return !!(s && s.char && s.char.texture && /^char-[mf]-/.test(s.char.texture.key)); }"), timeout=7))
    tex = pg.evaluate("""() => { const s=window.__phaserGame.scene.keys.stage, tx=s.textures; const keys=[]; for (const sx of ['m','f']) for (const st of ['child','teen','youth','adult','mid','elder']) keys.push('char-'+sx+'-'+st); const img=s.char.texture.getSourceImage(); return {exists: keys.filter(k=>tx.exists(k)).length, total: keys.length, key: s.char.texture.key, srcW: img.width, srcH: img.height, dispH: Math.round(s.char.displayHeight)}; }""")
    check('short660 12 Higgsfield 2D character textures loaded', tex['exists'] == 12 and tex['total'] == 12 and tex['srcW'] >= 120 and tex['srcH'] >= 380, tex)
    av = pg.evaluate("() => { const i=document.querySelector('#avatar img.avatar-face'); return i ? {src: i.getAttribute('src'), w: i.naturalWidth} : null; }")
    check('short660 header avatar uses matching face illustration', bool(av) and ('face-m-child.webp' in av['src'] or 'face-f-child.webp' in av['src']) and av['w'] > 0, av)
    wait_until(lambda: pg.evaluate("() => document.querySelectorAll('#achToastWrap .ach-toast').length === 0"), timeout=25, step=0.4)
    pg.wait_for_timeout(350)
    pg.screenshot(path=os.path.join(OUT, 'lifesimul-safari-viewport-fixed.png'))
    age0s = pg.evaluate("() => window.LifeGame.S.age")
    pg.click('button.next-year-btn')
    pg.wait_for_timeout(700)
    check('short660 next year advances age', pg.evaluate("() => window.LifeGame.S.age") == age0s + 1, f'{age0s} -> {pg.evaluate("() => window.LifeGame.S.age")}')
    check('short660 zero page/console errors', len(errs2) == 0, errs2[:4])
    check('short660 no failed/4xx requests', len(failsreq2) == 0, failsreq2[:4])
    c2.close()
    b.close()

print('RESULT', url, 'PASS' if not fails else 'FAIL ' + str(fails))
sys.exit(0 if not fails else 1)
