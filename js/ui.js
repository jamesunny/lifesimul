// ============================================================================
// 별빛 연대기 · Starlight Chronicle — UI / app controller
// ============================================================================
import {
  COUNTRIES, BY_CODE, TALENTS, CAUSES, SAMPLE_LIVES, MAP_COLS, MAP_ROWS, MAP_TOP, MAP_BOT, WORLD_MASK,
} from './data.js';
import { t, pick, getLang, setLang } from './i18n.js';
import {
  createLife, stepYear, applyOption, autoPick, setMilestoneNote, advancePeer,
  secondsPerYear, lifeExpectancyOf, originStats, thisStats, updateIncome,
  WORLD_BIRTHS_PER_SEC, WORLD_DEATHS_PER_SEC, KRW_PER_PPP, eraBirthYear,
} from './sim.js';
import { StarAudio } from './audio.js';

// ---- small helpers -----------------------------------------------------------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const X = {
  ko: {
    you: '나', peer: '또래', student: '학생', child: '어린 시절', worker: '일하는 중', retired: '은퇴', elder: '노년',
    single: '혼자', married: '결혼', partnered: '함께 사는 중', kids: '아이 {n}명', migrated: '이주', dead: '별이 되었습니다',
    statusOf: '{age}세 · {status}', passedAt: '✦ {age}세에 별이 되었습니다',
    bornLine: '{country} {city}에서 태어난 한 가닥의 별빛',
    yearsSpan: '{a} — {b}', livedLine: '{age}년의 별빛', yearShort: '년',
    causeLine: '{age}세 · {cause}',
    year: '{y}년', ageN: '{n}세', autoTag: '자동',
    statPoint: '세부 설명', close: '닫기', cancel: '취소',
    peerDetail: '또래의 삶', talent: '타고난 별', family: '가정', finalStats: '마지막 상태',
    events: '걸어온 자취', reviewKicker: '다시 보는 한 생', replay: '다시 보기',
    confirmTitle: '확인', importTitle: '기록 가져오기',
    leaveLifeTitle: '삶이 진행 중입니다', leaveLifeBody: '다른 화면으로 가면 삶이 잠시 멈춥니다. 돌아오면 이어서 살 수 있습니다.',
    leaveStay: '계속 살기', leaveGo: '나가기',
    resumeLife: '▶ 삶으로 돌아가기', backToPast: '전생 기록으로',
    statUnit: '', notesNone: '남긴 한 줄이 없습니다.',
    incomeNone: '아직 없음', moneyLine: '{ppp} · {krw}',
    autoPicked: '자동 결정: {label}', choosePrompt: '당신의 선택', migrationChance: '성공 가능성 약 {p}%',
    enshrinedAlready: '이미 추모관에 모셔져 있습니다',
    candleAdd: '🕯 촛불 켜기', candleCount: '촛불 {n}개', tributesTitle: '남긴 한마디',
    confirmClear: '기록을 모두 지울까요? 되돌릴 수 없습니다.', confirmDelete: '이 삶을 기록에서 지울까요?',
    saved: '저장했습니다.', exportEmpty: '내보낼 기록이 없습니다.',
    statShort: { health: '건강', happy: '행복', know: '지식', rel: '관계' },
    paceMin: '약 {n}분', mile: '잠시 멈춤', youThread: '나',
  },
  en: {
    you: 'You', peer: 'Peer', student: 'Student', child: 'Childhood', worker: 'Working', retired: 'Retired', elder: 'Elder years',
    single: 'Alone', married: 'Married', partnered: 'Together', kids: '{n} child(ren)', migrated: 'Migrated', dead: 'became a star',
    statusOf: 'Age {age} · {status}', passedAt: '✦ Became a star at {age}',
    bornLine: 'A thread of starlight born in {city}, {country}',
    yearsSpan: '{a} — {b}', livedLine: '{age} years of starlight', yearShort: '',
    causeLine: 'Age {age} · {cause}',
    year: '{y}', ageN: 'age {n}', autoTag: 'auto',
    statPoint: 'Details', close: 'Close', cancel: 'Cancel',
    peerDetail: 'A peer\'s life', talent: 'Innate star', family: 'Family', finalStats: 'Final state',
    events: 'The road walked', reviewKicker: 'A life revisited', replay: 'Replay',
    confirmTitle: 'Confirm', importTitle: 'Import records',
    leaveLifeTitle: 'A life is in progress', leaveLifeBody: 'Leaving this screen pauses the life. You can return and walk on.',
    leaveStay: 'Keep living', leaveGo: 'Leave',
    resumeLife: '▶ Return to life', backToPast: 'Back to Past Lives',
    statUnit: '', notesNone: 'No lines left behind.',
    incomeNone: 'None yet', moneyLine: '{ppp} · {krw}',
    autoPicked: 'Auto decision: {label}', choosePrompt: 'Your choice', migrationChance: 'Chance of success ≈ {p}%',
    enshrinedAlready: 'Already in the Memorial',
    candleAdd: '🕯 Light a candle', candleCount: '{n} candles', tributesTitle: 'Words left behind',
    confirmClear: 'Clear every saved life? This cannot be undone.', confirmDelete: 'Delete this life from the record?',
    saved: 'Saved.', exportEmpty: 'Nothing to export.',
    statShort: { health: 'Health', happy: 'Happiness', know: 'Knowledge', rel: 'Relations' },
    paceMin: '~{n} min', mile: 'A pause', youThread: 'You',
  },
};
function x(key, vars) {
  const l = getLang();
  let s = (X[l] && X[l][key] !== undefined) ? X[l][key] : (X.ko[key] !== undefined ? X.ko[key] : key);
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', vars[k]);
  return s;
}

const ISO = { IND: 'IN', CHN: 'CN', USA: 'US', IDN: 'ID', PAK: 'PK', NGA: 'NG', BRA: 'BR', BGD: 'BD', RUS: 'RU', MEX: 'MX', ETH: 'ET', JPN: 'JP', PHL: 'PH', EGY: 'EG', COD: 'CD', VNM: 'VN', IRN: 'IR', TUR: 'TR', DEU: 'DE', THA: 'TH', GBR: 'GB', TZA: 'TZ', FRA: 'FR', ITA: 'IT', ZAF: 'ZA', MMR: 'MM', KEN: 'KE', KOR: 'KR', COL: 'CO', ESP: 'ES', UGA: 'UG', ARG: 'AR', SDN: 'SD', DZA: 'DZ', IRQ: 'IQ', AFG: 'AF', CAN: 'CA', POL: 'PL', MAR: 'MA', SAU: 'SA', UZB: 'UZ', PER: 'PE', MYS: 'MY', AGO: 'AO', MOZ: 'MZ', GHA: 'GH', YEM: 'YE', NPL: 'NP', VEN: 'VE', MDG: 'MG', CMR: 'CM', CIV: 'CI', NER: 'NE', AUS: 'AU', PRK: 'KP', TWN: 'TW', MLI: 'ML', BFA: 'BF', SYR: 'SY', MWI: 'MW', CHL: 'CL', KAZ: 'KZ', ZMB: 'ZM', ECU: 'EC', ROU: 'RO', SOM: 'SO', GTM: 'GT', SEN: 'SN', NLD: 'NL', TCD: 'TD', KHM: 'KH', ZWE: 'ZW', RWA: 'RW', HTI: 'HT', BEL: 'BE', BOL: 'BO', TUN: 'TN', CUB: 'CU', SWE: 'SE', CZE: 'CZ', GRC: 'GR', PRT: 'PT', PNG: 'PG', DOM: 'DO', CHE: 'CH', NZL: 'NZ' };
function flagOf(code) {
  if (!ISO[code]) return '✦';
  return ISO[code].replace(/./g, (c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65));
}
function cname(c, lang = getLang()) { return lang === 'ko' ? c.ko : c.en; }
function kname(city, lang = getLang()) { return lang === 'ko' ? city.ko : city.en; }
function talentById(id) { return TALENTS.find((x2) => x2.id === id) || TALENTS[0]; }

function fmtInt(n) { return Math.round(n).toLocaleString('en-US'); }
function fmtPpp(n) {
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  return '$' + fmtInt(n);
}
function fmtKrw(n, lang = getLang()) {
  const w = n * KRW_PER_PPP;
  if (lang === 'ko') {
    if (w >= 1e8) return '₩' + (w / 1e8).toFixed(1) + '억';
    if (w >= 1e4) return '₩' + fmtInt(w / 1e4) + '만';
    return '₩' + fmtInt(w);
  }
  if (w >= 1e9) return '₩' + (w / 1e9).toFixed(1) + 'B';
  if (w >= 1e6) return '₩' + (w / 1e6).toFixed(1) + 'M';
  if (w >= 1e3) return '₩' + (w / 1e3).toFixed(0) + 'K';
  return '₩' + fmtInt(w);
}
function moneyLine(ppp) { return x('moneyLine', { ppp: fmtPpp(ppp), krw: fmtKrw(ppp) }); }

// ---- persistent state ----------------------------------------------------------
const KEYS = { past: 'lifesimul.v1.past', mem: 'lifesimul.v1.memorial', set: 'lifesimul.v1.settings' };
function loadJSON(key, fb) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; } }
function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }

const DEFAULT_SETTINGS = { era: 'present', sampling: 'birth', pace: 60, originCode: 'KOR', safeMode: true, music: false };
const G = {
  screen: 'home',
  settings: Object.assign({}, DEFAULT_SETTINGS, loadJSON(KEYS.set, {})),
  audio: new StarAudio(),
  life: null,
  play: { raf: 0, last: 0, acc: 0, speed: 1, paused: false, auto: false, pendingOffer: null, pendingMilestone: null, autoTimer: 0, finished: false },
  record: null,
  review: false,
  chartMode: 'births',
  openedAt: Date.now(),
  countersTimer: 0,
  homeAnim: 0,
  birthAnim: 0,
  mapAnim: 0,
  overlayClosable: false,
  overlayOnClose: null,
};
function saveSettings() { saveJSON(KEYS.set, G.settings); }

// ---- toast & overlay -------------------------------------------------------------
let toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function openOverlay(html, { closable = false, onClose = null } = {}) {
  const ov = $('#overlay');
  $('#overlay-panel').innerHTML = html;
  ov.hidden = false;
  requestAnimationFrame(() => ov.classList.add('open'));
  G.overlayClosable = closable;
  G.overlayOnClose = onClose;
}
function closeOverlay() {
  const ov = $('#overlay');
  ov.classList.remove('open');
  ov.hidden = true;
  const cb = G.overlayOnClose; G.overlayOnClose = null; G.overlayClosable = false;
  if (cb) cb();
  else $('#overlay-panel').innerHTML = '';
}

// ---- language binding -----------------------------------------------------------------
function applyStatic() {
  document.documentElement.lang = getLang();
  document.title = t('docTitle');
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $('#hdr-brand').textContent = t('brand');
  $('#hdr-brandsub').textContent = t('brandSub');
  $('#hero-a').textContent = getLang() === 'ko' ? '별빛' : 'Starlight';
  $('#hero-b').textContent = getLang() === 'ko' ? '연대기' : 'Chronicle';
  $('#btn-lang').textContent = getLang() === 'ko' ? 'EN' : '한';
  const ml = $('#btn-music');
  if (ml) ml.classList.toggle('on', G.audio.playing);
  applySetupLabels();
  const rl = $('#btn-resume-life');
  if (rl) rl.textContent = x('resumeLife');
}
function applySetupLabels() {
  // era chips static text come from data-i18n; origin select rebuilt
  buildOriginSelect();
}

// ---- screens ---------------------------------------------------------------------------
function showScreen(name) {
  G.screen = name;
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  $$('.site-nav button').forEach((b) => b.classList.toggle('active', b.dataset.nav === (name === 'summary' ? 'home' : name)));
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  const rl = $('#btn-resume-life');
  if (rl) rl.hidden = !(G.life && G.life.alive && name !== 'life' && name !== 'birth');
  if (name === 'home') { renderHome(); startHomeAnim(); }
  else stopHomeAnim();
  if (name === 'past') renderPast();
  if (name === 'memorial') renderMemorial();
  if (name === 'life' && G.life && G.life.alive && !G.play.finished) startLoop();
}
function startLoop() {
  cancelAnimationFrame(G.play.raf);
  G.play.last = 0;
  G.play.raf = requestAnimationFrame(playFrame);
}
function navigate(target) {
  if (target === 'about') { openAbout(); return; }
  if (target === 'setup') { showScreen('home'); setTimeout(() => $('#setup').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); return; }
  if (G.screen === 'life' && G.life && G.life.alive && (target === 'home' || target === 'past' || target === 'memorial')) {
    pauseLife(true);
    openOverlay(`
      <div class="modal small">
        <h3>${esc(x('leaveLifeTitle'))}</h3>
        <p>${esc(x('leaveLifeBody'))}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="ov-leave-stay">${esc(x('leaveStay'))}</button>
          <button class="btn btn-gold" id="ov-leave-go">${esc(x('leaveGo'))}</button>
        </div>
      </div>`, { closable: true, onClose: () => { if (G.screen === 'life') resumeLife(); } });
    $('#ov-leave-stay').onclick = () => { closeOverlay(); };
    $('#ov-leave-go').onclick = () => {
      const tgt = target; closeOverlayNoCb(); showScreen(tgt);
    };
    return;
  }
  showScreen(target);
}
function closeOverlayNoCb() {
  const ov = $('#overlay');
  ov.classList.remove('open'); ov.hidden = true;
  $('#overlay-panel').innerHTML = '';
  G.overlayOnClose = null; G.overlayClosable = false;
}

// ---- background starfield ---------------------------------------------------------------
function initStarfield() {
  const cv = $('#starfield'); const ctx = cv.getContext('2d');
  let stars = [], w = 0, h = 0, shooting = null, lastT = 0;
  function resize() {
    w = cv.width = window.innerWidth * Math.min(2, devicePixelRatio || 1);
    h = cv.height = window.innerHeight * Math.min(2, devicePixelRatio || 1);
    cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px';
    const n = Math.min(240, Math.round(w * h / 14000));
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: (0.4 + Math.random() * 1.4) * (Math.random() < 0.08 ? 1.8 : 1),
      a: 0.25 + Math.random() * 0.65, ph: Math.random() * Math.PI * 2, sp: 0.4 + Math.random() * 1.4,
      c: Math.random() < 0.12 ? 'gold' : Math.random() < 0.1 ? 'mint' : 'white',
    }));
  }
  window.addEventListener('resize', resize);
  resize();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016); lastT = ts;
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      s.ph += dt * s.sp;
      const a = s.a * (0.55 + 0.45 * Math.sin(s.ph));
      ctx.beginPath();
      ctx.fillStyle = s.c === 'gold' ? `rgba(245,201,107,${a})` : s.c === 'mint' ? `rgba(120,240,208,${a})` : `rgba(220,228,255,${a})`;
      ctx.arc(s.x, s.y, s.r * (0.85 + 0.3 * Math.sin(s.ph * 1.3)), 0, Math.PI * 2);
      ctx.fill();
    }
    // occasional shooting star
    if (!shooting && Math.random() < 0.0035) {
      shooting = { x: Math.random() * w, y: Math.random() * h * 0.5, vx: (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.4) * w, vy: (0.25 + Math.random() * 0.25) * h, t: 0, dur: 1.1 };
    }
    if (shooting) {
      shooting.t += dt;
      const p = shooting.t / shooting.dur;
      const px = shooting.x + shooting.vx * p, py = shooting.y + shooting.vy * p;
      const tx = px - shooting.vx * 0.09, ty = py - shooting.vy * 0.09;
      const g = ctx.createLinearGradient(px, py, tx, ty);
      g.addColorStop(0, `rgba(255,240,200,${0.85 * (1 - p)})`); g.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2.2 * Math.min(2, devicePixelRatio || 1);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      if (p >= 1) shooting = null;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ---- setup chips & origin select ------------------------------------------------------------
function buildOriginSelect() {
  const sel = $('#origin-select');
  if (!sel) return;
  const cur = G.settings.originCode || '';
  const lang = getLang();
  const list = COUNTRIES.filter((c) => c.code !== 'ROW').slice().sort((a, b) => cname(a, lang).localeCompare(cname(b, lang), lang));
  sel.innerHTML = `<option value="">${esc(t('originNone'))}</option>` +
    list.map((c) => `<option value="${c.code}">${flagOf(c.code)} ${esc(cname(c, lang))}</option>`).join('');
  sel.value = cur;
}
function bindSetup() {
  const sync = () => {
    $$('#era-chips .chip').forEach((b) => b.classList.toggle('active', b.dataset.era === G.settings.era));
    $$('#sampling-chips .chip').forEach((b) => b.classList.toggle('active', b.dataset.sampling === G.settings.sampling));
    $$('#pace-chips .chip').forEach((b) => b.classList.toggle('active', +b.dataset.pace === +G.settings.pace));
    $('#opt-safe').checked = !!G.settings.safeMode;
    $('#opt-music').checked = !!G.settings.music;
  };
  $$('#era-chips .chip').forEach((b) => b.addEventListener('click', () => { G.settings.era = b.dataset.era; saveSettings(); sync(); }));
  $$('#sampling-chips .chip').forEach((b) => b.addEventListener('click', () => { G.settings.sampling = b.dataset.sampling; saveSettings(); sync(); renderChart(); }));
  $$('#pace-chips .chip').forEach((b) => b.addEventListener('click', () => { G.settings.pace = +b.dataset.pace; saveSettings(); sync(); }));
  $('#origin-select').addEventListener('change', (e) => { G.settings.originCode = e.target.value; saveSettings(); });
  $('#opt-safe').addEventListener('change', (e) => { G.settings.safeMode = e.target.checked; saveSettings(); });
  $('#opt-music').addEventListener('change', (e) => { setMusic(e.target.checked); sync(); });
  sync();
}
function setMusic(on) {
  G.settings.music = !!on; saveSettings();
  try {
    if (on) { G.audio.setVolume(0.45); G.audio.start(); } else G.audio.stop();
  } catch (e) { /* audio not available */ }
  const b = $('#btn-music'); if (b) b.classList.toggle('on', G.audio.playing);
  const lm = $('#btn-life-music'); if (lm) lm.classList.toggle('on', G.audio.playing);
  const om = $('#opt-music'); if (om) om.checked = !!on;
}

// ---- home: counters, chart, map, previews ------------------------------------------------------
function renderCounters() {
  const now = new Date();
  const secsToday = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const birthsToday = secsToday * WORLD_BIRTHS_PER_SEC;
  const deathsToday = secsToday * WORLD_DEATHS_PER_SEC;
  const sinceOpen = ((Date.now() - G.openedAt) / 1000) * WORLD_BIRTHS_PER_SEC;
  const past = loadJSON(KEYS.past, []);
  const mem = loadJSON(KEYS.mem, []);
  $('#cnt-today-births').textContent = fmtInt(birthsToday);
  $('#cnt-today-deaths').textContent = fmtInt(deathsToday);
  $('#cnt-since-open').textContent = fmtInt(sinceOpen);
  $('#cnt-lives').textContent = fmtInt(past.length + mem.length);
}
function renderChart() {
  const wrap = $('#birth-chart');
  if (!wrap) return;
  const mode = G.chartMode;
  const lang = getLang();
  const total = COUNTRIES.reduce((a, c) => a + (mode === 'pop' ? c.pop : c.births), 0);
  const top = COUNTRIES.slice().sort((a, b) => (mode === 'pop' ? b.pop - a.pop : b.births - a.births)).slice(0, 12);
  const max = mode === 'pop' ? top[0].pop : top[0].births;
  wrap.innerHTML = top.map((c, i) => {
    const share = ((mode === 'pop' ? c.pop : c.births) / total) * 100;
    const w = Math.max(4, ((mode === 'pop' ? c.pop : c.births) / max) * 100);
    return `<div class="bar-row">
      <span class="bar-rank">${i + 1}</span>
      <span class="bar-flag">${flagOf(c.code)}</span>
      <span class="bar-name">${esc(cname(c, lang))}</span>
      <span class="bar-track"><i class="bar-fill" style="width:${w}%"></i></span>
      <span class="bar-val">${share.toFixed(1)}%</span>
    </div>`;
  }).join('');
}
function projectMap(lon, lat, w, h, padX, padY) {
  const px = padX + ((lon + 180) / 360) * (w - padX * 2);
  const py = padY + ((MAP_TOP - lat) / (MAP_TOP - MAP_BOT)) * (h - padY * 2);
  return [px, py];
}
function drawWorldMap(t = 0) {
  const cv = $('#world-map'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const padX = 24, padY = 16;
  // land dots
  const cw = (W - padX * 2) / MAP_COLS, ch = (H - padY * 2) / MAP_ROWS;
  for (let r = 0; r < MAP_ROWS; r++) {
    const row = WORLD_MASK[r] || '';
    for (let c = 0; c < MAP_COLS; c++) {
      if (row[c] === '#') {
        ctx.beginPath();
        ctx.fillStyle = 'rgba(140,160,230,0.30)';
        ctx.arc(padX + (c + 0.5) * cw, padY + (r + 0.5) * ch, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const mode = G.chartMode === 'pop' ? 'pop' : 'births';
  const maxV = Math.max(...COUNTRIES.map((c) => c[mode]));
  const sorted = COUNTRIES.slice().sort((a, b) => b[mode] - a[mode]);
  // constellation lines between top countries
  const top6 = sorted.slice(0, 6).map((c) => projectMap(c.lon, c.lat, W, H, padX, padY));
  ctx.strokeStyle = 'rgba(245,201,107,0.18)'; ctx.lineWidth = 1;
  ctx.beginPath();
  top6.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();
  // glowing country dots
  for (const c of COUNTRIES) {
    if (c.code === 'ROW') continue;
    const [px, py] = projectMap(c.lon, c.lat, W, H, padX, padY);
    const v = c[mode] / maxV;
    const rad = 2 + Math.sqrt(v) * 11;
    const pulse = 0.72 + 0.28 * Math.sin(t * 0.0013 + c.lon * 0.05 + c.lat * 0.03);
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.6);
    g.addColorStop(0, `rgba(255,214,120,${0.85 * pulse})`);
    g.addColorStop(0.35, `rgba(245,170,90,${0.32 * pulse})`);
    g.addColorStop(1, 'rgba(245,170,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, rad * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,236,180,${0.92 * pulse})`;
    ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, rad * 0.34), 0, Math.PI * 2); ctx.fill();
  }
  // top 3 labels
  const lang = getLang();
  ctx.font = `${getLang() === 'ko' ? 500 : 600} 15px "Noto Sans KR", sans-serif`;
  ctx.fillStyle = 'rgba(230,236,255,0.82)';
  sorted.slice(0, 3).forEach((c) => {
    const [px, py] = projectMap(c.lon, c.lat, W, H, padX, padY);
    const label = cname(c, lang);
    const tw = ctx.measureText(label).width;
    ctx.fillText(label, Math.min(W - tw - 6, px + 12), Math.max(16, py - 10));
  });
}
function startMapAnim() {
  cancelAnimationFrame(G.mapAnim);
  const loop = (ts) => { if (G.screen !== 'home') return; drawWorldMap(ts); G.mapAnim = requestAnimationFrame(loop); };
  G.mapAnim = requestAnimationFrame(loop);
}
// hero constellation
function startHomeAnim() {
  renderChart(); renderHomePreviews();
  const cv = $('#hero-constellation');
  if (cv) {
    cancelAnimationFrame(G.homeAnim);
    const ctx = cv.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const pts = Array.from({ length: 26 }, (_, i) => ({
      a: (i / 26) * Math.PI * 2 + (i % 3) * 0.35, r: 0.22 + ((i * 37) % 100) / 320,
      s: 0.02 + ((i * 13) % 7) * 0.004, size: 1.2 + ((i * 7) % 4) * 0.6,
    }));
    const loop = (ts) => {
      if (G.screen !== 'home') return;
      const rect = cv.getBoundingClientRect();
      const w = Math.max(300, rect.width), h = Math.max(200, rect.height);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.78, cy = h * 0.45, base = Math.min(w, h) * 0.52;
      const t = ts * 0.0001;
      const P = pts.map((p) => [cx + Math.cos(p.a + t * p.s * 6) * base * p.r * 1.6, cy + Math.sin(p.a + t * p.s * 6) * base * p.r]);
      // links
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1];
          const d = Math.hypot(dx, dy);
          if (d < base * 0.42) {
            ctx.strokeStyle = `rgba(245,201,107,${0.22 * (1 - d / (base * 0.42))})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); ctx.stroke();
          }
        }
      }
      // thread wave
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const px = u * w, py = h * 0.62 + Math.sin(u * 9 + t * 3) * h * 0.06 * Math.sin(u * Math.PI);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(245,201,107,0.22)'; ctx.lineWidth = 1.2; ctx.stroke();
      P.forEach(([px, py], i) => {
        const tw = 0.55 + 0.45 * Math.sin(ts * 0.0012 + i * 1.7);
        ctx.fillStyle = i % 4 === 0 ? `rgba(120,240,208,${0.85 * tw})` : `rgba(255,226,160,${0.9 * tw})`;
        ctx.beginPath(); ctx.arc(px, py, pts[i].size * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,226,160,${0.25 * tw})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(px, py, pts[i].size * 3.6, 0, Math.PI * 2); ctx.stroke();
      });
      G.homeAnim = requestAnimationFrame(loop);
    };
    G.homeAnim = requestAnimationFrame(loop);
  }
  startMapAnim();
}
function stopHomeAnim() { cancelAnimationFrame(G.homeAnim); cancelAnimationFrame(G.mapAnim); }

function renderHomePreviews() {
  const past = loadJSON(KEYS.past, []);
  const mem = loadJSON(KEYS.mem, []);
  const lang = getLang();
  const pl = $('#home-past-list');
  if (pl) {
    if (!past.length) pl.innerHTML = `<p class="empty">${esc(t('pastEmpty'))}</p>`;
    else pl.innerHTML = past.slice(0, 3).map((r) => miniLifeHTML(r)).join('');
  }
  const ml = $('#home-memorial-list');
  if (ml) {
    if (!mem.length) ml.innerHTML = `<p class="empty">${esc(t('memorialEmpty'))}</p>`;
    else ml.innerHTML = mem.slice(0, 3).map((m) => {
      const r = m.record;
      return `<div class="mini-life"><div class="mini-top"><span>${flagOf(r.countryCode)} ${esc(cname(r.country, lang))}</span><b>${x('ageN', { n: r.deathAge })}</b></div><p>${esc((r.notes && r.notes.length) ? r.notes[r.notes.length - 1].text : pick(r.log[r.log.length - 1].text))}</p><small>🕯 ${m.candles || 0} · ${esc(CAUSES[r.cause] ? pick(CAUSES[r.cause]) : '')}</small></div>`;
    }).join('');
  }
}
function miniLifeHTML(r) {
  const lang = getLang();
  const tal = talentById(r.talentId);
  return `<button class="mini-life" data-replay="${esc(r.id)}">
    <div class="mini-top"><span>${flagOf(r.countryCode)} ${esc(cname(r.country, lang))} · ${esc(kname(r.city, lang))}</span><b>${r.deathAge}${getLang() === 'ko' ? '세' : ''}</b></div>
    <div class="mini-meta">${r.birthYear}–${r.birthYear + r.deathAge} · ${esc(pick(CAUSES[r.cause] || { ko: r.cause, en: r.cause }))} · ${esc(pick(tal))}</div>
    <div class="mini-stats"><span>❤ ${r.stats.health}</span><span>☺ ${r.stats.happy}</span><span>✦ ${r.stats.know}</span><span>∞ ${r.stats.rel}</span></div>
  </button>`;
}

function renderHome() {
  applyStatic(); renderCounters(); renderChart(); renderHomePreviews();
  const cv = $('#world-map'); if (cv) drawWorldMap(0);
}

// ---- start a life ------------------------------------------------------------------------------
function startNewLife() {
  const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const life = createLife({
    era: G.settings.era, sampling: G.settings.sampling, pace: G.settings.pace,
    originCode: G.settings.originCode || '', safeMode: G.settings.safeMode, seed,
  });
  G.life = life;
  G.play = { raf: 0, last: 0, acc: 0, speed: 1, paused: true, auto: false, pendingOffer: null, pendingMilestone: null, autoTimer: 0, finished: false };
  if (G.settings.music && !G.audio.playing) { try { G.audio.start(); } catch (e) { /* */ } }
  showScreen('birth');
  renderBirth(life);
}
function renderBirth(life) {
  const lang = getLang();
  const c = life.country;
  const tal = life.talent;
  const m = tal.mods || {};
  const card = $('#birth-card');
  const pct = (c.births / COUNTRIES.reduce((a, b) => a + b.births, 0) * 100);
  card.innerHTML = `
    <div class="birth-line"><span class="birth-lbl">${esc(t('bornOn'))}</span><span class="birth-country">${flagOf(life.baseCode)} ${esc(cname(c, lang))}</span></div>
    <div class="birth-city">${esc(kname(life.city, lang))}</div>
    <div class="birth-nation-note">${esc(t('birthNationNote', { pct: pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1) }))}</div>
    <div class="birth-grid">
      <div><span>${esc(t('genderLabel'))}</span><b>${life.gender === 'M' ? esc(t('genderM')) : esc(t('genderF'))}</b></div>
      <div><span>${esc(t('bornYear'))}</span><b>${life.birthYear}${getLang() === 'ko' ? '년' : ''}</b></div>
      <div><span>${esc(t('familyLabel'))}</span><b>${esc(t('wealth' + life.wealthTier))}</b><small>${esc(t('wealth' + life.wealthTier + 'D'))}</small></div>
      <div><span>${esc(t('talentLabel'))}</span><b class="gold">${esc(pick(tal))}</b><small>${esc(pick({ ko: tal.dko, en: tal.den }))}</small></div>
    </div>
    <div class="birth-era">${esc(t('era' + life.era[0].toUpperCase() + life.era.slice(1)))} · ${esc(life.era === 'past' ? t('eraPastD') : life.era === 'future' ? t('eraFutureD') : t('eraPresentD'))}</div>
  `;
  card.classList.remove('reveal'); void card.offsetWidth; card.classList.add('reveal');
  animateBirth(life);
}
function animateBirth(life) {
  const cv = $('#birth-canvas'); if (!cv) return;
  cancelAnimationFrame(G.birthAnim);
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const start = performance.now();
  const seedRng = (() => { let a = life.seed || 12345; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
  const stars = Array.from({ length: 70 }, () => ({ x: seedRng() * W, y: seedRng() * H, r: 0.5 + seedRng() * 1.4, a: 0.3 + seedRng() * 0.5, ph: seedRng() * 6 }));
  const hue = life.talent.id === 'iron' || life.talent.id === 'ember' ? 'coral' : (life.talent.id === 'calm' || life.talent.id === 'still' || life.talent.id === 'empathy') ? 'mint' : 'gold';
  const col = hue === 'coral' ? '255,150,140' : hue === 'mint' ? '120,240,208' : '245,201,107';
  const loop = (ts) => {
    if (G.screen !== 'birth') return;
    const t = (ts - start) / 1000;
    ctx.clearRect(0, 0, W, H);
    stars.forEach((s) => {
      ctx.fillStyle = `rgba(220,228,255,${s.a * (0.5 + 0.5 * Math.sin(ts * 0.001 + s.ph))})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });
    // glowing point + threads
    const p = Math.min(1, t / 2.2);
    const ease = 1 - Math.pow(1 - p, 3);
    const cx = W / 2, cy = H / 2;
    // radial glow
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 50 + 130 * ease);
    g.addColorStop(0, `rgba(${col},${0.95 * ease})`); g.addColorStop(0.25, `rgba(${col},${0.35 * ease})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 50 + 130 * ease, 0, Math.PI * 2); ctx.fill();
    // aura ring
    ctx.strokeStyle = `rgba(${col},${0.5 * ease})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, 36 + 8 * Math.sin(t * 2), 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 60 + 14 * Math.sin(t * 1.3 + 1), 0, Math.PI * 2); ctx.stroke();
    // 6 threads out
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + t * 0.15;
      const r1 = 22, r2 = 22 + (90 + i * 12) * ease;
      const x2 = cx + Math.cos(ang) * r2, y2 = cy + Math.sin(ang) * r2 * 0.7;
      const mx = cx + Math.cos(ang + 0.4) * (r1 + r2) * 0.5, my = cy + Math.sin(ang + 0.4) * (r1 + r2) * 0.34;
      ctx.strokeStyle = `rgba(${col},${0.42 * ease})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.7); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
      ctx.fillStyle = `rgba(${col},${0.85 * ease})`; ctx.beginPath(); ctx.arc(x2, y2, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    G.birthAnim = requestAnimationFrame(loop);
  };
  G.birthAnim = requestAnimationFrame(loop);
}

function enterLife() {
  cancelAnimationFrame(G.birthAnim);
  if (!G.life) return;
  const pl = G.play;
  pl.paused = false; pl.speed = 1; pl.acc = 0; pl.last = 0; pl.finished = false;
  showScreen('life');
  $$('#speed-group .ctrl-btn').forEach((b) => b.classList.toggle('active', +b.dataset.speed === 1));
  $('#btn-pause').classList.remove('paused');
  renderLifeAll();
  startLoop();
}

// ---- life screen rendering ------------------------------------------------------------------------
function statusOf(life) {
  if (life.age < 6) return x('child');
  if (life.age < 18) return x('student');
  if (life.flags.migrated) return x('migrated');
  if (life.retired) return x('retired');
  if (life.age < 65) return x('worker');
  return x('elder');
}
function lifeIncomeText(life) {
  if (life.age < 15) return t('incomeNone');
  return moneyLine(life.income);
}
function assetsText(life) { return moneyLine(life.assets); }

function renderLifeHUD(life) {
  const lang = getLang();
  $('#life-flag').textContent = flagOf(life.baseCode);
  $('#life-country').textContent = cname(life.country, lang);
  $('#life-city').textContent = kname(life.city, lang);
  $('#life-age').textContent = life.age;
  $('#life-year').textContent = life.birthYear + life.age + (lang === 'ko' ? '년' : '');
  $('#life-income').textContent = life.age < 15 ? '—' : moneyLine(life.income);
  $('#life-assets').textContent = moneyLine(life.assets);
  $('#btn-auto').classList.toggle('on', G.play.auto);
  $('#btn-auto').textContent = t('autoDecide');
  $('#btn-life-music').classList.toggle('on', G.audio.playing);
  $('#legend-you').textContent = x('you');
  const pauseBtn = $('#btn-pause');
  pauseBtn.textContent = G.play.paused ? '▶' : '❚❚';
  pauseBtn.classList.toggle('paused', G.play.paused);
}

const RING_C = 2 * Math.PI * 30;
function renderStats(life) {
  const wrap = $('#stats-panel');
  const tal = life.talent;
  const rows = [
    ['health', 'statHealth', 'var(--mint)'],
    ['happy', 'statHappy', 'var(--gold)'],
    ['know', 'statKnow', 'var(--violet)'],
    ['rel', 'statRel', 'var(--coral)'],
  ];
  wrap.innerHTML = `
    <div class="stat-rings">
      ${rows.map(([k, tk, col]) => {
        const v = Math.round(life.stats[k]);
        const off = RING_C * (1 - v / 100);
        return `<div class="stat-ring" title="${esc(t(tk + 'D'))}">
          <svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="30" class="ring-bg"/><circle cx="36" cy="36" r="30" class="ring-fg" style="stroke:${col};stroke-dasharray:${RING_C};stroke-dashoffset:${off}"/></svg>
          <div class="stat-ct"><b>${v}</b><span>${esc(t(tk))}</span></div>
        </div>`;
      }).join('')}
    </div>
    <div class="talent-box">
      <span class="talent-lbl">${esc(t('talentLabel'))}</span>
      <b class="gold">${esc(pick(tal))}</b>
      <small>${esc(pick({ ko: tal.dko, en: tal.den }))}</small>
    </div>`;
}

function peerStatus(p) {
  if (!p.alive) return x('passedAt', { age: p.deathAge });
  const lang = getLang();
  const parts = [p.age + (lang === 'ko' ? '세' : '')];
  if (p.age < 6) parts.push(x('child'));
  else if (p.age < 18) parts.push(x('student'));
  else if (p.retired) parts.push(x('retired'));
  else parts.push(x('worker'));
  if (p.married) parts.push(x('married'));
  if (p.children > 0) parts.push(x('kids', { n: p.children }));
  return parts.join(' · ');
}
function renderPeers(life) {
  const wrap = $('#peers-list');
  const lang = getLang();
  wrap.innerHTML = life.peers.map((p, i) => {
    const prog = p.alive ? clamp((p.age / Math.max(60, lifeExpectancyOf(p))) * 100, 2, 100) : 100;
    return `<button class="peer-row ${p.alive ? '' : 'dead'}" data-peer="${i}">
      <span class="peer-flag">${flagOf(p.baseCode)}</span>
      <span class="peer-info">
        <span class="peer-name">${esc(p.name)} <small>${esc(cname(p.country, lang))} · ${esc(kname(p.city, lang))}</small></span>
        <span class="peer-status">${esc(peerStatus(p))}</span>
        <span class="peer-bar"><i style="width:${prog}%"></i></span>
      </span>
      <span class="peer-end">${p.alive ? '›' : '✦'}</span>
    </button>`;
  }).join('');
}

function renderNow(life) {
  const lang = getLang();
  const last = [...life.log].reverse().find((e) => e.type !== 'birth');
  const lastText = last ? pick(last.text) : pick(life.log[0].text);
  const chips = [];
  chips.push(statusOf(life));
  if (life.flags.married) chips.push(x('married'));
  else if (life.flags.partnered) chips.push(x('partnered'));
  if (life.flags.children > 0) chips.push(x('kids', { n: life.flags.children }));
  if (life.flags.migrated) chips.push(x('migrated'));
  $('#now-panel').innerHTML = `
    <div class="now-head"><span class="now-tag">${esc(x('youThread'))}</span><span class="now-age">${x('ageN', { n: life.age })}</span><span class="now-year">${life.birthYear + life.age}${lang === 'ko' ? '년' : ''}</span></div>
    <p class="now-text">${esc(lastText)}</p>
    <div class="now-chips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>`;
}

function renderLog(life) {
  const wrap = $('#life-log');
  const items = life.log.slice().reverse().slice(0, 70);
  wrap.innerHTML = items.map((e) => {
    const cls = e.type;
    const tag = e.type === 'choice' ? `<em class="log-choice">${esc(pick(e.choice))}${e.auto ? ` <i>${esc(x('autoTag'))}</i>` : ''}</em>` : '';
    const ageTxt = e.age === 0 ? (getLang() === 'ko' ? '태어남' : 'born') : e.age + (getLang() === 'ko' ? '세' : '');
    return `<div class="log-item ${cls}">
      <span class="log-age">${esc(ageTxt)}</span>
      <div class="log-body"><p>${esc(pick(e.text))}</p>${tag}</div>
    </div>`;
  }).join('');
}

// ---- life thread SVG ---------------------------------------------------------------------------------
function renderThread(life, headAge) {
  const svg = $('#life-thread-svg');
  if (!svg) return;
  const W = 1200, H = 150, x0 = 28, x1 = 1172;
  const maxAge = Math.max(85, Math.round(lifeExpectancyOf(life) + 14));
  const ph = (life.seed % 1000) / 1000 * Math.PI * 2;
  const wave = (t, amp) => 82 + Math.sin(t * Math.PI * 3.1 + ph) * amp * (0.55 + 0.45 * Math.sin(t * 6.3 + ph * 0.7));
  const pt = (age, amp = 15) => { const t = clamp(age / maxAge, 0, 1); return [x0 + (x1 - x0) * t, age <= maxAge ? wave(t, amp) : wave(1, amp)]; };
  const pathUpTo = (age, amp = 15, steps = 100) => {
    const pts = [];
    const n = Math.max(2, Math.round(steps * clamp(age / maxAge, 0, 1)));
    for (let i = 0; i <= n; i++) pts.push(pt((i / n) * Math.min(age, maxAge), amp));
    return 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
  };
  let html = '';
  html += `<defs>
    <linearGradient id="gThread" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f5c96b"/><stop offset="0.6" stop-color="#ffe6a8"/><stop offset="1" stop-color="#78f0d0"/></linearGradient>
    <filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  // full dim future path
  html += `<path d="${pathUpTo(maxAge, 15, 160)}" fill="none" stroke="rgba(160,180,255,0.16)" stroke-width="1.6" stroke-dasharray="2 6"/>`;
  // progress path
  html += `<path d="${pathUpTo(headAge, 15, 160)}" fill="none" stroke="url(#gThread)" stroke-width="2.8" stroke-linecap="round" filter="url(#glow)"/>`;
  // milestone markers
  [5, 15, 30, 50, 70].forEach((a) => {
    const [px, py] = pt(a, 15);
    const reached = headAge >= a;
    html += `<line x1="${px}" y1="${py - 13}" x2="${px}" y2="${py + 13}" stroke="${reached ? 'rgba(245,201,107,0.75)' : 'rgba(200,210,255,0.25)'}" stroke-width="1.2"/>`;
    html += `<text x="${px}" y="${py + 28}" text-anchor="middle" class="thread-lbl" fill="${reached ? '#f5c96b' : 'rgba(200,210,255,0.4)'}">${a}</text>`;
  });
  // peers
  const colors = ['#78f0d0', '#ff9b8e', '#b39bff', '#7fc4ff'];
  life.peers.forEach((p, i) => {
    const yOff = i < 2 ? -34 - i * 17 : 34 + (i - 2) * 17;
    const amp = 5;
    const py0 = (age) => { const t = clamp(age / maxAge, 0, 1); return [x0 + (x1 - x0) * t, 82 + yOff + Math.sin(t * Math.PI * 3.1 + ph + i) * amp]; };
    const steps = 60;
    const endAge = p.alive ? p.age : p.deathAge;
    const pts = [];
    for (let k = 0; k <= steps; k++) { const a = (k / steps) * Math.min(endAge, maxAge); pts.push(py0(a)); }
    if (pts.length > 1) {
      html += `<path d="M${pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L')}" fill="none" stroke="${colors[i % 4]}" stroke-opacity="${p.alive ? 0.65 : 0.3}" stroke-width="1.5" stroke-linecap="round"/>`;
    }
    const [ex, ey] = py0(Math.min(endAge, maxAge));
    if (p.alive) html += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="3.4" fill="${colors[i % 4]}" filter="url(#glow)"/>`;
    else html += `<text x="${ex.toFixed(1)}" y="${(ey + 4).toFixed(1)}" text-anchor="middle" fill="${colors[i % 4]}" font-size="13">✦</text>`;
  });
  // head
  if (life.alive) {
    const [hx, hy] = pt(Math.min(headAge, maxAge), 15);
    html += `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="11" fill="rgba(245,201,107,0.22)"/><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="5" fill="#fff3cf" filter="url(#glow)"/>`;
  } else {
    const [hx, hy] = pt(Math.min(life.deathAge, maxAge), 15);
    html += `<text x="${hx.toFixed(1)}" y="${(hy + 6).toFixed(1)}" text-anchor="middle" fill="#ffe6a8" font-size="20" filter="url(#glow)">✦</text>`;
  }
  // end tick
  html += `<text x="${x1}" y="142" text-anchor="end" class="thread-lbl" fill="rgba(200,210,255,0.35)">${maxAge}${getLang() === 'ko' ? '세' : 'y'}</text>`;
  svg.innerHTML = html;
}

function renderLifeAll(headAge) {
  const life = G.life; if (!life) return;
  renderLifeHUD(life);
  renderStats(life);
  renderPeers(life);
  renderNow(life);
  renderLog(life);
  renderThread(life, headAge !== undefined ? headAge : life.age);
}

// ---- play loop -------------------------------------------------------------------------------------------
function playFrame(ts) {
  const life = G.life; const pl = G.play;
  if (!life || !life.alive || G.screen !== 'life') return;
  if (!pl.last) pl.last = ts;
  const dt = Math.min(0.25, (ts - pl.last) / 1000); pl.last = ts;
  const overlayOpen = !$('#overlay').hidden;
  if (!pl.paused && !pl.pendingOffer && !pl.pendingMilestone && !overlayOpen && !pl.finished) {
    pl.acc += dt * pl.speed;
    const sp = secondsPerYear(life);
    let guard = 0;
    while (pl.acc >= sp && guard < 30) {
      pl.acc -= sp; guard++;
      tickYear();
      if (!life.alive || pl.pendingOffer || pl.pendingMilestone) break;
    }
  }
  if (life.alive) {
    const sp = secondsPerYear(life);
    const headAge = Math.min(life.age + (pl.paused ? 0 : clamp(pl.acc / sp, 0, 1)), 130);
    renderThread(life, headAge);
  }
  pl.raf = requestAnimationFrame(playFrame);
}

function tickYear() {
  const life = G.life;
  const res = stepYear(life);
  // advance peers to this age (they follow along)
  for (const p of life.peers) advancePeer(p, life.age);
  renderLifeAll(life.age);
  if (res.died) { finishLife(); return; }
  if (res.offer) {
    if (res.milestone) G.play.pendingMilestone = res.milestone;
    G.play.pendingOffer = res.offer;
    showOffer(res.offer);
    return;
  }
  if (res.milestone) {
    G.play.pendingMilestone = res.milestone;
    showMilestone(res.milestone);
  }
}
function pauseLife(force) {
  G.play.paused = true;
  renderLifeHUD(G.life);
}
function resumeLife() {
  if (!G.life || !G.life.alive) return;
  G.play.paused = false; G.play.last = 0;
  renderLifeHUD(G.life);
}
function togglePause() {
  if (!G.life) return;
  if (G.play.pendingOffer || G.play.pendingMilestone) return;
  G.play.paused = !G.play.paused; G.play.last = 0;
  renderLifeHUD(G.life);
}
function setSpeed(s) {
  G.play.speed = s;
  $$('#speed-group .ctrl-btn').forEach((b) => b.classList.toggle('active', +b.dataset.speed === s));
}
function toggleAuto() {
  G.play.auto = !G.play.auto;
  renderLifeHUD(G.life);
  if (G.play.auto && G.play.pendingOffer) autoChoosePending();
}

// ---- offer overlay ------------------------------------------------------------------------------------
function showOffer(rolled) {
  const life = G.life;
  const { offer, options } = rolled;
  const lang = getLang();
  const showPct = offer.id === 'migration';
  openOverlay(`
    <div class="offer">
      <div class="offer-kicker">${esc(t('choiceTag'))} · ${life.age}${lang === 'ko' ? '세' : ''}</div>
      <h3 class="offer-title">${esc(pick(offer.title))}</h3>
      <p class="offer-text">${esc(pick(offer.text))}</p>
      <div class="offer-opts" id="offer-opts">
        ${options.map((op, i) => {
          let extra = '';
          if (showPct && op.fx && op.fx.special === 'migrate') {
            extra = `<i class="opt-chance">${esc(x('migrationChance', { p: Math.round(migChanceLocal() * 100) }))}</i>`;
          }
          return `<button class="offer-opt" data-opt="${i}">
            <b>${esc(pick(op.label))}</b>
            <small>${esc(pick(op.desc))}</small>${extra}
          </button>`;
        }).join('')}
      </div>
      <div class="offer-auto-note" id="offer-auto-note" hidden>${esc(t('autoPickNote'))}</div>
    </div>`, { closable: false });
  $$('#offer-opts .offer-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!G.play.pendingOffer) return;
      const idx = +btn.dataset.opt;
      const op = G.play.pendingOffer.options[idx];
      resolveOffer(op, false);
    });
  });
  if (G.play.auto) autoChoosePending();
}
function migChanceLocal() {
  // mirror of sim.migrationChance via dynamic import-free approximation
  const l = G.life; const f = l.flags;
  return clamp(0.14 + l.stats.know / 260 + (f.eduLevel === 'university' ? 0.22 : f.eduLevel === 'vocational' ? 0.14 : 0) + (l.wealthTier >= 3 ? 0.1 : 0) + (l.talent.mods.migrateBonus ? 0.07 : 0) + (l.country.gdp < 8000 ? 0.04 : 0), 0.05, 0.88);
}
function autoChoosePending() {
  if (!G.play.pendingOffer || !G.play.auto) return;
  const note = $('#offer-auto-note'); if (note) note.hidden = false;
  clearTimeout(G.play.autoTimer);
  G.play.autoTimer = setTimeout(() => {
    if (!G.play.pendingOffer || !G.play.auto || G.screen !== 'life') return;
    const { offer, options } = G.play.pendingOffer;
    const { option } = autoPick(G.life, offer, options);
    resolveOffer(option, true);
  }, 850);
}
function resolveOffer(option, wasAuto) {
  const life = G.life;
  const rolled = G.play.pendingOffer;
  if (!rolled) return;
  clearTimeout(G.play.autoTimer);
  applyOption(life, rolled.offer, option, wasAuto);
  updateIncome(life);
  G.play.pendingOffer = null;
  closeOverlayNoCb();
  renderLifeAll(life.age);
  if (wasAuto) toast(x('autoPicked', { label: pick(option.label) }));
  if (G.play.pendingMilestone) {
    showMilestone(G.play.pendingMilestone);
  }
}

// ---- milestone overlay ------------------------------------------------------------------------------------
function showMilestone(ms) {
  const life = G.life;
  const lang = getLang();
  openOverlay(`
    <div class="milestone">
      <div class="ms-star">✦</div>
      <div class="offer-kicker">${esc(t('milestoneTag'))} · ${ms.age}${lang === 'ko' ? '세' : ''}</div>
      <h3 class="ms-question">${esc(pick(ms.question))}</h3>
      <textarea id="ms-note" maxlength="120" rows="2" placeholder="${esc(t('milestoneNotePh'))}"></textarea>
      <button class="btn btn-gold btn-lg" id="ms-continue">${esc(t('milestoneContinue'))}</button>
    </div>`, { closable: false });
  const inp = $('#ms-note');
  setTimeout(() => inp && inp.focus(), 60);
  $('#ms-continue').onclick = () => {
    setMilestoneNote(life, ms.age, inp.value);
    G.play.pendingMilestone = null;
    closeOverlayNoCb();
    renderLifeAll(life.age);
    if (G.play.pendingOffer) showOffer(G.play.pendingOffer);
    else if (G.play.auto) { /* keep going */ }
  };
}

// ---- peer detail ------------------------------------------------------------------------------------------
function showPeerDetail(idx) {
  const life = G.life; if (!life) return;
  const p = life.peers[idx]; const lang = getLang();
  const tal = p.talent;
  openOverlay(`
    <div class="peer-detail">
      <div class="offer-kicker">${esc(x('peerDetail'))}</div>
      <h3>${flagOf(p.baseCode)} ${esc(p.name)}</h3>
      <p class="hint">${esc(cname(p.country, lang))} · ${esc(kname(p.city, lang))} · ${p.gender === 'M' ? esc(t('genderM')) : esc(t('genderF'))} · ${p.birthYear}${lang === 'ko' ? '년' : ''} · ${esc(t('wealth' + p.wealthTier))}</p>
      <p class="pd-status">${esc(peerStatus(p))}</p>
      <div class="pd-stats"><span>${esc(t('statHealth'))} ${Math.round(p.stats.health)}</span><span>${esc(t('statHappy'))} ${Math.round(p.stats.happy)}</span><span>${esc(t('statKnow'))} ${Math.round(p.stats.know)}</span><span>${esc(t('statRel'))} ${Math.round(p.stats.rel)}</span></div>
      <p class="pd-talent">${esc(t('talentLabel'))} · <b class="gold">${esc(pick(tal))}</b></p>
      <div class="pd-events"><h4>${esc(x('events'))}</h4>
        ${p.events.length ? p.events.slice().reverse().map((e) => `<div class="pd-ev"><span>${e.age}</span><p>${esc(pick(e))}</p></div>`).join('') : `<p class="empty">—</p>`}
      </div>
      <div class="modal-actions"><button class="btn btn-ghost" id="pd-close">${esc(t('close'))}</button></div>
    </div>`, { closable: true });
  $('#pd-close').onclick = () => closeOverlay();
}

// ---- finishing a life → record ------------------------------------------------------------------------------
function buildRecord(life) {
  const ts = thisStats(life);
  const os = originStats(life);
  return {
    v: 1, id: life.id, ts: Date.now(),
    countryCode: life.baseCode,
    country: { ko: life.country.ko, en: life.country.en, region: life.country.region },
    era: life.era, birthYear: life.birthYear, deathAge: life.deathAge, cause: life.cause,
    city: life.city, gender: life.gender, urban: life.urban, wealthTier: life.wealthTier,
    talentId: life.talent.id, stats: { ...life.stats },
    income: life.income, assets: life.assets, peakIncome: life.peakIncome,
    married: life.flags.married, partnered: life.flags.partnered, children: life.flags.children,
    migrated: life.flags.migrated, migratedTo: life.flags.migratedTo || '',
    eduLevel: life.flags.eduLevel, retired: life.flags.retired || life.retired, spouseName: life.spouseName,
    originCode: life.originCode || '', pace: life.pace, safeMode: life.safeMode,
    notes: life.notes.slice(),
    log: life.log.map((e) => ({ age: e.age, type: e.type, text: e.text, choice: e.choice || null, title: e.title || null, cause: e.cause || null })),
    peers: life.peers.map((p) => ({
      name: p.name, countryCode: p.baseCode, country: { ko: p.country.ko, en: p.country.en }, city: p.city,
      gender: p.gender, birthYear: p.birthYear, age: p.age, alive: p.alive, deathAge: p.deathAge,
      cause: p.cause, talentId: p.talent.id, wealthTier: p.wealthTier, eduLevel: p.eduLevel,
      married: p.married, children: p.children, stats: { ...p.stats },
      events: p.events.slice(),
    })),
    thisStats: { lifeExp: ts.lifeExp, gdp: ts.gdp, happy: ts.happy, imr: ts.imr },
    originStats: os ? { code: os.country.code, lifeExp: os.lifeExp, gdp: os.gdp, happy: os.happy, imr: os.imr } : null,
    legend: { candles: 0 },
  };
}

function finishLife() {
  const life = G.life;
  const pl = G.play;
  pl.finished = true;
  cancelAnimationFrame(pl.raf);
  if (G.audio.playing) G.audio.chime();
  const rec = buildRecord(life);
  G.record = rec;
  G.review = false;
  // save to past lives
  const past = loadJSON(KEYS.past, []);
  past.unshift(rec);
  saveJSON(KEYS.past, past.slice(0, 12));
  renderLifeAll(life.deathAge);
  showSummary(rec, false);
  setTimeout(() => toast(t('saveToPastDone')), 400);
}

// ---- summary screen ---------------------------------------------------------------------------------------------
function showSummary(rec, review) {
  G.record = rec; G.review = !!review;
  showScreen('summary');
  renderSummary(rec, !!review);
}
function renderSummary(rec, review) {
  const lang = getLang();
  const root = $('#summary-root');
  const tal = talentById(rec.talentId);
  const causeTxt = pick(CAUSES[rec.cause] || { ko: rec.cause, en: rec.cause });
  const thisExp = rec.thisStats ? rec.thisStats.lifeExp : null;
  const os = rec.originStats;
  const diff = os ? (os.lifeExp - thisExp) : 0;
  let cmpHTML = '';
  if (os && rec.originCode && rec.originCode !== rec.countryCode) {
    const oName = cname(BY_CODE[rec.originCode], lang);
    const tName = cname(rec.country, lang);
    const maxExp = Math.max(os.lifeExp, thisExp, 1);
    const maxGdp = Math.max(os.gdp, rec.thisStats.gdp, 1);
    const maxHappy = 10;
    const maxImr = Math.max(os.imr, rec.thisStats.imr, 1);
    const row = (label, a, b, fmt) => `<div class="cmp-row"><span class="cmp-lbl">${esc(label)}</span><div class="cmp-bars"><span class="cmp-bar this"><i style="width:${clamp(a / 100 * 100, 3, 100)}%"></i><b>${fmt(a)}</b></span><span class="cmp-bar origin"><i style="width:${clamp(b / 100 * 100, 3, 100)}%"></i><b>${fmt(b)}</b></span></div></div>`;
    cmpHTML = `
      <div class="panel glass compare-panel">
        <h3>${esc(t('compareTitle'))}</h3>
        <div class="cmp-legend"><span><i class="dot gold"></i>${esc(t('compareThis'))} · ${esc(tName)}</span><span><i class="dot mint"></i>${esc(t('compareOrigin'))} · ${esc(oName)}</span></div>
        <div class="cmp-list">
          <div class="cmp-row"><span class="cmp-lbl">${esc(t('cmpLife'))}</span><div class="cmp-bars">
            <span class="cmp-bar this"><i style="width:${clamp(rec.thisStats.lifeExp / maxExp * 100, 3, 100)}%"></i><b>${rec.thisStats.lifeExp.toFixed(1)}${lang === 'ko' ? '세' : 'y'}</b></span>
            <span class="cmp-bar origin"><i style="width:${clamp(os.lifeExp / maxExp * 100, 3, 100)}%"></i><b>${os.lifeExp.toFixed(1)}${lang === 'ko' ? '세' : 'y'}</b></span>
          </div></div>
          <div class="cmp-row"><span class="cmp-lbl">${esc(t('cmpGdp'))}</span><div class="cmp-bars">
            <span class="cmp-bar this"><i style="width:${clamp(rec.thisStats.gdp / maxGdp * 100, 3, 100)}%"></i><b>${fmtPpp(rec.thisStats.gdp)}</b></span>
            <span class="cmp-bar origin"><i style="width:${clamp(os.gdp / maxGdp * 100, 3, 100)}%"></i><b>${fmtPpp(os.gdp)}</b></span>
          </div></div>
          <div class="cmp-row"><span class="cmp-lbl">${esc(t('cmpHap'))}</span><div class="cmp-bars">
            <span class="cmp-bar this"><i style="width:${clamp(rec.thisStats.happy / maxHappy * 100, 3, 100)}%"></i><b>${rec.thisStats.happy.toFixed(1)}</b></span>
            <span class="cmp-bar origin"><i style="width:${clamp(os.happy / maxHappy * 100, 3, 100)}%"></i><b>${os.happy.toFixed(1)}</b></span>
          </div></div>
          <div class="cmp-row"><span class="cmp-lbl">${esc(t('cmpImr'))}</span><div class="cmp-bars">
            <span class="cmp-bar this"><i style="width:${clamp(rec.thisStats.imr / maxImr * 100, 3, 100)}%"></i><b>${rec.thisStats.imr.toFixed(1)}</b></span>
            <span class="cmp-bar origin"><i style="width:${clamp(os.imr / maxImr * 100, 3, 100)}%"></i><b>${os.imr.toFixed(1)}</b></span>
          </div></div>
        </div>
        <p class="hint">${esc(t('compareNote', { a: tName, b: oName, diff: (diff >= 0 ? '+' : '') + diff.toFixed(1) }))}</p>
      </div>`;
  } else if (rec.originCode && rec.originCode === rec.countryCode) {
    cmpHTML = `<div class="panel glass compare-panel"><h3>${esc(t('compareTitle'))}</h3><p class="hint">${esc(t('compareSame'))}</p></div>`;
  }

  const notesHTML = (rec.notes && rec.notes.length)
    ? rec.notes.map((n) => `<div class="sum-note"><span>${n.age}${lang === 'ko' ? '세' : ''}</span><p>“${esc(n.text)}”</p></div>`).join('')
    : `<p class="empty">${esc(x('notesNone'))}</p>`;

  const logHTML = rec.log.slice().reverse().map((e) => {
    const ageTxt = e.age === 0 ? (lang === 'ko' ? '태어남' : 'born') : e.age + (lang === 'ko' ? '세' : '');
    const ch = e.type === 'choice' && e.choice ? `<em class="log-choice">${esc(pick(e.choice))}</em>` : '';
    return `<div class="log-item ${e.type}"><span class="log-age">${esc(ageTxt)}</span><div class="log-body"><p>${esc(pick(e.text))}</p>${ch}</div></div>`;
  }).join('');

  const enshrined = loadJSON(KEYS.mem, []).some((m) => m.record && m.record.id === rec.id);

  root.innerHTML = `
    <div class="summary-head">
      <div class="offer-kicker">${esc(review ? x('reviewKicker') : t('summaryKicker'))}</div>
      <h2 class="summary-title">${flagOf(rec.countryCode)} ${esc(x('bornLine', { country: cname(rec.country, lang), city: kname(rec.city, lang) }))}</h2>
      <div class="summary-nums">
        <div><b>${rec.deathAge}</b><span>${esc(t('livedYears'))}</span></div>
        <div><b>${esc(causeTxt)}</b><span>${esc(t('causeOfDeath'))}</span></div>
        <div><b>${thisExp ? thisExp.toFixed(0) + (lang === 'ko' ? '세' : '') : '—'}</b><span>${esc(t('lifeSpanOf', { n: thisExp ? thisExp.toFixed(0) : '—' }))}</span></div>
      </div>
    </div>
    <div class="summary-grid">
      <div class="card-col">
        <div class="panel glass card-panel">
          <h3>${esc(t('lifeCardTitle'))}</h3>
          <canvas id="lifecard" width="720" height="1000"></canvas>
          <div class="card-actions">
            <button class="btn btn-gold" id="sum-download">${esc(t('downloadCard'))}</button>
            <button class="btn btn-ghost" id="sum-share">${esc(t('shareCard'))}</button>
          </div>
        </div>
      </div>
      <div class="sum-main">
        <div class="panel glass sum-stats">
          <h3>${esc(t('summaryStats'))}</h3>
          <div class="sum-stat-grid">
            ${[['health', 'statHealth', 'statHealthD'], ['happy', 'statHappy', 'statHappyD'], ['know', 'statKnow', 'statKnowD'], ['rel', 'statRel', 'statRelD']].map(([k, tk]) => `
              <div class="sum-stat"><div class="sum-stat-top"><span>${esc(t(tk))}</span><b>${Math.round(rec.stats[k])}</b></div><div class="sum-bar"><i style="width:${rec.stats[k]}%"></i></div></div>`).join('')}
          </div>
          <div class="sum-meta">
            <span>${esc(t('talentLabel'))}: <b class="gold">${esc(pick(tal))}</b></span>
            <span>${esc(t('familyLabel'))}: ${esc(t('wealth' + rec.wealthTier))}</span>
            <span>${esc(t('incomeLabel'))}: ${moneyLine(rec.income)}</span>
            <span>${esc(t('assetsLabel'))}: ${moneyLine(rec.assets)}</span>
          </div>
        </div>

        ${cmpHTML}

        <div class="panel glass sum-notes">
          <h3>${esc(t('milestonesTitle'))}</h3>
          ${notesHTML}
        </div>

        <div class="panel glass sum-actions">
          ${enshrined ? `<span class="enshrined-flag">✦ ${esc(t('enshrined'))}</span>` : `<button class="btn btn-gold" id="sum-enshrine">🕯 ${esc(t('enshrineBtn'))}</button>`}
          ${review ? `<button class="btn btn-ghost" id="sum-back">${esc(x('backToPast'))}</button>` : `<button class="btn btn-ghost" id="sum-again">${esc(t('againBtn'))}</button>`}
          <button class="btn btn-ghost" id="sum-home">${esc(t('homeBtn'))}</button>
        </div>

        <div class="panel glass sum-timeline">
          <h3>${esc(t('timelineTitle'))}</h3>
          <div class="sum-log">${logHTML}</div>
        </div>
      </div>
    </div>
  `;

  // draw card immediately, then again once webfonts are ready
  const cv = $('#lifecard');
  const draw = () => { try { drawLifeCard(cv, rec); } catch (e) { /* */ } };
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  $('#sum-download').onclick = () => downloadCard(cv, rec);
  $('#sum-share').onclick = () => shareRecord(rec);
  const es = $('#sum-enshrine');
  if (es) es.onclick = () => { enshrine(rec); renderSummary(rec, review); toast(t('enshrined')); };
  const sa = $('#sum-again');
  if (sa) sa.onclick = () => { G.life = null; showScreen('home'); setTimeout(() => { $('#setup').scrollIntoView({ behavior: 'smooth' }); startNewLife(); }, 80); };
  $('#sum-home').onclick = () => { G.life = null; showScreen('home'); };
  const sb = $('#sum-back');
  if (sb) sb.onclick = () => showScreen('past');
}

// ---- life card canvas ---------------------------------------------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function wrapText(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = []; let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
function drawLifeCard(cv, rec) {
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = 720, H = 1000;
  const lang = getLang();
  const ko = lang === 'ko';
  const tal = talentById(rec.talentId);
  const causeTxt = pick(CAUSES[rec.cause] || { ko: rec.cause, en: rec.cause });

  // background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#060917'); bg.addColorStop(0.45, '#121a3f'); bg.addColorStop(0.8, '#1d1240'); bg.addColorStop(1, '#090b1c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // nebula glows
  const glow = ctx.createRadialGradient(360, 300, 0, 360, 300, 480);
  glow.addColorStop(0, 'rgba(245,201,107,0.20)'); glow.addColorStop(0.5, 'rgba(120,240,208,0.06)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  // stars
  let a = 0; for (let i = 0; i < rec.id.length; i++) a = (a * 31 + rec.id.charCodeAt(i)) >>> 0;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < 130; i++) {
    const x = rnd() * W, y = rnd() * H, r = 0.5 + rnd() * 1.7, al = 0.25 + rnd() * 0.6;
    ctx.fillStyle = i % 11 === 0 ? `rgba(245,201,107,${al})` : i % 13 === 0 ? `rgba(120,240,208,${al})` : `rgba(220,228,255,${al})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // border frame
  ctx.strokeStyle = 'rgba(245,201,107,0.35)'; ctx.lineWidth = 1.5; rr(ctx, 24, 24, W - 48, H - 48, 26); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,180,255,0.12)'; ctx.lineWidth = 1; rr(ctx, 34, 34, W - 68, H - 68, 20); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(245,201,107,0.9)';
  ctx.font = '600 15px "Cormorant Garamond", serif';
  ctx.fillText('S T A R L I G H T   C H R O N I C L E', 360, 78);
  ctx.fillStyle = 'rgba(238,240,255,0.92)';
  ctx.font = '700 30px "Gowun Batang", serif';
  ctx.fillText(ko ? '별빛 연대기' : 'Starlight Chronicle', 360, 116);

  // thread wave
  ctx.save();
  ctx.lineCap = 'round';
  const ph = (rec.id.charCodeAt(rec.id.length - 1) || 5) * 0.7;
  const waveY = (u) => 250 + Math.sin(u * Math.PI * 3.0 + ph) * 34 * (0.5 + 0.5 * Math.sin(u * 5 + ph));
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) { const u = i / 120; const px = 70 + u * 580, py = waveY(u); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.strokeStyle = 'rgba(160,180,255,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([2, 8]); ctx.stroke();
  ctx.setLineDash([]);
  // progress to death fraction
  const lifeExp = rec.thisStats ? rec.thisStats.lifeExp : 75;
  const frac = clamp(rec.deathAge / Math.max(50, lifeExp + 10), 0.08, 1);
  const grad = ctx.createLinearGradient(70, 0, 650, 0);
  grad.addColorStop(0, '#f5c96b'); grad.addColorStop(0.7, '#ffe6a8'); grad.addColorStop(1, '#78f0d0');
  ctx.beginPath();
  for (let i = 0; i <= Math.round(120 * frac); i++) { const u = (i / 120); const px = 70 + u * 580, py = waveY(u); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.strokeStyle = grad; ctx.lineWidth = 3.5; ctx.shadowColor = 'rgba(245,201,107,0.85)'; ctx.shadowBlur = 18; ctx.stroke();
  ctx.shadowBlur = 0;
  // end star
  const ex = 70 + frac * 580, ey = waveY(frac);
  ctx.fillStyle = '#fff3cf'; ctx.font = '26px serif'; ctx.fillText('✦', ex, ey + 9);
  ctx.fillStyle = 'rgba(245,201,107,0.7)'; ctx.font = '13px "Noto Sans KR", sans-serif';
  ctx.fillText('0', 70, ey + 42);
  ctx.fillText(String(Math.round(lifeExp)), 630, waveY(1) + 42);

  // big age
  ctx.fillStyle = '#f7d488';
  ctx.font = '700 168px "Cormorant Garamond", serif';
  ctx.fillText(String(rec.deathAge), 340, 500);
  ctx.font = ko ? '700 34px "Gowun Batang", serif' : '600 34px "Cormorant Garamond", serif';
  ctx.fillStyle = 'rgba(240,240,255,0.85)';
  ctx.fillText(ko ? '년의 별빛' : 'years', 560, 470);
  ctx.font = '500 22px "Cormorant Garamond", serif';
  ctx.fillStyle = 'rgba(200,210,255,0.6)';
  ctx.fillText(`${rec.birthYear} — ${rec.birthYear + rec.deathAge}`, 560, 505);

  // place & cause
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(245,235,210,0.95)';
  ctx.font = ko ? '700 34px "Gowun Batang", serif' : '600 34px "Cormorant Garamond", serif';
  ctx.fillText(`${flagOf(rec.countryCode)} ${cname(rec.country, lang)} · ${kname(rec.city, lang)}`, 360, 568);
  ctx.fillStyle = 'rgba(255,170,160,0.92)';
  ctx.font = ko ? '500 22px "Noto Sans KR", sans-serif' : '500 22px "Noto Sans KR", sans-serif';
  ctx.fillText(`${rec.deathAge}${ko ? '세' : ''} · ${causeTxt}`, 360, 606);

  // talent pill
  ctx.fillStyle = 'rgba(245,201,107,0.12)';
  rr(ctx, 210, 630, 300, 44, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(245,201,107,0.5)'; ctx.lineWidth = 1; rr(ctx, 210, 630, 300, 44, 22); ctx.stroke();
  ctx.fillStyle = '#f5d38a'; ctx.font = ko ? '500 19px "Noto Sans KR", sans-serif' : '500 19px "Noto Sans KR", sans-serif';
  ctx.fillText(`${t('talentLabel')} · ${pick(tal)}`, 360, 658);

  // stats bars (2 x 2)
  const stats = [['statHealth', rec.stats.health, '#78f0d0'], ['statHappy', rec.stats.happy, '#f5c96b'], ['statKnow', rec.stats.know, '#b39bff'], ['statRel', rec.stats.rel, '#ff9b8e']];
  stats.forEach(([k, v, col], i) => {
    const colX = i % 2 === 0 ? 86 : 380, rowY = 716 + Math.floor(i / 2) * 64;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(230,235,255,0.85)'; ctx.font = '500 18px "Noto Sans KR", sans-serif';
    ctx.fillText(t(k), colX, rowY + 16);
    ctx.textAlign = 'right'; ctx.fillStyle = col; ctx.font = '600 20px "Cormorant Garamond", serif';
    ctx.fillText(String(Math.round(v)), colX + 254, rowY + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; rr(ctx, colX, rowY + 24, 254, 7, 3.5); ctx.fill();
    ctx.fillStyle = col; rr(ctx, colX, rowY + 24, Math.max(8, 254 * v / 100), 7, 3.5); ctx.fill();
  });

  // quote (last note) or last log line
  ctx.textAlign = 'center';
  let quote = '';
  if (rec.notes && rec.notes.length) quote = rec.notes[rec.notes.length - 1].text;
  else {
    const beats = rec.log.filter((e) => e.type === 'beat' || e.type === 'choice');
    if (beats.length) quote = pick(beats[beats.length - 1].text);
  }
  if (quote) {
    ctx.fillStyle = 'rgba(225,232,255,0.82)';
    ctx.font = ko ? 'italic 500 21px "Gowun Batang", serif' : 'italic 500 22px "Cormorant Garamond", serif';
    const lines = wrapText(ctx, quote, 520).slice(0, 3);
    lines.forEach((ln, i) => ctx.fillText(ln, 360, 850 + i * 28));
  }

  // footer
  ctx.fillStyle = 'rgba(180,195,240,0.55)'; ctx.font = '500 14px "Noto Sans KR", sans-serif';
  ctx.fillText(`${rec.id} · jamesunny.github.io/lifesimul`, 360, 954);
  ctx.fillStyle = 'rgba(245,201,107,0.6)'; ctx.font = '500 13px "Cormorant Garamond", serif';
  ctx.fillText(ko ? '통계로 만든 한 생 · 0.0000001%' : 'A life built from statistics · 0.0000001%', 360, 926);
}

function downloadCard(cv, rec) {
  try {
    cv.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `starlight-${rec.id}.png`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      toast(t('cardSaved'));
    }, 'image/png');
  } catch (e) { toast(t('cardSaved')); }
}
async function shareRecord(rec) {
  const text = t('shareText', { age: rec.deathAge, country: pick(rec.country) });
  const url = location.href.split('#')[0];
  const cv = $('#lifecard');
  try {
    if (cv && navigator.canShare) {
      const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
      const file = new File([blob], `starlight-${rec.id}.png`, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: document.title, text: t('lifeCardTitle'), url });
        toast(t('shared')); return;
      }
    }
    if (navigator.share) { await navigator.share({ title: document.title, text, url }); toast(t('shared')); return; }
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast(t('copied'));
  } catch (e) { /* user cancelled or unsupported */ }
}

// ---- past lives -------------------------------------------------------------------------------------------------
function renderPast() {
  const wrap = $('#past-list'); if (!wrap) return;
  const past = loadJSON(KEYS.past, []);
  const lang = getLang();
  if (!past.length) {
    wrap.innerHTML = `<div class="panel glass empty-panel"><p>${esc(t('pastEmpty'))}</p><button class="btn btn-gold" id="past-go-home">${esc(t('startBtn'))}</button></div>`;
    $('#past-go-home').onclick = () => { showScreen('home'); setTimeout(() => $('#setup').scrollIntoView({ behavior: 'smooth' }), 60); };
    return;
  }
  wrap.innerHTML = past.map((r) => `
    <div class="past-item panel glass">
      ${miniLifeHTML(r)}
      <div class="past-actions">
        <button class="btn btn-gold sm" data-replay="${esc(r.id)}">${esc(t('replayBtn'))}</button>
        <button class="btn btn-ghost sm danger" data-delete="${esc(r.id)}">${esc(t('deleteBtn'))}</button>
      </div>
    </div>`).join('');
}
function findPast(id) { return loadJSON(KEYS.past, []).find((r) => r.id === id); }
function replayPast(id) {
  const r = findPast(id); if (!r) return;
  openOverlay(`
    <div class="modal small">
      <h3>${esc(x('replay'))} · ${esc(cname(r.country, getLang()))} ${r.deathAge}${getLang() === 'ko' ? '세' : ''}</h3>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="ov-cancel">${esc(t('cancel'))}</button>
        <button class="btn btn-gold" id="ov-replay-go">${esc(x('replay'))}</button>
      </div>
    </div>`, { closable: true });
  $('#ov-cancel').onclick = () => closeOverlay();
  $('#ov-replay-go').onclick = () => { closeOverlayNoCb(); showSummary(r, true); };
}
function deletePast(id) {
  if (!confirm(x('confirmDelete'))) return;
  const past = loadJSON(KEYS.past, []).filter((r) => r.id !== id);
  saveJSON(KEYS.past, past);
  renderPast(); toast(t('deleted') || x('saved'));
}
function clearAllPast() {
  if (!confirm(x('confirmClear'))) return;
  saveJSON(KEYS.past, []);
  renderPast(); toast(t('cleared'));
}
function exportPast() {
  const past = loadJSON(KEYS.past, []);
  if (!past.length) { toast(x('exportEmpty')); return; }
  const blob = new Blob([JSON.stringify(past, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'starlight-chronicle-past-lives.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  toast(t('exported'));
}
function openImport() {
  openOverlay(`
    <div class="modal">
      <h3>${esc(t('importBtn'))}</h3>
      <textarea id="import-text" rows="8" placeholder="${esc(t('importPh'))}"></textarea>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="imp-cancel">${esc(t('cancel'))}</button>
        <button class="btn btn-gold" id="imp-go">${esc(t('importDo'))}</button>
      </div>
    </div>`, { closable: true });
  $('#imp-cancel').onclick = () => closeOverlay();
  $('#imp-go').onclick = () => {
    try {
      const arr = JSON.parse($('#import-text').value);
      if (!Array.isArray(arr)) throw new Error('bad');
      const valid = arr.filter((r) => r && r.id && r.country && r.stats && r.log);
      const cur = loadJSON(KEYS.past, []);
      const ids = new Set(cur.map((r) => r.id));
      const merged = cur.concat(valid.filter((r) => !ids.has(r.id))).slice(0, 24);
      saveJSON(KEYS.past, merged);
      closeOverlayNoCb(); renderPast(); toast(t('imported'));
    } catch (e) { toast('JSON ?'); }
  };
}

// ---- memorial ------------------------------------------------------------------------------------------------------
function enshrine(rec) {
  const mem = loadJSON(KEYS.mem, []);
  if (!mem.some((m) => m.record.id === rec.id)) {
    mem.unshift({ record: rec, candles: 1, lit: true, tributes: [], at: Date.now() });
    saveJSON(KEYS.mem, mem.slice(0, 40));
  } else {
    saveJSON(KEYS.mem, mem);
  }
}
function renderMemorial() {
  const wrap = $('#memorial-list'); if (!wrap) return;
  const mem = loadJSON(KEYS.mem, []);
  const lang = getLang();
  if (!mem.length) {
    wrap.innerHTML = `<div class="panel glass empty-panel"><p>${esc(t('memorialEmpty'))}</p></div>`;
  } else {
    wrap.innerHTML = mem.map((m) => {
      const r = m.record;
      const tal = talentById(r.talentId);
      const note = (r.notes && r.notes.length) ? r.notes[r.notes.length - 1].text : pick(r.log[r.log.length - 1].text);
      return `<article class="mem-item panel glass" data-mem="${esc(r.id)}">
        <div class="mem-candle-row">
          <span class="candle ${m.lit ? 'lit' : ''}">🕯</span>
          <button class="btn btn-ghost sm mem-candle-btn" data-candle="${esc(r.id)}">${m.lit ? esc(x('candleCount', { n: m.candles })) : esc(x('candleAdd'))}</button>
        </div>
        <div class="mem-head">
          <span class="mem-flag">${flagOf(r.countryCode)}</span>
          <div><b>${esc(cname(r.country, lang))} · ${esc(kname(r.city, lang))}</b><small>${r.birthYear}–${r.birthYear + r.deathAge} · ${r.deathAge}${lang === 'ko' ? '세' : ''} · ${esc(pick(CAUSES[r.cause] || { ko: r.cause, en: r.cause }))}</small></div>
        </div>
        <p class="mem-quote">“${esc(note)}”</p>
        <div class="mem-meta">${esc(t('talentLabel'))} · <b class="gold">${esc(pick(tal))}</b> · ❤${Math.round(r.stats.health)} ☺${Math.round(r.stats.happy)} ✦${Math.round(r.stats.know)} ∞${Math.round(r.stats.rel)}</div>
        <div class="mem-tributes">
          <h4>${esc(x('tributesTitle'))}</h4>
          ${m.tributes && m.tributes.length ? m.tributes.map((tb) => `<div class="tribute"><span>🕯</span><p>${esc(tb.text)}</p></div>`).join('') : `<p class="empty">${esc(t('noTribute'))}</p>`}
        </div>
        <div class="tribute-form">
          <input type="text" maxlength="120" placeholder="${esc(t('tributePh'))}" data-tribute-input="${esc(r.id)}" />
          <button class="btn btn-gold sm" data-tribute-send="${esc(r.id)}">${esc(t('tributeSend'))}</button>
        </div>
      </article>`;
    }).join('');
  }
  // sample lives
  const sw = $('#sample-lives');
  if (sw) {
    sw.innerHTML = SAMPLE_LIVES.map((s) => {
      const c = BY_CODE[s.code];
      return `<article class="sample-item panel glass">
        <div class="mem-head"><span class="mem-flag">${flagOf(s.code)}</span><div><b>${esc(cname(c, lang))}</b><small>${s.age}${lang === 'ko' ? '세' : ''} · ${esc(pick({ ko: '익명의 별빛', en: 'an anonymous starlight' }))}</small></div></div>
        <p class="mem-quote">“${esc(pick(s))}”</p>
      </article>`;
    }).join('');
  }
}
function toggleCandle(id) {
  const mem = loadJSON(KEYS.mem, []);
  const m = mem.find((q) => q.record.id === id); if (!m) return;
  if (m.lit && m.candles > 0) m.candles += 1; else { m.lit = true; m.candles = Math.max(1, m.candles || 0); }
  saveJSON(KEYS.mem, mem);
  renderMemorial();
  if (G.audio.playing) G.audio.chime();
}
function sendTribute(id) {
  const inp = document.querySelector(`[data-tribute-input="${id}"]`);
  if (!inp) return;
  const text = inp.value.trim(); if (!text) return;
  const mem = loadJSON(KEYS.mem, []);
  const m = mem.find((q) => q.record.id === id); if (!m) return;
  m.tributes.unshift({ ts: Date.now(), text: text.slice(0, 160) });
  saveJSON(KEYS.mem, mem);
  renderMemorial();
}

// ---- about modal --------------------------------------------------------------------------------------------------------
function openAbout() {
  const lang = getLang();
  openOverlay(`
    <div class="about-modal">
      <div class="offer-kicker">${esc(t('brand'))}</div>
      <h3>${esc(t('howTitle'))}</h3>
      <div class="about-grid">
        <div><b>✦ ${esc(t('how1T'))}</b><p>${esc(t('how1D'))}</p></div>
        <div><b>☾ ${esc(t('how2T'))}</b><p>${esc(t('how2D'))}</p></div>
        <div><b>◈ ${esc(t('how3T'))}</b><p>${esc(t('how3D'))}</p></div>
        <div><b>✧ ${esc(t('how4T'))}</b><p>${esc(t('how4D'))}</p></div>
      </div>
      <p class="fineprint">${esc(t('dataSources'))}</p>
      <div class="disclaimer-inline"><b>${esc(t('disclaimerTitle'))}</b><p>${esc(t('disclaimer'))}</p></div>
      <div class="modal-actions"><button class="btn btn-gold" id="about-close">${esc(t('close'))}</button></div>
    </div>`, { closable: true });
  $('#about-close').onclick = () => closeOverlay();
}

// ---- language switch --------------------------------------------------------------------------------------------------------
function switchLang() {
  setLang(getLang() === 'ko' ? 'en' : 'ko');
  refreshLanguage();
}
function refreshLanguage() {
  applyStatic();
  renderHome();
  if (G.screen === 'birth' && G.life) renderBirth(G.life);
  if (G.screen === 'life' && G.life) renderLifeAll(G.life.age);
  if (G.screen === 'summary' && G.record) renderSummary(G.record, G.review);
  if (G.screen === 'past') renderPast();
  if (G.screen === 'memorial') renderMemorial();
  // refresh open offer/milestone overlays
  if (G.play.pendingOffer && !$('#overlay').hidden) showOffer(G.play.pendingOffer);
  if (G.play.pendingMilestone && !$('#overlay').hidden && !G.play.pendingOffer) showMilestone(G.play.pendingMilestone);
}

// ---- events & boot ------------------------------------------------------------------------------------------------------------
function bindEvents() {
  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { navigate(nav.dataset.nav); return; }
    const replay = e.target.closest('[data-replay]');
    if (replay) {
      if (G.screen === 'home') { const r = findPast(replay.dataset.replay); if (r) showSummary(r, true); }
      else replayPast(replay.dataset.replay);
      return;
    }
    const del = e.target.closest('[data-delete]');
    if (del) { deletePast(del.dataset.delete); return; }
    const peer = e.target.closest('[data-peer]');
    if (peer) { showPeerDetail(+peer.dataset.peer); return; }
    const cand = e.target.closest('[data-candle]');
    if (cand) { toggleCandle(cand.dataset.candle); return; }
    const trib = e.target.closest('[data-tribute-send]');
    if (trib) { sendTribute(trib.dataset.tributeSend); return; }
  });
  $('#btn-music').addEventListener('click', () => setMusic(!G.audio.playing));
  $('#btn-lang').addEventListener('click', switchLang);
  $('#btn-start').addEventListener('click', () => startNewLife());
  $('#btn-fast-start').addEventListener('click', () => {
    showScreen('home'); setTimeout(() => $('#setup').scrollIntoView({ behavior: 'smooth' }), 40);
    setTimeout(() => startNewLife(), 120);
  });
  $('#btn-enter-life').addEventListener('click', enterLife);
  $('#btn-pause').addEventListener('click', togglePause);
  $$('#speed-group .ctrl-btn').forEach((b) => b.addEventListener('click', () => setSpeed(+b.dataset.speed)));
  $('#btn-auto').addEventListener('click', toggleAuto);
  $('#btn-life-music').addEventListener('click', () => setMusic(!G.audio.playing));
  $('#overlay-backdrop').addEventListener('click', () => { if (G.overlayClosable) closeOverlay(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && G.overlayClosable) closeOverlay();
    if (G.screen === 'life' && e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      if ($('#overlay').hidden) { e.preventDefault(); togglePause(); }
    }
  });
  $$('#chart-tabs button').forEach((b) => b.addEventListener('click', () => {
    G.chartMode = b.dataset.chart;
    $$('#chart-tabs button').forEach((x2) => x2.classList.toggle('active', x2 === b));
    renderChart(); drawWorldMap(0);
  }));
  $('#btn-export').addEventListener('click', exportPast);
  $('#btn-import').addEventListener('click', openImport);
  $('#btn-clear-all').addEventListener('click', clearAllPast);

  // resume-life button injected into header
  const rl = document.createElement('button');
  rl.id = 'btn-resume-life'; rl.className = 'resume-btn'; rl.hidden = true;
  rl.onclick = () => { showScreen('life'); resumeLife(); };
  $('.header-tools').prepend(rl);
}

function boot() {
  initStarfield();
  buildOriginSelect();
  bindSetup();
  bindEvents();
  applyStatic();
  // restore music pref (needs a gesture; mark pending)
  if (G.settings.music) {
    const resume = () => { try { if (!G.audio.playing) { G.audio.setVolume(0.45); G.audio.start(); } } catch (e) { /* */ } document.removeEventListener('pointerdown', resume); };
    document.addEventListener('pointerdown', resume, { once: true });
  }
  showScreen('home');
  renderCounters();
  G.countersTimer = setInterval(renderCounters, 1000);
  // if URL has #memorial etc.
  const h = (location.hash || '').replace('#', '');
  if (['past', 'memorial'].includes(h)) showScreen(h);
  window.__lifesimul = G; // debug handle
}

boot();
