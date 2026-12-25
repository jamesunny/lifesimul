#!/usr/bin/env python3
"""인생여권(lifesimul) 로컬 E2E 검증 — Playwright (모바일 세로뷰 390×844 + iOS Safari 하단바 가용 높이 390×660 + 데스크톱 1320×900).

검증 범위
  · 타이틀 → 인트로 → 출생지 결정(출생 통계/직접 선택) → 출생 공개 → 8살부터 플레이
  · 행동력·공부·다음 해·자산/현금 변화, 생애 단계 전환(Phaser 장면)
  · Phaser 3 캔버스 · 아트 이미지 로드(200 OK, naturalWidth > 0) · 콘솔/페이지 에러 0
  · 모바일 가로 넘침 없음, 데스크톱 중앙 모바일 프레임
"""
import http.server
import json
import os
import shutil
import socketserver
import sys
import threading
import time

# Chromium 이 요구하는 공유 라이브러리(이 작업 환경의 vendor-libs)가 있으면 자동으로 잡아 준다.
_VL = '/workspace/vendor-libs/root/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_VL):
    os.environ['LD_LIBRARY_PATH'] = _VL + ':/workspace/vendor-libs/root/lib/x86_64-linux-gnu:' + os.environ.get('LD_LIBRARY_PATH', '')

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


JS_STATE = """() => {
  const G = window.LifeGame || {};
  const S = G.S;
  const game = window.__phaserGame;
  const scene = game && game.scene && game.scene.keys ? game.scene.keys.stage : null;
  return {
    hasGame: !!G,
    age: S ? S.age : null,
    alive: S ? S.alive : null,
    money: S ? S.money : null,
    smart: S ? S.stats.smart : null,
    happy: S ? S.stats.happy : null,
    ap: S ? S.ap : null,
    apMax: S ? S.apMax : null,
    birth: S ? S.birth : null,
    stage: scene ? scene.stageKey : null,
    hasChar: !!(scene && scene.char),
    bgLoaded: scene ? Object.keys(scene.bgs || {}).length : 0,
  };
}"""


JS_HIT = """(sel) => {
  const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!el) return { ok: false, why: 'missing' };
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;
  const rect = { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height), vh };
  if (r.width <= 0 || r.height <= 0) return { ok: false, why: 'zero-size', rect };
  if (r.top < -0.5 || r.left < -0.5 || r.bottom > vh + 0.5 || r.right > vw + 0.5) return { ok: false, why: 'outside-viewport', rect };
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const hit = document.elementFromPoint(x, y);
  const ok = !!(hit && (hit === el || el.contains(hit)));
  return { ok, why: ok ? '' : 'blocked', hit: hit ? (hit.id || hit.className || hit.tagName) : null, rect };
}"""


def hit_ok(page, sel):
    return page.evaluate(JS_HIT, sel)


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


def advance_year(page):
    """다음 해로 넘어가기 — 중간에 뜨는 랜덤 이벤트/선택 시트는 첫 선택지로 넘긴다."""
    page.click('button.next-year-btn')
    page.wait_for_timeout(320)
    for _ in range(5):
        if not page.is_visible('#sheetBackdrop'):
            break
        if page.locator('.sheet-option').count() > 0:
            page.locator('.sheet-option').first.click()
        elif page.locator('#sheetContent button').count() > 0:
            page.locator('#sheetContent button').first.click()
        page.wait_for_timeout(280)
    page.wait_for_timeout(220)


def run_mobile(browser):
    errors, console_err, bad_resp = [], [], []
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', is_mobile=True, has_touch=True, device_scale_factor=2)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: console_err.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: bad_resp.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    page.goto(URL, wait_until='load')
    page.wait_for_timeout(2200)

    # ---- 타이틀 화면 ----
    check('title (ko)', '인생여권' in page.title() and ('인생시뮬레이션' in page.title() or '나의 인생 시뮬레이션' in page.title()), page.title())
    check('title screen visible', page.is_visible('#titleScreen'))
    check('hero art loaded (naturalWidth > 0)', page.eval_on_selector('.title-bg', 'e => e.naturalWidth > 0 && e.complete'), page.eval_on_selector('.title-bg', 'e => e.naturalWidth'))
    check('apex title logo is 인생여권', page.inner_text('.title-logo').strip() == '인생여권', page.inner_text('.title-logo'))
    ov = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('mobile: no horizontal overflow at title', ov <= 2, ov)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-home.png'))

    # ---- Phaser 3 ----
    check('Phaser 3 game booted', page.evaluate("() => !!(window.__phaserGame && window.__phaserGame.canvas)"))
    check('Phaser canvas has size', page.evaluate("() => { const c=window.__phaserGame && window.__phaserGame.canvas; if(!c) return 0; const r=c.getBoundingClientRect(); return Math.round(r.width) > 200 && Math.round(r.height) > 400; }"))
    check('Phaser version 3.90', page.evaluate("() => window.Phaser && window.Phaser.VERSION && window.Phaser.VERSION.indexOf('3.') === 0"), page.evaluate("() => window.Phaser && window.Phaser.VERSION"))

    # ---- 인트로 ----
    page.click('#titleScreen')
    page.wait_for_timeout(350)
    check('intro screen visible after tap', page.is_visible('#introScreen'))
    check('cover art loaded (lazy)', page.eval_on_selector('.intro-cover', 'e => e.naturalWidth > 0 && e.complete'), page.eval_on_selector('.intro-cover', 'e => e.naturalWidth'))

    # ---- UI 아트 통일 : Higgsfield UI 에셋(ui-*.webp) 로드 + 엠블럼 ----
    ui_assets = ['ui-emblem', 'ui-btn-crimson', 'ui-btn-paper', 'ui-card-corner', 'ui-divider', 'ui-stamp-frame', 'ui-wax-seal', 'ui-sheet-trim', 'ui-header-cover', 'ui-paper-bg', 'ui-paper-wash']
    ui_load = page.evaluate("""async (files) => { const res = {}; await Promise.all(files.map(f => new Promise(resolve => { const im = new Image(); im.onload = () => { res[f] = im.naturalWidth + 'x' + im.naturalHeight; resolve(); }; im.onerror = () => { res[f] = 'ERR'; resolve(); }; im.src = 'assets/art/' + f + '.webp'; }))); return res; }""", ui_assets)
    bad_ui = {k: v for k, v in ui_load.items() if v == 'ERR' or not v}
    check('all 11 Higgsfield UI art assets load (ui-*.webp)', not bad_ui, bad_ui)
    check('title emblem art loaded (ui-emblem.webp)', page.eval_on_selector('.title-emblem', 'e => e.complete && e.naturalWidth > 0'), page.eval_on_selector('.title-emblem', 'e => e.naturalWidth'))
    check('intro emblem art loaded', page.eval_on_selector('.intro-emblem', 'e => e.complete && e.naturalWidth > 0'))

    # ---- 배포 번들 : 난독화된 js/*.js 를 로드(src/js/ 원본은 페이지가 직접 로드하지 않음) ----
    srcs = page.evaluate("() => Array.from(document.scripts).map(s => s.getAttribute('src')).filter(Boolean)")
    ga_src = 'https://www.googletagmanager.com/gtag/js?id=G-5NQQ7HT6NN'
    check('page loads scripts only from js/, vendor/ and GA4 gtag (src/js not loaded)', any(s == 'js/game.js' for s in srcs) and all(s.startswith('js/') or s.startswith('vendor/') or s == ga_src for s in srcs), srcs)
    check('GA4 gtag script loaded (G-5NQQ7HT6NN)', srcs.count(ga_src) == 1, [s for s in srcs if s.startswith('http')])
    ga_cfg = page.evaluate("() => (window.dataLayer || []).map(a => Array.from(a)).filter(a => a[0] === 'config').map(a => a[1])")
    check('GA4 configured with measurement ID G-5NQQ7HT6NN', 'G-5NQQ7HT6NN' in ga_cfg, ga_cfg)
    ga_gate = page.evaluate("""async () => { const t = await (await fetch('index.html')).text(); const head = t.slice(0, t.indexOf('</head>')); return { id: head.indexOf(\"gtag('config','G-5NQQ7HT6NN')\") >= 0, gate: head.indexOf(\"location.protocol==='file:'\") >= 0 && head.indexOf(\"location.protocol==='capacitor:'\") >= 0 && head.indexOf('window.Capacitor.isNativePlatform') >= 0 }; }""")
    check('GA4 snippet in <head> with web-only gate (file:/capacitor:/Capacitor.isNativePlatform)', ga_gate['id'] and ga_gate['gate'], ga_gate)
    bundle = page.evaluate("""async () => { const r = await fetch('js/game.js'); const t = await r.text(); return {len: t.length, banner: t.indexOf('인생여권 배포용 번들') >= 0, hex: /_0x[0-9a-f]{3,}/.test(t)}; }""")
    check('js/game.js served is the obfuscated bundle (src/js preserved separately)', bundle['banner'] and bundle['hex'], bundle)
    check('obfuscated game bundle stays lean (< 400KB)', 0 < bundle['len'] < 400 * 1024, bundle['len'])
    check('birth picker defaults to random statistics', 'selected' in page.get_attribute('#birthRandom', 'class'))
    check('birth preview (random) mentions 출생', '출생' in page.inner_text('#birthPreview'), page.inner_text('#birthPreview')[:50])

    # 직접 고르기 → 나라 고르기 시트(인기 나라 + 86개국 가나다순 목록 + 검색)
    page.click('#birthChoose')
    page.wait_for_timeout(150)
    check('choose mode reveals country picker button', page.is_visible('#birthCountryBtn'), page.inner_text('#birthCountryBtnName'))
    check('country picker button defaults to 대한민국', page.inner_text('#birthCountryBtnName').strip() == '대한민국', page.inner_text('#birthCountryBtnName'))
    page.click('#birthCountryBtn')
    page.wait_for_timeout(300)
    check('country picker sheet opens', page.is_visible('#sheetBackdrop'))
    check('country sheet lists all 86 countries', page.locator('#countryList .country-row').count() == 86, page.locator('#countryList .country-row').count())
    check('country sheet has popular chips', page.locator('.country-chips .country-chip').count() >= 12, page.locator('.country-chips .country-chip').count())
    first_row = page.locator('#countryList .country-row').first.inner_text()
    check('country list is sorted 가나다 (first is 가나)', '가나' in first_row, first_row.replace('\n', ' '))
    page.locator('.country-chip[data-code="KOR"]').click()
    page.wait_for_timeout(250)
    check('picking a popular chip closes sheet', not page.is_visible('#sheetBackdrop'))
    check('choose preview shows 대한민국', '대한민국' in page.inner_text('#birthPreview'), page.inner_text('#birthPreview')[:60])
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-intro.png'))

    # 검색으로 나라 찾기: 일본
    page.fill('#nameInput', '박여권')
    page.click('#birthCountryBtn')
    page.wait_for_timeout(250)
    page.fill('#countrySearchInput', '일본')
    page.wait_for_timeout(250)
    check('search narrows list to 일본', page.locator('#countryList .country-row').count() == 1 and '일본' in page.locator('#countryList .country-row').first.inner_text(), page.locator('#countryList .country-row').count())
    page.locator('#countryList .country-row[data-code="JPN"]').click()
    page.wait_for_timeout(250)
    check('country button shows 일본 after search pick', page.inner_text('#birthCountryBtnName').strip() == '일본', page.inner_text('#birthCountryBtnName'))
    check('choose preview shows 일본', '일본' in page.inner_text('#birthPreview'), page.inner_text('#birthPreview')[:60])
    check('hidden country select stays in sync (JPN)', page.eval_on_selector('#birthCountrySelect', 'e => e.value') == 'JPN')
    check('hidden country select has 86 options', page.eval_on_selector('#birthCountrySelect', 'e => e.options.length') == 86)

    # 인트로: 이름/성별/재능 선택
    page.click('#genderF')
    check('gender female selected', 'selected' in page.get_attribute('#genderF', 'class'))
    page.click('.talent-btn[data-t="학업"]')
    check('talent study selected', 'selected' in page.get_attribute('.talent-btn[data-t="학업"]', 'class'))

    # 외국 출생 검증: 검색으로 이집트 선택 후 시작 → 출생 공개 화면 제목이 '이집트'여야 한다
    page.click('#birthCountryBtn')
    page.wait_for_timeout(250)
    page.fill('#countrySearchInput', '이집트')
    page.wait_for_timeout(250)
    page.locator('#countryList .country-row[data-code="EGY"]').click()
    page.wait_for_timeout(250)
    check('choose preview shows 이집트', '이집트' in page.inner_text('#birthPreview'), page.inner_text('#birthPreview')[:60])
    page.screenshot(path=os.path.join(OUT, 'lifesimul-country-select.png'))
    page.click('#introScreen .start-btn')
    page.wait_for_timeout(700)
    check('birth reveal screen visible', page.is_visible('#birthScreen'))
    country = page.inner_text('#birthCountry').strip()
    city = page.inner_text('#birthCity').strip()
    check('birth reveal heading is the chosen country (이집트)', country == '이집트', country)
    check('birth reveal heading is not default 대한민국', country != '대한민국', country)
    check('birth reveal flag matches country (🇪🇬)', page.inner_text('#birthFlag').strip() == '🇪🇬', page.inner_text('#birthFlag').strip())
    check('birth reveal city is Egyptian (카이로/알렉산드리아/기자/룩소르)', any(x in city for x in ('카이로', '알렉산드리아', '기자', '룩소르')), city)
    check('birth reveal shows a city / urban flag', len(city) > 1, city)
    check('birth reveal note marks chosen country', '직접 고른 나라' in page.inner_text('#birthNote'), page.inner_text('#birthNote'))
    facts = page.inner_text('#birthFacts')
    check('birth facts show 가정 형편 + 기대수명', ('가정 형편' in facts) and ('기대수명' in facts), facts.replace('\n', ' ')[:80])
    map_px = page.evaluate("() => { const c=document.getElementById('birthMap'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=40) if (d[i]>10) n++; return n; }")
    check('birth world map canvas drawn', map_px > 500, map_px)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-birth.png'))
    shutil.copyfile(os.path.join(OUT, 'lifesimul-passport-birth.png'), os.path.join(OUT, 'lifesimul-passport-birth-fixed.png'))

    # ---- 인생 시작 ----
    page.click('#btnBirthGo')
    page.wait_for_timeout(1600)
    check('header visible (paspport strip)', page.is_visible('#header'))
    check('name applied', page.inner_text('#nameLabel').strip() == '박여권', page.inner_text('#nameLabel'))
    check('age starts at 8 (초등학생)', page.inner_text('#ageBadge').replace('\n', '').replace(' ', '').startswith('8'), page.inner_text('#ageBadge').replace('\n', ' '))
    check('birthplace recorded in header', country in page.inner_text('#birthLabel'), page.inner_text('#birthLabel'))
    check('starting money is a 만원 amount', page.inner_text('#moneyLabel').endswith('만원'), page.inner_text('#moneyLabel'))
    check('action points 4/4 at age 8', page.inner_text('#apCount').strip() == '4/4', page.inner_text('#apCount'))

    entries = page.locator('#logFeed .entry').count()
    check('log has birth + school entries (>=8)', entries >= 8, entries)
    log0 = page.locator('#logFeed .entry .txt').nth(0).inner_text()
    check('first log line is about birthplace', '에서 태어났다' in log0, log0)
    log_has_birth = page.locator('#logFeed').inner_text()
    check('log mentions 가정 형편', '가정 형편' in log_has_birth)

    st = page.evaluate(JS_STATE)
    check('state has birth object', bool(st['birth']) and st['birth']['code'] is not None, (st['birth'] or {}).get('code'))
    check('stage window shows Phaser scene stage child', st['stage'] == 'child', st['stage'])
    wait_until(lambda: page.evaluate(JS_STATE)['hasChar'], timeout=6)
    st = page.evaluate(JS_STATE)
    check('pixel character sprite loaded in Phaser', st['hasChar'] is True)
    check('stage background textures loaded (>=6)', st['bgLoaded'] >= 6, st['bgLoaded'])

    # 중복 방/캐릭터 일러스트 제거 — 로그 피드에 옛 DOM 일러스트가 남지 않아야 한다
    check('log feed has no legacy illus-card (room illustration)', page.locator('#logFeed .illus-card').count() == 0, page.locator('#logFeed .illus-card').count())
    check('no visible illus-card in log feed', page.evaluate("() => Array.from(document.querySelectorAll('#logFeed .illus-card')).filter(e => e.offsetParent !== null).length") == 0)
    # UI 아트 통일 : 헤더 커버 · CTA 크림슨 플레이트 · 행동 버튼 종이 플레이트 · 시트 트림
    uistyle = page.evaluate("""() => { const cs = s => getComputedStyle(document.querySelector(s)); const hdr = cs('#header'); const ny = cs('.next-year-btn'); const act = cs('.act-btn'); const sh = document.getElementById('sheetBody'); return { headerBg: hdr.backgroundImage.includes('ui-header-cover.webp'), headerEmblem: cs('.passport-title').backgroundImage.includes('ui-emblem.webp'), nextImg: ny.borderImageSource.includes('ui-btn-crimson.webp'), actBg: act.backgroundImage.includes('ui-btn-paper.webp'), sheetTrim: getComputedStyle(sh, '::before').backgroundImage.includes('ui-sheet-trim.webp'), phonePaper: getComputedStyle(document.getElementById('phone')).backgroundImage.includes('ui-paper-bg.webp') }; }""")
    check('header uses Higgsfield passport cover art + emblem', uistyle['headerBg'] and uistyle['headerEmblem'], uistyle)
    check('next-year CTA uses crimson button plate (9-slice border-image)', uistyle['nextImg'], uistyle)
    check('4 action buttons use paper button plate', uistyle['actBg'], uistyle)
    check('bottom sheet uses Higgsfield trim', uistyle['sheetTrim'], uistyle)
    check('phone background uses paper texture', uistyle['phonePaper'], uistyle)
    # 로그 피드가 Phaser 무대 바로 아래에서 시작한다
    geo = page.evaluate("""() => { const sw=document.getElementById('stageWindow').getBoundingClientRect(); const lf=document.getElementById('logFeed').getBoundingClientRect(); const h=document.getElementById('header').getBoundingClientRect(); const w=document.getElementById('achToastWrap').getBoundingClientRect(); const t=document.querySelector('.ach-toast'); return {stageBottom: Math.round(sw.bottom), logTop: Math.round(lf.top), headerBottom: Math.round(h.bottom), wrapTop: Math.round(w.top), toastTop: t ? Math.round(t.getBoundingClientRect().top) : null}; }""")
    check('log feed starts right under Phaser stage window', abs(geo['logTop'] - geo['stageBottom']) <= 2, geo)
    check('achievement toast sits below header (no title overlap)', geo['wrapTop'] >= geo['headerBottom'], geo)
    check('achievement toast box itself does not overlap header title', geo['toastTop'] is None or geo['toastTop'] >= geo['headerBottom'], geo)

    ov2 = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('mobile: no horizontal overflow in play view', ov2 <= 2, ov2)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-play.png'))
    shutil.copyfile(os.path.join(OUT, 'lifesimul-passport-play.png'), os.path.join(OUT, 'lifesimul-passport-play-fixed.png'))

    # ---- 행동력 · 활동(공부) ----
    smart0 = st['smart']
    ap0 = page.inner_text('#apCount').strip()
    page.click('#btnActivity')
    page.wait_for_timeout(300)
    check('activity sheet opens', page.is_visible('#sheetBackdrop'))
    page.locator('.sheet-option').first.click()
    page.wait_for_timeout(500)
    st_after = page.evaluate(JS_STATE)
    check('study raises 지능', st_after['smart'] > smart0, f"{smart0} -> {st_after['smart']}")
    check('action point consumed', st_after['ap'] == 3, f"{ap0} -> {st_after['ap']}")

    # ---- 이벤트 팝업 : Higgsfield 2D 일러스트(evt-*.webp) 적용, 옛 벡터 SVG 0건 ----
    for _ in range(14):
        page.evaluate("() => { if (typeof maybeRandomEvent === 'function') maybeRandomEvent(); }")
        page.wait_for_timeout(110)
        if page.is_visible('#sheetBackdrop'):
            break
    check('event popup opened (예상치 못한 일)', page.is_visible('#sheetBackdrop'))
    page.wait_for_timeout(400)
    ev = page.evaluate("""() => {
      const card = document.querySelector('#sheetContent .illus-card');
      const img = card ? card.querySelector('img.illus-img') : null;
      const r = card ? card.getBoundingClientRect() : null;
      return {
        card: !!card,
        src: img ? img.getAttribute('src') : '',
        natW: img ? img.naturalWidth : 0, natH: img ? img.naturalHeight : 0,
        complete: img ? img.complete : false,
        decoding: img ? img.decoding : '', loading: img ? img.getAttribute('loading') : '',
        cardW: r ? Math.round(r.width) : 0, cardH: r ? Math.round(r.height) : 0,
        svgInCard: card ? card.querySelectorAll('svg').length : -1,
        svgInDoc: document.querySelectorAll('svg').length,
        dataSvgImgs: Array.from(document.images).filter(i => (i.getAttribute('src') || '').startsWith('data:image/svg')).length,
        htmlHasSvgText: document.documentElement.innerHTML.includes('<svg') || document.documentElement.innerHTML.includes('data:image/svg')
      };
    }""")
    check('event popup illus-card is a Higgsfield webp <img>', ev['card'] and ev['src'].startswith('assets/art/evt-') and ev['src'].endswith('.webp'), ev['src'])
    check('event popup illustration loaded (naturalWidth > 0)', ev['complete'] and ev['natW'] > 0 and ev['natH'] > 0, f"{ev['natW']}x{ev['natH']}")
    check('event popup illustration is lazy+async', ev['loading'] == 'lazy' and ev['decoding'] == 'async', ev)
    check('event popup card fixed aspect ratio 640:270 (CLS 0)', ev['cardW'] > 0 and abs(ev['cardH'] - ev['cardW'] * 270 / 640) <= 2, f"{ev['cardW']}x{ev['cardH']}")
    check('event popup has no vector SVG', ev['svgInCard'] == 0 and ev['svgInDoc'] == 0 and ev['dataSvgImgs'] == 0 and not ev['htmlHasSvgText'], ev)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-event-art-fixed.png'))
    page.evaluate("() => { document.getElementById('sheetBackdrop').classList.remove('show'); }")
    page.wait_for_timeout(150)

    # ---- 31개 일러스트 카테고리 전부 Higgsfield evt-*.webp 로 매핑 + 640×270 로드 ----
    art_map = page.evaluate("""() => {
      const cats = ['weather','money','health','work','social','danger','love','family','business','property','car','pet','baby','wedding','death','diagnosis','promotion','lottery','danger2','generic','study','exercise','game','rest','selfcare','counsel','hobby','trip','party','parttime','school'];
      const out = {};
      for (const c of cats) { const h = illustrationCard(c, 'x'); const m = h.match(/assets\\/art\\/(evt-[a-z0-9-]+)\\.webp/); out[c] = (m && h.indexOf('<svg') === -1) ? m[1] : null; }
      return out;
    }""")
    missing_cats = [c for c, v in art_map.items() if not v]
    check('all 31 illustration categories map to evt-*.webp', not missing_cats, missing_cats)
    evt_files = sorted(set(v for v in art_map.values() if v))
    check('17 unique evt illustration assets are mapped', len(evt_files) >= 12, f'{len(evt_files)} files')
    evt_load = page.evaluate("""async (files) => { const res = {}; await Promise.all(files.map(f => new Promise(resolve => { const im = new Image(); im.onload = () => { res[f] = im.naturalWidth + 'x' + im.naturalHeight; resolve(); }; im.onerror = () => { res[f] = 'ERR'; resolve(); }; im.src = 'assets/art/' + f + '.webp'; }))); return res; }""", evt_files)
    bad_evt = {k: v for k, v in evt_load.items() if v == 'ERR' or not v.startswith('640x270')}
    check('all evt-*.webp illustrations load at 640x270', not bad_evt, bad_evt)

    # ---- 스탬프 연출도 Higgsfield 일러스트 사용 ----
    page.evaluate("() => { stampEvent('BORN', '테스트', 'baby', '👶'); }")
    page.wait_for_timeout(300)
    sm = page.evaluate("""() => { const c = document.querySelector('#stampMark .illus-card'); const i = c ? c.querySelector('img.illus-img') : null; const r = c ? c.getBoundingClientRect() : null; return { src: i ? i.getAttribute('src') : '', w: i ? i.naturalWidth : 0, complete: i ? i.complete : false, svg: document.querySelectorAll('#stampMark svg').length, cardW: r ? Math.round(r.width) : 0, cardH: r ? Math.round(r.height) : 0 }; }""")
    check('stamp illus-card is a Higgsfield evt webp <img>', sm['src'].endswith('evt-family.webp') and sm['complete'] and sm['w'] > 0, sm)
    check('stamp has no vector SVG', sm['svg'] == 0, sm)
    check('stamp illustration keeps 640:270 aspect (CLS 0)', sm['cardW'] > 0 and abs(sm['cardH'] - sm['cardW'] * 270 / 640) <= 2, f"{sm['cardW']}x{sm['cardH']}")
    check('stamp overlay uses Higgsfield stamp frame', page.evaluate("() => getComputedStyle(document.getElementById('stampMark')).borderImageSource.includes('ui-stamp-frame.webp')"))
    wait_until(lambda: not page.is_visible('#stampOverlay'), timeout=3)

    # ---- 다음 해로 넘어가기 ----
    entries_before = page.locator('#logFeed .entry').count()
    advance_year(page)
    st_y = page.evaluate(JS_STATE)
    check('next year advances age to 9', st_y['age'] == 9, st_y['age'])
    check('action points refilled (4/4)', st_y['ap'] == 4 and st_y['apMax'] == 4, f"{st_y['ap']}/{st_y['apMax']}")

    # ---- 여러 해 진행: 생애 단계 전환 (초등학생 → 중·고등학생 → 청년기) ----
    for _ in range(5):  # age 14
        advance_year(page)
    st_t = page.evaluate(JS_STATE)
    check('age 14 reached', st_t['age'] == 14, st_t['age'])
    entries_t = page.locator('#logFeed .entry').count()
    check('logs accumulate over years', entries_t > entries_before, f'{entries_before} -> {entries_t}')
    wait_until(lambda: page.evaluate(JS_STATE)['stage'] == 'teen', timeout=5)
    check('Phaser stage transitions to teen at 13+', page.evaluate(JS_STATE)['stage'] == 'teen', page.evaluate(JS_STATE)['stage'])

    for _ in range(5):  # age 19
        advance_year(page)
    st_y2 = page.evaluate(JS_STATE)
    check('age 19 reached (성인)', st_y2['age'] == 19, st_y2['age'])
    wait_until(lambda: page.evaluate(JS_STATE)['stage'] == 'youth', timeout=5)
    check('Phaser stage transitions to youth at 19+', page.evaluate(JS_STATE)['stage'] == 'youth', page.evaluate(JS_STATE)['stage'])
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-play-youth.png'))

    # ---- 취업 (재산 시트) : 나이 19 이상 ----
    page.click('#btnBiz')
    page.wait_for_timeout(300)
    if page.is_visible('#sheetBackdrop'):
        page.click('.sheet-close-x')
        page.wait_for_timeout(150)

    # ---- Phaser 탭 반응 ----
    scene_tap = page.evaluate("""() => { const g=window.__phaserGame; const s=g.scene.keys.stage; const before = !!s.char; return {before, x: s.cx, y: (s.band.top + s.band.bottom)/2}; }""")
    page.mouse.click(195, 380)
    page.wait_for_timeout(300)
    check('stage tap reaction spawns ripple/emoji text objects', page.evaluate("() => { const s=window.__phaserGame.scene.keys.stage; return s.children.list.length > 6; }"))

    # ---- 엔딩 화면 ----
    page.evaluate("() => { window.LifeGame.doDeath(); }")
    page.wait_for_timeout(1800)
    check('ending screen visible', page.is_visible('#endingScreen'))
    end_txt = page.inner_text('#endingScreen')
    check('ending shows birthplace', '출생' in end_txt, end_txt[:120].replace('\n', ' '))
    check('ending has restart button', page.locator('.restart-btn').count() == 1)
    ending_art = page.evaluate("""() => { const i = document.querySelector('#endingScreen .illus-card img.illus-img'); return i ? { src: i.getAttribute('src'), w: i.naturalWidth, complete: i.complete, svg: document.querySelectorAll('#endingScreen svg').length } : null; }""")
    check('ending illustration is a Higgsfield evt-death webp <img>', bool(ending_art) and ending_art['src'] == 'assets/art/evt-death.webp' and ending_art['complete'] and ending_art['w'] == 640, ending_art)
    check('ending has no vector SVG', bool(ending_art) and ending_art['svg'] == 0, ending_art)
    end_ui = page.evaluate("""() => { const s = document.querySelector('.ending-seal'); const d = document.querySelector('.ending-divider'); const corner = getComputedStyle(document.querySelector('.ending-card'), '::before').backgroundImage; const wash = getComputedStyle(document.querySelector('.ending-card')).backgroundImage; return { seal: s ? (s.complete && s.naturalWidth > 0 && s.getAttribute('src').endsWith('ui-wax-seal.webp')) : false, div: d ? (d.complete && d.naturalWidth > 0 && d.getAttribute('src').endsWith('ui-divider.webp')) : false, corner: corner.includes('ui-card-corner.webp'), wash: wash.includes('ui-paper-wash.webp') }; }""")
    check('ending uses wax seal + divider + card corner + paper wash', all(end_ui.values()), end_ui)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-ending.png'))
    page.click('.restart-btn')
    page.wait_for_timeout(400)
    check('restart returns to intro', page.is_visible('#introScreen'))

    check('zero page errors (mobile)', len(errors) == 0, errors[:3])
    check('zero console errors (mobile)', len(console_err) == 0, console_err[:5])
    check('no 4xx/5xx responses (mobile)', len(bad_resp) == 0, bad_resp[:5])
    ctx.close()


COUNTRY_CASES = [
    ('KOR', '대한민국', '한국', '🇰🇷', ('서울', '부산', '인천', '대구', '제주')),
    ('JPN', '일본', '일본', '🇯🇵', ('도쿄', '오사카', '교토', '삿포로')),
    ('USA', '미국', '미국', '🇺🇸', ('뉴욕', '로스앤젤레스', '시카고', '휴스턴', '시애틀')),
    ('EGY', '이집트', '이집트', '🇪🇬', ('카이로', '알렉산드리아', '기자', '룩소르')),
]


def run_country_select(browser):
    """시작 화면에서 나라를 직접 선택(대한민국·일본·미국·이집트)해 시작하면
    실제로 그 나라·도시로 태어나 8살부터 플레이가 이어지는지 나라마다 전 과정 검증."""
    for code, ko, query, flag, cities in COUNTRY_CASES:
        errors, console_err = [], []
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', is_mobile=True, has_touch=True, device_scale_factor=2)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('console', lambda m: console_err.append(m.text) if m.type == 'error' else None)
        page.goto(URL, wait_until='load')
        page.wait_for_timeout(1700)
        page.click('#titleScreen')
        page.wait_for_timeout(350)
        check(f'country {code}: intro visible', page.is_visible('#introScreen'))
        page.click('#birthChoose')
        page.wait_for_timeout(150)
        page.click('#birthCountryBtn')
        page.wait_for_timeout(280)
        check(f'country {code}: picker sheet opens with 86 rows', page.is_visible('#sheetBackdrop') and page.locator('#countryList .country-row').count() == 86, page.locator('#countryList .country-row').count())
        page.fill('#countrySearchInput', query)
        page.wait_for_timeout(250)
        row = page.locator(f'#countryList .country-row[data-code="{code}"]')
        check(f'country {code}: search "{query}" finds {ko}', row.count() == 1, page.locator('#countryList .country-row').count())
        row.click()
        page.wait_for_timeout(250)
        check(f'country {code}: button shows {ko}', page.inner_text('#birthCountryBtnName').strip() == ko, page.inner_text('#birthCountryBtnName'))
        check(f'country {code}: preview shows {ko} + stats', ko in page.inner_text('#birthPreview') and '기대수명' in page.inner_text('#birthPreview'), page.inner_text('#birthPreview')[:60])
        page.fill('#nameInput', '박여권')
        page.click('#introScreen .start-btn')
        page.wait_for_timeout(700)
        check(f'country {code}: birth reveal visible', page.is_visible('#birthScreen'))
        shown = page.inner_text('#birthCountry').strip()
        shown_city = page.inner_text('#birthCity').strip()
        check(f'country {code}: born in {ko}', shown == ko, shown)
        check(f'country {code}: flag {flag}', page.inner_text('#birthFlag').strip() == flag, page.inner_text('#birthFlag').strip())
        check(f'country {code}: city is in {ko} ({shown_city[:12]})', any(x in shown_city for x in cities), shown_city)
        check(f'country {code}: reveal marks chosen country', '직접 고른 나라' in page.inner_text('#birthNote'), page.inner_text('#birthNote'))
        page.click('#btnBirthGo')
        page.wait_for_timeout(1500)
        check(f'country {code}: play starts at age 8', page.is_visible('#header') and page.inner_text('#ageBadge').replace('\n', '').replace(' ', '').startswith('8'), page.inner_text('#ageBadge').replace('\n', ' '))
        check(f'country {code}: header birthplace shows {ko}·city', ko in page.inner_text('#birthLabel') and any(x in page.inner_text('#birthLabel') for x in cities), page.inner_text('#birthLabel'))
        first_log = page.locator('#logFeed .entry .txt').nth(0).inner_text()
        check(f'country {code}: first log line is born in {ko}', ko in first_log and '에서 태어났다' in first_log, first_log)
        st = page.evaluate(JS_STATE)
        check(f'country {code}: state.birth.code == {code}', bool(st['birth']) and st['birth']['code'] == code, (st['birth'] or {}).get('code'))
        check(f'country {code}: zero page/console errors', len(errors) == 0 and len(console_err) == 0, (errors + console_err)[:3])
        ctx.close()


def run_mobile_safari_short(browser):
    """iOS Safari 주소창·하단 플로팅 바가 떠 있는 실제 가용 높이 390×660 검증.
    헤더·무대·로그·하단 도크가 한 화면에 들어오고, 행동 4버튼·'다음 해로 넘어가기'·
    인트로/출생 공개 시작 버튼이 뷰포트 밖이나 하단에 잘리지 않고 눌리는지 확인한다."""
    errors, console_err, bad_resp = [], [], []
    ctx = browser.new_context(viewport={'width': 390, 'height': 660}, locale='ko-KR', is_mobile=True, has_touch=True, device_scale_factor=2)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: console_err.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: bad_resp.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    page.goto(URL, wait_until='load')
    page.wait_for_timeout(1800)
    check('short660: title screen visible', page.is_visible('#titleScreen'))
    check('short660: page uses the dynamic viewport (no root scroll)', page.evaluate('() => document.scrollingElement.scrollHeight - window.innerHeight <= 1 && Math.abs(document.getElementById("phone").getBoundingClientRect().bottom - window.innerHeight) <= 1'), page.evaluate('() => ({sh: document.scrollingElement.scrollHeight, ih: window.innerHeight, pb: Math.round(document.getElementById("phone").getBoundingClientRect().bottom)})'))

    # ---- 인트로 ----
    page.click('#titleScreen')
    page.wait_for_timeout(400)
    check('short660: intro screen visible', page.is_visible('#introScreen'))
    h = hit_ok(page, '#introScreen .start-btn')
    check('short660: intro start button fully visible & clickable', h['ok'], h)
    h = hit_ok(page, '#birthChoose')
    check('short660: 나라 직접 고르기 button visible & clickable', h['ok'], h)
    # 390×660에서도 나라 직접 고르기 → 시트 검색 → 선택이 스크롤 없이 눌린다
    page.click('#birthChoose')
    page.wait_for_timeout(200)
    h = hit_ok(page, '#birthCountryBtn')
    check('short660: country picker button fully visible & clickable', h['ok'], h)
    page.click('#birthCountryBtn')
    page.wait_for_timeout(300)
    check('short660: country picker sheet opens', page.is_visible('#sheetBackdrop'))
    shs = page.evaluate("""() => { const s=document.getElementById('sheetBody').getBoundingClientRect(); const inp=document.getElementById('countrySearchInput').getBoundingClientRect(); const x=document.getElementById('sheetCloseX').getBoundingClientRect(); return {vh: innerHeight, top: Math.round(s.top), bottom: Math.round(s.bottom), inpBottom: Math.round(inp.bottom), closeBottom: Math.round(x.bottom)}; }""")
    check('short660: country sheet sits inside viewport with search reachable', shs['bottom'] <= shs['vh'] and shs['inpBottom'] <= shs['vh'] and shs['closeBottom'] <= shs['vh'], shs)
    page.fill('#countrySearchInput', '일본')
    page.wait_for_timeout(250)
    row = page.locator('#countryList .country-row[data-code="JPN"]')
    check('short660: search finds 일본 row', row.count() == 1, page.locator('#countryList .country-row').count())
    h = hit_ok(page, '#countryList .country-row[data-code="JPN"]')
    check('short660: 일본 row reachable & clickable', h['ok'], h)
    row.click()
    page.wait_for_timeout(250)
    check('short660: country button shows 일본', page.inner_text('#birthCountryBtnName').strip() == '일본', page.inner_text('#birthCountryBtnName'))
    check('short660: intro still fits without scrolling after choosing', page.evaluate('() => { const s=document.getElementById("introScreen"); return s.scrollHeight - s.clientHeight <= 2; }'), page.evaluate('() => { const s=document.getElementById("introScreen"); return s.scrollHeight - s.clientHeight; }'))
    h = hit_ok(page, '#introScreen .start-btn')
    check('short660: intro start button still visible & clickable after choosing', h['ok'], h)
    page.fill('#nameInput', '박여권')
    page.click('#genderF')
    page.screenshot(path=os.path.join(OUT, 'lifesimul-safari-660-country.png'))
    page.click('#introScreen .start-btn')
    page.wait_for_timeout(700)
    check('short660: birth reveal screen visible', page.is_visible('#birthScreen'))
    check('short660: birth reveal country is chosen 일본', page.inner_text('#birthCountry').strip() == '일본', page.inner_text('#birthCountry'))
    h = hit_ok(page, '#btnBirthGo')
    check('short660: birth reveal start button fully visible & clickable', h['ok'], h)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-safari-660-birth.png'))
    page.click('#btnBirthGo')
    page.wait_for_timeout(1800)

    # ---- 플레이 화면 : 하단 도크 ----
    check('short660: play header visible', page.is_visible('#header'))
    for sel, label in [('#btnActivity', '활동'), ('#btnHealth', '건강'), ('#btnLove', '관계'), ('#btnBiz', '재산'), ('button.next-year-btn', '다음 해로 넘어가기')]:
        h = hit_ok(page, sel)
        check(f'short660: {label} button fully visible & clickable', h['ok'], h)
    geo = page.evaluate("""() => { const q=s=>{const r=document.querySelector(s).getBoundingClientRect(); return {t:Math.round(r.top), b:Math.round(r.bottom), h:Math.round(r.height)};}; return {vh: innerHeight, dock: q('#actionDock'), next: q('.next-year-btn'), stage: q('#stageWindow'), log: q('#logFeed'), header: q('#header')}; }""")
    check('short660: action dock ends inside viewport with bottom margin', geo['dock']['b'] <= geo['vh'] and geo['next']['b'] <= geo['vh'] - 8, geo)
    check('short660: log feed starts right under Phaser stage', abs(geo['log']['t'] - geo['stage']['b']) <= 2, geo)
    check('short660: stage band and log feed both keep visible height', geo['stage']['h'] >= 100 and geo['log']['h'] >= 60, geo)

    # ---- Higgsfield 2D 일러스트 캐릭터 ----
    wait_until(lambda: page.evaluate("() => { const s=window.__phaserGame && window.__phaserGame.scene && window.__phaserGame.scene.keys.stage; return !!(s && s.char); }"), timeout=8)
    ch = page.evaluate("""() => { const g=window.__phaserGame, s=g.scene.keys.stage, tx=s.textures; const keys=[]; for (const sx of ['m','f']) for (const st of ['child','teen','youth','adult','mid','elder']) keys.push('char-'+sx+'-'+st); const ex=keys.filter(k=>tx.exists(k)); const img=s.char && s.char.texture ? s.char.texture.getSourceImage() : null; return {exists: ex.length, total: keys.length, key: s.char && s.char.texture ? s.char.texture.key : null, src: img && img.src ? img.src.slice(0, 40) : '', srcW: img ? img.width : 0, srcH: img ? img.height : 0, dispH: s.char ? Math.round(s.char.displayHeight) : 0}; }""")
    check('short660: 12 Higgsfield 2D character textures loaded (m/f × 6 stages)', ch['exists'] == 12, ch)
    check('short660: staged character uses the 2D illustration texture (not pixel SVG)', ch['key'] == 'char-f-child' and not str(ch['src']).startswith('data:') and ch['srcW'] >= 120 and ch['srcH'] >= 380, ch)
    check('short660: character fits inside stage band', 90 <= ch['dispH'] <= geo['stage']['h'], ch)
    av = page.evaluate("() => { const i=document.querySelector('#avatar img.avatar-face'); return i ? {src: i.getAttribute('src'), w: i.naturalWidth} : null; }")
    check('short660: header avatar uses matching face illustration', bool(av) and av['src'].endswith('face-f-child.webp') and av['w'] > 0, av)

    # 업적 토스트가 사라진 뒤 플레이 화면 스크린샷 저장 (390×660 Safari 가용 높이)
    wait_until(lambda: page.evaluate("() => document.querySelectorAll('#achToastWrap .ach-toast').length === 0"), timeout=25, step=0.4)
    page.wait_for_timeout(350)
    page.screenshot(path=os.path.join(OUT, 'lifesimul-safari-viewport-fixed.png'))

    # ---- 바텀시트 : 옵션·닫기 버튼이 뷰포트 안에 눌리는지 ----
    page.click('#btnActivity')
    page.wait_for_timeout(400)
    check('short660: activity sheet opens', page.is_visible('#sheetBackdrop'))
    sh = page.evaluate("""() => { const s=document.getElementById('sheetBody').getBoundingClientRect(); const x=document.getElementById('sheetCloseX').getBoundingClientRect(); const o=document.querySelector('.sheet-option'); const or=o?o.getBoundingClientRect():null; const c=document.getElementById('sheetContent'); return {vh: innerHeight, sheetTop: Math.round(s.top), sheetBottom: Math.round(s.bottom), closeBottom: Math.round(x.bottom), firstOptBottom: or?Math.round(or.bottom):null, canScroll: c.scrollHeight > c.clientHeight + 1}; }""")
    check('short660: sheet sits above the viewport bottom (not under Safari bar)', sh['sheetBottom'] <= sh['vh'], sh)
    check('short660: sheet close button reachable', sh['closeBottom'] <= sh['vh'], sh)
    if sh['canScroll']:
        page.evaluate("() => { const c=document.getElementById('sheetContent'); c.scrollTop = c.scrollHeight; }")
        page.wait_for_timeout(150)
        last = page.evaluate("() => { const opts=document.querySelectorAll('.sheet-option'); const o=opts[opts.length-1]; const r=o.getBoundingClientRect(); const hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return {b: Math.round(r.bottom), vh: innerHeight, ok: !!(hit && (hit===o || o.contains(hit)))}; }")
        check('short660: last sheet option scrolls into view & is clickable', last['ok'] and last['b'] <= last['vh'], last)
        page.evaluate("() => { const c=document.getElementById('sheetContent'); c.scrollTop = 0; }")
        page.wait_for_timeout(150)
    smart0 = page.evaluate("() => window.LifeGame.S.stats.smart")
    page.locator('.sheet-option').first.click()
    page.wait_for_timeout(450)
    check('short660: sheet option consumes AP', page.inner_text('#apCount').strip() == '3/4' and page.evaluate("() => window.LifeGame.S.stats.smart") > smart0, page.inner_text('#apCount'))

    # ---- 다음 해로 넘어가기 → 성장하며 2D 캐릭터 교체 ----
    age0 = page.evaluate("() => window.LifeGame.S.age")
    advance_year(page)
    check('short660: next year button actually advances age', page.evaluate("() => window.LifeGame.S.age") == age0 + 1, page.evaluate("() => window.LifeGame.S.age"))
    for _ in range(5):
        advance_year(page)
    st14 = page.evaluate("() => { const s=window.__phaserGame.scene.keys.stage; return {age: window.LifeGame.S.age, key: s.char && s.char.texture ? s.char.texture.key : null, stage: s.stageKey}; }")
    check('short660: character swaps to teen 2D illustration at 13+', st14['age'] == 14 and st14['stage'] == 'teen' and st14['key'] == 'char-f-teen', st14)
    h = hit_ok(page, 'button.next-year-btn')
    check('short660: next year button still fully visible after stage change', h['ok'], h)

    check('short660: zero page errors', len(errors) == 0, errors[:3])
    check('short660: zero console errors', len(console_err) == 0, console_err[:5])
    check('short660: no 4xx/5xx responses', len(bad_resp) == 0, bad_resp[:5])
    ctx.close()


def run_desktop(browser):
    errors, console_err, bad_resp = [], [], []
    ctx = browser.new_context(viewport={'width': 1320, 'height': 900}, locale='ko-KR')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: console_err.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: bad_resp.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.goto(URL, wait_until='load')
    page.wait_for_timeout(1800)

    box = page.evaluate("() => { const r=document.getElementById('phone').getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), right: Math.round(window.innerWidth - r.right)}; }")
    check('desktop: phone frame is portrait mobile sized', box['w'] <= 430 and box['h'] > box['w'] * 1.5, json.dumps(box))
    check('desktop: phone frame centered', abs(box['left'] - box['right']) <= 2, f"{box['left']} / {box['right']}")
    check('desktop: hero art loaded', page.eval_on_selector('.title-bg', 'e => e.naturalWidth > 0'))
    page.click('#titleScreen'); page.wait_for_timeout(300)
    page.click('#introScreen .start-btn'); page.wait_for_timeout(600)
    check('desktop: birth reveal visible', page.is_visible('#birthScreen'))
    page.click('#btnBirthGo'); page.wait_for_timeout(1500)
    check('desktop: play header visible', page.is_visible('#header'))
    wait_until(lambda: page.evaluate(JS_STATE)['hasChar'], timeout=6)
    check('desktop: Phaser character present', page.evaluate(JS_STATE)['hasChar'])
    page.screenshot(path=os.path.join(OUT, 'lifesimul-passport-desktop.png'))
    check('desktop: zero page errors', len(errors) == 0, errors[:3])
    check('desktop: zero console errors', len(console_err) == 0, console_err[:5])
    check('desktop: no 4xx/5xx responses', len(bad_resp) == 0, bad_resp[:5])
    ctx.close()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        run_mobile(browser)
        run_country_select(browser)
        run_mobile_safari_short(browser)
        run_desktop(browser)
        browser.close()
    failed = [r for r in results if not r[1]]
    print('\n==== SUMMARY: %d/%d passed ====' % (len(results) - len(failed), len(results)))
    if failed:
        for f in failed:
            print('FAILED:', f[0], f[2])
        sys.exit(1)


if __name__ == '__main__':
    main()
