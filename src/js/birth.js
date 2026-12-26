// ============================================================================
// 인생항로 — 출생지 추첨 (어디서 태어나는가)
//  · 출생 확률(UN WPP 2024 출생아 수 비중)로 국가를 뽑고
//  · 도시/시골, 가정 형편(소득 분위)을 실제 통계 분포에서 정한다.
// ============================================================================

const BIRTH_WEALTH = [
  { ko: '매우 가난한 집', icon: '🪙', desc: '그날그날 먹을 것을 걱정하는 집이었다.' },
  { ko: '가난한 집', icon: '🧺', desc: '작은 일거리로 겨우 살아가는 집이었다.' },
  { ko: '평범한 집', icon: '🏠', desc: '먹고 입는 데 모자람은 없는 집이었다.' },
  { ko: '넉넉한 집', icon: '🛋️', desc: '여유 있는 중산층 가정이었다.' },
  { ko: '부유한 집', icon: '💎', desc: '많은 것을 가진 집이었지만, 모든 것은 아니었다.' },
];
// 가정 형편(0~4)에 따른 어린 시절 첫 용돈/저축 범위 (만원)
const BIRTH_POCKET_RANGES = [[0, 40], [10, 90], [40, 160], [100, 280], [200, 500]];

function birthWealth(tier) {
  return BIRTH_WEALTH[Math.max(0, Math.min(4, Math.round(tier)))];
}

// Box–Muller gaussian (mean 0, sd 1)
function birthGauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Abramowitz & Stegun normal CDF approximation
function normalCdf(z) {
  const b1 = 0.319381530, b2 = -0.356563782, b3 = 1.781477937, b4 = -1.821255978, b5 = 1.330274429;
  const p = 0.2316419, c = 0.39894228;
  if (z >= 0) {
    const t = 1 / (1 + p * z);
    return 1 - c * Math.exp(-z * z / 2) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  }
  const t = 1 / (1 - p * z);
  return c * Math.exp(-z * z / 2) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
}

// 출생 추첨 풀 — '그 밖의 국가들(ROW)' 집계 항목은 제외하고 86개 나라의 출생아 수 비중으로 뽑는다.
const BIRTH_POOL = COUNTRIES.filter((c) => c.code !== 'ROW');
const BIRTH_POOL_TOTAL = BIRTH_POOL.reduce((a, c) => a + c.births, 0);

// 실제 출생아 수 비중으로 전 세계에서 한 국가를 뽑는다.
function sampleBirthCountry() {
  let r = Math.random() * BIRTH_POOL_TOTAL;
  for (const c of BIRTH_POOL) {
    r -= c.births;
    if (r <= 0) return c;
  }
  return BIRTH_POOL[BIRTH_POOL.length - 1];
}

// 도시/시골: 도시화율만큼 도시에서, 나머지는 주요 도시 근교의 시골에서.
function sampleBirthCity(c) {
  const urban = Math.random() < (c.urb / 100);
  if (urban || !c.cities || !c.cities.length) {
    const city = (c.cities && c.cities.length) ? c.cities[Math.floor(Math.random() * c.cities.length)] : { ko: '도시', en: 'the city' };
    return { city, urban: true };
  }
  const near = c.cities[Math.floor(Math.random() * c.cities.length)];
  return { city: { ko: near.ko + ' 근교 시골', en: 'the countryside near ' + near.en }, urban: false, near };
}

// 가정 형편: 국가의 1인당 GDP(PPP)와 지니계수(불평등)로 로그정규 소득 분포를 그려 분위를 정한다.
function sampleBirthWealth(c) {
  const sigma = 0.35 + Math.max(0, c.gini - 25) / 100 * 1.5;
  const z = birthGauss();
  const income = Math.exp(Math.log(Math.max(500, c.gdp * 0.85)) - sigma * sigma / 2 + sigma * z);
  const abs = income < 800 ? 0 : income < 2000 ? 1 : income < 8000 ? 2 : income < 25000 ? 3 : 4;
  const p = normalCdf(z);
  const rel = p < 0.2 ? 0 : p < 0.45 ? 1 : p < 0.75 ? 2 : p < 0.93 ? 3 : 4;
  return { tier: Math.max(0, Math.min(4, Math.floor((abs + rel) / 2))), familyIncome: Math.round(income), percentile: p };
}

// 출생지 추첨 — opts.mode: 'random'(출생 통계) | 'choose'(직접 선택)
function drawBirthOrigin(opts) {
  opts = opts || {};
  let c;
  if (opts.mode === 'choose' && opts.code && COUNTRY_BY_CODE[opts.code]) {
    c = COUNTRY_BY_CODE[opts.code];
  } else {
    c = sampleBirthCountry();
  }
  const picked = sampleBirthCity(c);
  const wealth = sampleBirthWealth(c);
  const ranked = BIRTH_POOL.slice().sort((a, b) => b.births - a.births);
  const rank = ranked.findIndex(x => x.code === c.code) + 1;
  return {
    code: c.code, ko: c.ko, en: c.en, region: c.region,
    lat: c.lat, lon: c.lon, flag: flagOf(c.code),
    city: picked.city, urban: picked.urban,
    wealth,
    lifeExp: (c.lifeM + c.lifeF) / 2, lifeM: c.lifeM, lifeF: c.lifeF,
    gdp: c.gdp, happy: c.happy, edu: c.edu, tert: c.tert, urb: c.urb, fert: c.fert, births: c.births, pop: c.pop,
    birthRank: rank, birthShare: c.births / BIRTH_POOL_TOTAL * 100,
    chosen: opts.mode === 'choose',
  };
}

// 출생지가 인생 시작에 주는 배경 보정 (초기 스탯·첫 저축)
function birthStartBonus(b) {
  const health = Math.max(-8, Math.min(8, Math.round((b.lifeExp - 72) * 0.4)));
  const happy = Math.max(-8, Math.min(8, Math.round((b.happy - 5.5) * 3.2)));
  const smart = Math.max(-6, Math.min(8, Math.round((b.edu - 8) * 0.8 + (b.tert - 45) * 0.03)));
  const tier = Math.max(0, Math.min(4, b.wealth.tier));
  const [lo, hi] = BIRTH_POCKET_RANGES[tier];
  const money = lo + Math.floor(Math.random() * (hi - lo + 1));
  return { health, happy, smart, charm: 0, money, tier };
}

// 출생지 등록번호 (여권 번호 느낌)
function birthPassportNo(b) {
  const code = b.code.slice(0, 3);
  const n = (Date.now() % 90000000 + Math.floor(Math.random() * 9999999)).toString().padStart(8, '0').slice(-8);
  return code + '-' + n.slice(0, 4) + '-' + n.slice(4, 8);
}

// 출생지 지도 — 점으로 그린 세계 지도 위에 출생지 표시
function drawBirthMap(canvas, b) {
  if (!canvas || !canvas.getContext) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || 320, cssH = Math.round(cssW / 2);
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
  canvas.style.height = cssH + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, cssH);
  g.addColorStop(0, '#1b2547'); g.addColorStop(1, '#0d1226');
  ctx.fillStyle = g; ctx.fillRect(0, 0, cssW, cssH);
  const dot = cssW / MAP_COLS;
  for (let r = 0; r < MAP_ROWS; r++) {
    const row = WORLD_MASK[r];
    for (let cI = 0; cI < MAP_COLS; cI++) {
      if (row[cI] !== '#') continue;
      ctx.fillStyle = 'rgba(245,201,107,0.42)';
      ctx.beginPath();
      ctx.arc(cI * dot + dot / 2, r * dot + dot / 2, dot * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 위경도 -> 지도 좌표 (등장방형, lat 82N~58S)
  const lon = b.lon, lat = Math.max(MAP_BOT, Math.min(MAP_TOP, b.lat));
  const x = (lon + 180) / 360 * cssW;
  const y = (MAP_TOP - lat) / (MAP_TOP - MAP_BOT) * (MAP_ROWS * dot);
  const pulse = (a) => {
    ctx.strokeStyle = 'rgba(189,66,55,' + a.toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 12 * (1.25 - a), 0, Math.PI * 2); ctx.stroke();
  };
  pulse(0.35); pulse(0.75);
  ctx.fillStyle = 'rgba(189,66,55,0.35)';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b02a20'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.stroke();
}
