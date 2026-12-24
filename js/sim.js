// ============================================================================
// 별빛 연대기 · Starlight Chronicle — simulation engine
// ============================================================================
import {
  COUNTRIES, BY_CODE, TALENTS, NAME_POOLS, poolFor,
  MIGRATION_DEST, MIGRATION_WEIGHT, CAUSES,
} from './data.js';
import { BEATS, OFFERS, MILESTONES } from './events.js';

export const KRW_PER_PPP = 850; // approx. World Bank PPP conversion factor (KRW per int'l $)
export const WORLD_BIRTHS_PER_SEC = 132e6 / 365.25 / 86400; // ≈ 4.18
export const WORLD_DEATHS_PER_SEC = 62e6 / 365.25 / 86400;  // ≈ 1.97

// ---- RNG -------------------------------------------------------------------
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const r = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.gauss = () => {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  r.lognormal = (mu, sigma) => Math.exp(mu + sigma * r.gauss());
  r.weighted = (items, wf) => {
    let total = 0; const ws = items.map((it) => { const w = Math.max(0, wf(it)); total += w; return w; });
    if (total <= 0) return items[0];
    let x = r() * total;
    for (let i = 0; i < items.length; i++) { x -= ws[i]; if (x <= 0) return items[i]; }
    return items[items.length - 1];
  };
  return r;
}

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const normPdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
function normalCdf(z) { // Abramowitz & Stegun approximation
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  let p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

// ---- Era-adjusted country copy ----------------------------------------------
export function eraCountry(code, era) {
  const base = BY_CODE[code] || BY_CODE.ROW;
  const c = { ...base, baseCode: base.code, era };
  if (era === 'past') {
    c.lifeM = base.lifeM - 8; c.lifeF = base.lifeF - 8;
    c.gdp = base.gdp * 0.22;
    c.imr = base.imr * 2.4; c.u5mr = base.u5mr * 2.0;
    c.fert = base.fert * 1.8;
    c.edu = Math.max(1, base.edu - 2.5);
    c.happy = Math.max(2, base.happy - 0.6);
    c.urb = base.urb * 0.55;
    c.tert = base.tert * 0.4;
    c.hiv = Math.min(base.hiv, 0.3);
    c.oop = base.oop * 1.3;
    c.smoke = base.smoke * 1.2;
    c.mat = base.mat * 2.2;
    c.suic = base.suic * 0.8;
  } else if (era === 'future') {
    c.lifeM = base.lifeM + 6.5; c.lifeF = base.lifeF + 6.5;
    c.gdp = base.gdp * 1.9;
    c.imr = base.imr * 0.55; c.u5mr = base.u5mr * 0.55;
    c.fert = base.fert * 0.8;
    c.edu = base.edu + 1.5;
    c.happy = Math.min(9, base.happy + 0.3);
    c.urb = Math.min(97, base.urb + 12);
    c.tert = Math.min(95, base.tert * 1.15);
    c.hiv = base.hiv * 0.4;
    c.mat = base.mat * 0.5;
  }
  return c;
}

export function normalizeEra(era, rng) {
  if (era === 'past' || era === 'present' || era === 'future') return era;
  return rng.pick(['past', 'present', 'future']);
}
export function eraBirthYear(era) {
  return era === 'past' ? 1955 : era === 'future' ? 2075 : 2025;
}

// ---- Birth helpers -----------------------------------------------------------
function sampleCountry(rng, sampling) {
  return rng.weighted(COUNTRIES, (c) => (sampling === 'pop' ? c.pop : c.births));
}
function pickCity(rng, c) {
  const urban = rng.chance(c.urb / 100);
  if (urban || !c.cities || c.cities.length === 0) {
    const city = rng.pick(c.cities && c.cities.length ? c.cities : [{ ko: '도시', en: 'the city' }]);
    return { city, urban: true };
  }
  const near = rng.pick(c.cities);
  return {
    city: { ko: `${near.ko} 근교의 시골`, en: `the countryside near ${near.en}` },
    urban: false,
  };
}
function drawWealthTier(rng, c) {
  const sigma = 0.35 + Math.max(0, c.gini - 25) / 100 * 1.5;
  const z = rng.gauss();
  const income = Math.exp(Math.log(Math.max(500, c.gdp * 0.85)) - sigma * sigma / 2 + sigma * z);
  const abs = income < 800 ? 0 : income < 2000 ? 1 : income < 8000 ? 2 : income < 25000 ? 3 : 4;
  const p = normalCdf(z);
  const rel = p < 0.2 ? 0 : p < 0.45 ? 1 : p < 0.75 ? 2 : p < 0.93 ? 3 : 4;
  return { tier: clamp(Math.floor((abs + rel) / 2), 0, 4), familyIncome: income, percentile: p, sigma, z };
}
function makeName(rng, code) {
  const pool = NAME_POOLS[poolFor(code)] || NAME_POOLS.anglo;
  return rng.pick(pool);
}

// ---- Life creation -----------------------------------------------------------
export function createLife(opts = {}) {
  const seed = (opts.seed !== undefined ? opts.seed : (Date.now() ^ Math.floor(Math.random() * 0x7fffffff))) >>> 0;
  const rng = makeRng(seed);
  const era = normalizeEra(opts.era || 'present', rng);
  const sampling = opts.sampling === 'pop' ? 'pop' : 'birth';
  const pace = [30, 60, 90].includes(opts.pace) ? opts.pace : 60;
  const base = sampleCountry(rng, sampling);
  const country = eraCountry(base.code, era);
  const { city, urban } = pickCity(rng, country);
  const gender = rng.chance(0.512) ? 'M' : 'F';
  const wealth = drawWealthTier(rng, country);
  const talent = rng.pick(TALENTS);
  const m = talent.mods;

  const stats = {
    health: clamp(Math.round(52 + rng.range(0, 12) + (m.health || 0) + (wealth.tier >= 3 ? 4 : 0) + Math.min(8, country.gdp / 8000)), 20, 95),
    happy: clamp(Math.round(44 + rng.range(0, 12) + country.happy * 2.4 + (m.happy || 0) - (wealth.tier === 0 ? 6 : wealth.tier === 1 ? 3 : 0)), 15, 95),
    know: clamp(Math.round(7 + rng.range(0, 6) + (m.know || 0) * 0.5), 3, 60),
    rel: clamp(Math.round(52 + rng.range(0, 12) + (m.rel || 0) + (wealth.tier >= 3 ? 3 : 0)), 20, 95),
  };

  const life = {
    id: 'L' + seed.toString(36).toUpperCase() + rng.int(100, 999).toString(36).toUpperCase(),
    seed, rng, era, sampling, pace, originCode: opts.originCode || '',
    safeMode: opts.safeMode !== false, auto: !!opts.auto,
    country, baseCode: base.code, city, urban, gender, birthYear: eraBirthYear(era),
    wealthTier: wealth.tier, familyIncome: wealth.familyIncome, percentile: wealth.percentile,
    talent,
    stats, income: 0, assets: 0, peakIncome: 0, retired: false,
    age: 0, alive: true, cause: null, deathAge: null,
    flags: {
      married: false, partnered: false, solo: false, children: 0, migrated: false, migratedTo: '',
      college: false, eduLevel: '', ambition: '', love: false, talentBoost: false,
      incomeMult: 1, incomeLuck: Math.exp(rng.gauss() * 0.32), childWork: false, noMoreKids: false,
      inheritance: false, schoolYears: 0,
    },
    log: [], notes: [], milestones: {}, offersUsed: {}, offerCounts: {}, beatUsed: {}, beatLast: {},
    lastOfferAge: -10, currentOffer: null, currentMilestone: null,
    peers: [], chosen: [], spouseName: '',
    lifetimes: [],
  };

  // birth log
  life.log.push({
    age: 0, year: life.birthYear, type: 'birth',
    text: {
      ko: `${country.ko} ${city.ko}에서 첫 숨을 쉬었다.`,
      en: `Took a first breath in ${city.en}, ${country.en}.`,
    },
  });

  // expose flag fields on the life object so event conditions can read s.married, s.children, ...
  for (const k of ['married', 'partnered', 'solo', 'children', 'migrated', 'ambition', 'college', 'eduLevel', 'love', 'talentBoost', 'noMoreKids', 'childWork']) {
    Object.defineProperty(life, k, { get() { return this.flags[k]; }, enumerable: false, configurable: true });
  }

  // four peer lives born in the same second
  life.peers = [];
  for (let i = 0; i < 4; i++) life.peers.push(createPeer(life, i));

  return life;
}

export function createPeer(life, index) {
  const rng = life.rng;
  const base = sampleCountry(rng, 'birth');
  const country = eraCountry(base.code, life.era);
  const { city, urban } = pickCity(rng, country);
  const gender = rng.chance(0.512) ? 'M' : 'F';
  const wealth = drawWealthTier(rng, country);
  const talent = rng.pick(TALENTS);
  const name = makeName(rng, base.code);
  const year = life.birthYear;
  return {
    index, name, gender, country, baseCode: base.code, city, urban,
    wealthTier: wealth.tier, talent, birthYear: year,
    age: 0, alive: true, deathAge: null, cause: null,
    eduLevel: '', married: false, partnerName: '', children: 0, migrated: false, migratedTo: '',
    retired: false, incomeTier: 0,
    stats: {
      health: clamp(54 + (talent.mods.health || 0) + (wealth.tier >= 3 ? 4 : 0), 20, 95),
      happy: clamp(44 + country.happy * 2.4 + (talent.mods.happy || 0), 15, 95),
      know: clamp(8 + (talent.mods.know || 0) * 0.5, 3, 50),
      rel: clamp(52 + (talent.mods.rel || 0), 20, 95),
    },
    income: 0, assets: 0,
    plan: {
      schoolDropAge: wealth.tier <= 1 && rng.chance(0.35) ? rng.int(10, 15) : 99,
      marriageAge: rng.chance(0.78) ? rng.int(24, 37) : 999,
      childAges: (() => {
        const n = Math.max(0, Math.min(5, Math.round(country.fert - 0.6 + rng.gauss() * 0.7)));
        const arr = []; let a = rng.int(24, 31);
        for (let i = 0; i < n; i++) { arr.push(a); a += rng.int(2, 4); }
        return arr;
      })(),
      migrateAge: rng.chance(0.18 + (wealth.tier >= 3 ? 0.1 : 0) + (country.gdp < 6000 ? 0.07 : 0)) ? rng.int(19, 33) : 999,
      retireAge: 62,
    },
    events: [],
    log: [],
  };
}

// lifetime max age for pace calculation
export function lifeExpectancyOf(life) {
  return life.gender === 'M' ? life.country.lifeM : life.country.lifeF;
}
export function secondsPerYear(life) {
  const L = Math.max(42, lifeExpectancyOf(life));
  return (life.pace * 60) / L;
}

// ---- hazard & causes -----------------------------------------------------------
export function hazardFor(country, gender, age, health, talent) {
  const hf = health < 25 ? 2.4 : health < 40 ? 1.6 : health < 55 ? 1.15 : health > 78 ? 0.8 : 1.0;
  const luck = (talent && talent.mods.hazard) ? talent.mods.hazard : 1;
  if (age === 0) return Math.min(0.9, (country.imr / 1000) * hf * luck);
  if (age <= 4) return Math.min(0.5, Math.max(0, (country.u5mr - country.imr) / 1000) / 4 * hf * luck);
  const L = gender === 'M' ? country.lifeM : country.lifeF;
  const b = 0.088;
  const k = (b * Math.LN2) / Math.max(1e-9, Math.exp(b * L) - Math.exp(b * 5));
  let h = k * Math.exp(b * age);
  if (age >= 15 && age <= 62 && country.hiv > 0.3) h += country.hiv * 0.00018;
  h *= hf * luck;
  return Math.min(0.92, h);
}

function causeWeights(country, gender, age, flags) {
  const c = country;
  const poor = c.gdp < 4000;
  const africa = c.region === 'africa';
  const conflict = ['AFG', 'SYR', 'YEM', 'SDN', 'SOM', 'COD', 'MLI', 'BFA', 'NER', 'TCD'].includes(c.baseCode);
  const w = {};
  const add = (k, v) => { if (v > 0) w[k] = (w[k] || 0) + v; };

  if (age < 1) {
    add('neonatal', 34);
    add('infection', 16 * (africa ? 1.5 : 1) * (poor ? 1.3 : 1));
    add('diarrhea', 10 * (poor ? 1.4 : 0.6));
    add('malaria', africa ? 9 : 0.5);
    add('malnutri', poor ? 7 : 1.5);
    add('other', 22);
  } else if (age <= 4) {
    add('infection', 18 * (poor ? 1.3 : 0.6));
    add('diarrhea', 12 * (poor ? 1.5 : 0.5));
    add('malaria', africa ? 14 : 1);
    add('malnutri', poor ? 9 : 2);
    add('accident', 8);
    add('drowning', 5);
    add('cancer', 4);
    add('war', conflict ? 5 : 0);
    add('other', 22);
  } else if (age <= 14) {
    add('accident', 13);
    add('road', c.road * 0.5);
    add('drowning', 6);
    add('cancer', 8);
    add('infection', 9 * (poor ? 1.3 : 0.6));
    add('diarrhea', 4 * (poor ? 1.5 : 0.4));
    add('malaria', africa ? 6 : 0.5);
    add('violence', c.hom * 0.25);
    add('suicide', age >= 10 ? c.suic * 0.12 : 0);
    add('cvd', 4);
    add('war', conflict ? 4 : 0);
    add('other', 20);
  } else if (age <= 39) {
    add('accident', 11);
    add('road', c.road * 0.7);
    add('violence', c.hom * 0.6);
    add('suicide', c.suic * 0.55);
    add('cvd', 12);
    add('cancer', 10);
    add('infection', 6 * (poor ? 1.4 : 0.5));
    add('hiv', c.hiv * 5.5);
    add('tb', poor ? 4 : 0.5);
    add('liver', 4);
    add('diabetes', 3);
    add('drowning', 3);
    add('maternal', gender === 'F' ? c.mat * 0.55 : 0);
    add('war', conflict ? 8 : 0);
    add('other', 12);
  } else if (age <= 64) {
    add('cvd', 26);
    add('cancer', 22);
    add('resp', 8);
    add('liver', 6);
    add('diabetes', 5);
    add('accident', 5);
    add('road', c.road * 0.25);
    add('violence', c.hom * 0.15);
    add('suicide', c.suic * 0.16);
    add('infection', 5 * (poor ? 1.5 : 0.5));
    add('tb', poor ? 3 : 0.3);
    add('hiv', c.hiv * 1.6);
    add('war', conflict ? 4 : 0);
    add('stroke', 6);
    add('other', 8);
  } else if (age <= 79) {
    add('cvd', 30);
    add('cancer', 21);
    add('resp', 12);
    add('stroke', 9);
    add('diabetes', 5);
    add('dementia', 6);
    add('infection', 6 * (poor ? 1.2 : 0.6));
    add('accident', 3);
    add('other', 9);
  } else {
    add('cvd', 30);
    add('cancer', 14);
    add('resp', 12);
    add('stroke', 13);
    add('dementia', 15);
    add('infection', 7 * (poor ? 1.2 : 0.7));
    add('other', 9);
  }
  return w;
}

export function pickCause(country, gender, age, flags, rng) {
  const w = causeWeights(country, gender, age, flags || {});
  const keys = Object.keys(w);
  return rng.weighted(keys, (k) => w[k]);
}

// ---- yearly stat drift -----------------------------------------------------------
function annualStatsUpdate(life) {
  const { age, country: c, stats, flags, talent } = life;
  const m = talent.mods || {};
  const res = m.resilience || 1; // <1 = less loss

  // --- health
  let dh = 0;
  if (age <= 17) dh += 0.35;
  else if (age < 35) dh -= 0.12;
  else if (age < 50) dh -= 0.55;
  else if (age < 65) dh -= 0.95;
  else if (age < 80) dh -= 1.7;
  else dh -= 2.7;
  if (dh < 0) dh *= res;
  if (life.wealthTier >= 3) dh += 0.12;
  if (life.wealthTier === 0 && age > 5) dh -= 0.2;
  if (c.oop > 50 && age > 35) dh -= 0.22 * res;
  if (c.smoke > 22 && age > 25 && age < 70) dh -= 0.16 * res;
  if (flags.migrated && life.age < 30) dh -= 0.1;
  stats.health = clamp(stats.health + dh + life.rng.range(-1.2, 1.2), 3, 100);

  // --- income & assets
  updateIncome(life);

  // --- happiness
  const relInc = clamp(Math.log10(Math.max(300, life.income || c.gdp * 0.3) / Math.max(1, c.gdp)), -1.5, 1.5);
  let target;
  if (age < 18) {
    target = c.happy * 8.6 + 10 + (stats.rel - 55) * 0.25 + (stats.health - 55) * 0.15 - (life.wealthTier === 0 ? 5 : life.wealthTier === 1 ? 2 : 0) + (m.happy || 0) * 0.5;
  } else {
    target = c.happy * 8.6 + relInc * 3.5 + (stats.rel - 55) * 0.22 + (stats.health - 55) * 0.18
      + (flags.married || flags.partnered ? 4 : 0) + (flags.children > 0 ? 1.5 : 0)
      - (flags.solo ? 2 : 0) - (flags.migrated ? 1.5 : 0) + 2;
  }
  stats.happy = clamp(stats.happy + (clamp(target, 4, 94) - stats.happy) * 0.13 + life.rng.range(-1.4, 1.4), 0, 100);

  // --- knowledge (school growth handled in school step; after school drift to natural level)
  if (age >= 18 && age < 75) {
    const targetK = 22 + Math.min(58, c.edu * 2.6 + (flags.college ? 14 : flags.eduLevel === 'vocational' ? 7 : 0) + (m.know || 0) * 0.6 + (flags.talentBoost ? 4 : 0));
    stats.know = clamp(stats.know + (targetK - stats.know) * 0.07 + life.rng.range(-0.6, 0.8), 0, 100);
  } else if (age >= 75) {
    stats.know = clamp(stats.know - 0.15 + life.rng.range(-0.4, 0.4), 0, 100);
  }

  // --- relationships (drift toward the bonds this life can actually hold)
  if (age < 18) {
    stats.rel = clamp(stats.rel + 0.55 + life.rng.range(-1.0, 1.2), 0, 100);
  } else {
    const targetRel = 42 + (life.wealthTier >= 3 ? 3 : 0) + (m.friendship ? 6 : 0)
      + (flags.married || flags.partnered ? 18 : 0) + (flags.children > 0 ? 6 : 0)
      - (flags.migrated ? 7 : 0) + (age > 75 ? 4 : 0) + Math.min(4, Math.max(-4, relInc * 2)) * res;
    stats.rel = clamp(stats.rel + (targetRel - stats.rel) * 0.08 + life.rng.range(-1.1, 1.1), 0, 100);
  }
}

export function updateIncome(life) {
  const { age, country: c, flags, talent } = life;
  const m = talent.mods || {};
  const rng = life.rng;
  if (age < 15) { life.income = 0; return; }

  if (life.retired) {
    const rate = clamp(0.12 + (c.gdp - 1500) / 110000, 0.1, 0.55);
    life.income = Math.round(life.peakIncome * rate * (life.wealthTier >= 3 ? 1.08 : 1));
    life.assets += life.income * 0.03;
    return;
  }

  const eduMult = { university: 1.55, vocational: 1.22, highschool: 1.0, none: 0.68 }[flags.eduLevel] || (age >= 18 ? 1.0 : 0.75);
  const urbanMult = life.urban ? 1.18 : 0.82;
  let ageCurve;
  if (age < 18) ageCurve = 0.3 + (age - 15) * 0.12;
  else if (age < 25) ageCurve = 0.66 + (age - 18) * 0.048;
  else if (age < 48) ageCurve = 1.0 + (age - 25) * 0.012;
  else if (age < 62) ageCurve = 1.28 - (age - 48) * 0.006;
  else ageCurve = 1.15;
  const talentMult = (m.income || 1) * flags.incomeMult * (flags.talentBoost ? 1.05 : 1) * (age >= 45 && m.late ? m.late : 1);
  const base = c.gdp * 0.72;
  let inc = base * eduMult * urbanMult * ageCurve * talentMult * flags.incomeLuck;
  if (age < 18) inc *= 0.35;
  if (age >= 62 && !life.retired) inc *= 0.7;
  if (life.retired) inc *= 0.4;
  life.income = Math.max(0, Math.round(inc));
  life.peakIncome = Math.max(life.peakIncome, life.income);

  // savings & inheritance
  if (age >= 18) {
    let saveRate = 0.10 + (life.wealthTier >= 3 ? 0.05 : 0) + (flags.college ? 0.03 : 0) - (flags.children > 0 ? 0.02 * flags.children : 0);
    life.assets += life.income * Math.max(0.02, saveRate);
    if (!flags.inheritance && age >= 34 && age <= 62 && rng.chance(0.055)) {
      flags.inheritance = true;
      const mult = [0.05, 0.25, 0.8, 2.4, 7.5][life.wealthTier] * rng.range(0.5, 1.6);
      life.assets += c.gdp * mult;
      life.log.push({
        age, year: life.birthYear + age, type: 'beat',
        text: { ko: '부모님이 남긴 작은 유산이 도착했다.', en: 'A small inheritance from a parent arrived.' },
      });
    }
  }
}

// ---- choice & offer application --------------------------------------------------
export function eligibleOffers(life) {
  const out = [];
  for (const o of OFFERS) {
    if (life.age < o.ages[0] || life.age > o.ages[1]) continue;
    const used = life.offerCounts[o.id] || 0;
    const maxTimes = o.once ? 1 : (o.maxTimes || 1);
    if (used >= maxTimes) continue;
    if (o.cond && !o.cond(life)) continue;
    out.push(o);
  }
  return out;
}

export function rollOffer(life) {
  const rng = life.rng;
  if (life.age - life.lastOfferAge < 3) return null;
  const list = eligibleOffers(life);
  if (!list.length) return null;
  const chance = life.age < 18 ? 0.6 : 0.72;
  if (!rng.chance(chance)) return null;
  const offer = rng.weighted(list, (o) => o.w || 1);
  const options = offer.options.filter((op) => !op.cond || op.cond(life));
  if (!options.length) return null;
  life.lastOfferAge = life.age;
  return { offer, options };
}

export function migrationChance(life) {
  const f = life.flags;
  const p = 0.08 + life.stats.know / 320 + (f.eduLevel === 'university' ? 0.18 : f.eduLevel === 'vocational' ? 0.1 : 0)
    + (life.wealthTier >= 3 ? 0.06 : 0) + (life.talent.mods.migrateBonus ? 0.06 : 0)
    + (life.country.gdp < 8000 ? 0.03 : 0);
  return clamp(p, 0.03, 0.82);
}

export function autoScore(life, option) {
  const fx = option.fx || {};
  let s = (fx.health || 0) * 1.0 + (fx.happy || 0) * 1.1 + (fx.know || 0) * 0.7 + (fx.rel || 0) * 0.85
    + (fx.money || 0) * 10 + ((fx.incomeMult || 1) - 1) * 55;
  if (fx.special === 'migrate') {
    const p = migrationChance(life);
    s = p * 32 - (1 - p) * 20 + (life.country.gdp < 10000 ? 6 : 0) - (life.country.gdp >= 20000 ? 9 : 0)
      + (life.country.gdp < 8000 && life.stats.happy < 40 ? 3 : 0);
  } else if (fx.special === 'venture') {
    s = 0.52 * 26 - 0.48 * 14 + (life.stats.know > 60 ? 3 : 0);
  }
  // mild personality tint
  if (life.talent.id === 'dawn' || life.talent.id === 'library') s += (fx.know || 0) * 0.35;
  if (life.talent.id === 'warm' || life.talent.id === 'empathy') s += (fx.rel || 0) * 0.35;
  if (life.talent.id === 'iron') s += (fx.health || 0) * 0.35;
  s += life.rng.range(-1.8, 1.8);
  return s;
}

export function autoPick(life, offer, options) {
  let best = options[0], bs = -1e9;
  for (const op of options) { const sc = autoScore(life, op); if (sc > bs) { bs = sc; best = op; } }
  return { option: best, auto: true };
}

export function applyOption(life, offer, option, wasAuto) {
  const rng = life.rng;
  const fx = option.fx || {};
  const flags = life.flags;
  const s = life.stats;

  // stats
  s.health = clamp(s.health + (fx.health || 0), 1, 100);
  s.happy = clamp(s.happy + (fx.happy || 0), 0, 100);
  s.know = clamp(s.know + (fx.know || 0), 0, 100);
  s.rel = clamp(s.rel + (fx.rel || 0), 0, 100);

  // money
  const baseline = Math.max(life.income, life.country.gdp * 0.55);
  if (fx.money) {
    const delta = fx.money * baseline;
    if (delta < 0) {
      const afford = life.assets + delta;
      if (afford < -delta * 0.25) { s.happy = clamp(s.happy - 2.5, 0, 100); }
      life.assets = Math.max(0, afford);
    } else {
      life.assets += delta;
    }
  }
  if (fx.incomeMult) flags.incomeMult *= fx.incomeMult;
  if (fx.set) {
    for (const k of Object.keys(fx.set)) {
      const v = fx.set[k];
      if (k === '_child') {
        flags.children += v;
        life.log.push({
          age: life.age, year: life.birthYear + life.age, type: 'choice',
          text: flags.children === 1
            ? { ko: '첫아이가 태어났다. 작은 울음소리가 집을 채웠다.', en: 'A first child was born; a small cry filled the home.' }
            : { ko: '둘째 아이가 태어났다. 집이 더 시끄럽고 따뜻해졌다.', en: 'A second child was born; the home grew louder and warmer.' },
        });
      } else if (k === 'married') {
        flags.married = true; life.spouseName = makeName(rng, life.baseCode);
      } else if (k === 'partnered') {
        flags.partnered = true; life.spouseName = makeName(rng, life.baseCode);
      } else {
        flags[k] = v;
      }
    }
  }

  // special outcomes
  let outText = option.out;
  if (fx.special === 'migrate') {
    const p = migrationChance(life);
    if (rng.chance(p)) {
      const cur = life.country.baseCode;
      const dests = MIGRATION_DEST.filter((d) => d !== cur && BY_CODE[d]);
      const weights = MIGRATION_DEST.map((d, i) => (d === cur ? 0 : MIGRATION_WEIGHT[i]));
      const destCode = rng.weighted(dests, (d) => weights[MIGRATION_DEST.indexOf(d)]);
      const c2 = eraCountry(destCode, life.era);
      life.country = c2; life.baseCode = destCode;
      const pc = pickCity(rng, c2);
      life.city = pc.city; life.urban = true;
      flags.migrated = true; flags.migratedTo = destCode;
      flags.incomeMult *= 1.15;
      life.assets = Math.max(0, life.assets - baseline * 0.5);
      s.rel = clamp(s.rel - 12, 0, 100);
      s.happy = clamp(s.happy - 2, 0, 100);
      s.know = clamp(s.know + 3, 0, 100);
      life.log.push({
        age: life.age, year: life.birthYear + life.age, type: 'choice',
        text: { ko: `${c2.ko} ${life.city.ko}에 내렸다. 낯선 언어와 지하철 노선을 외우며 새 삶을 시작했다.`, en: `Landed in ${life.city.en}, ${c2.en}. A new life began, memorising a strange language and subway lines.` },
      });
      life.lifetimeCountry = c2;
    } else {
      life.assets = Math.max(0, life.assets - baseline * 0.35);
      s.happy = clamp(s.happy - 4, 0, 100);
      s.rel = clamp(s.rel - 2, 0, 100);
      s.know = clamp(s.know + 2, 0, 100);
      outText = { ko: '국경 앞에서 돌아섰다. 값비싼 교훈이었지만, 마음 한쪽에 다른 나라가 오래 남았다.', en: 'Turned back at the border. A costly lesson — and long after, another country stayed in a corner of the heart.' };
    }
  } else if (fx.special === 'venture') {
    if (rng.chance(0.52 + (s.know > 65 ? 0.06 : 0))) {
      flags.incomeMult *= 1.38;
      s.happy = clamp(s.happy + 5, 0, 100);
      s.know = clamp(s.know + 2, 0, 100);
      outText = { ko: '도전은 길을 열었다. 새 일이 생각보다 크게 자라났다.', en: 'The leap opened a road. The new venture grew larger than hoped.' };
    } else {
      flags.incomeMult *= 0.84;
      s.happy = clamp(s.happy - 4, 0, 100);
      s.health = clamp(s.health - 2, 1, 100);
      life.assets = Math.max(0, life.assets - baseline * 0.3);
      outText = { ko: '도전은 값비싼 교훈이었다. 잃은 것을 다시 모으는 데 시간이 걸렸다.', en: 'The leap was a costly lesson. Rebuilding what was lost took time.' };
    }
  }

  // log the choice
  life.log.push({
    age: life.age, year: life.birthYear + life.age, type: 'choice',
    title: offer.title, choice: option.label, text: outText, auto: !!wasAuto,
  });
  life.chosen.push({ age: life.age, offerId: offer.id, optId: option.id, auto: !!wasAuto });

  life.offerCounts[offer.id] = (life.offerCounts[offer.id] || 0) + 1;
  if (offer.id === 'career' || offer.id === 'higher_ed') { /* flags set above */ }
  if (offer.id === 'retire') life.retired = true;
  if (offer.id === 'higher_ed' && !flags.eduLevel) flags.eduLevel = 'highschool';

  life.currentOffer = null;
  return outText;
}

// ---- beats & milestones -----------------------------------------------------------
function rollBeat(life) {
  const rng = life.rng;
  const eligible = BEATS.filter((b) => {
    if (life.age < b.age[0] || life.age > b.age[1]) return false;
    if (b.cond && !b.cond(life)) return false;
    const used = life.beatUsed[b.id] || 0;
    if (b.once && used >= 1) return false;
    const last = life.beatLast[b.id];
    if (last !== undefined && life.age - last < (b.cd || 6)) return false;
    return true;
  });
  if (!eligible.length) return null;
  if (!rng.chance(life.age < 6 ? 0.9 : 0.8)) return null;
  const b = rng.weighted(eligible, (x) => x.w || 1);
  life.beatUsed[b.id] = (life.beatUsed[b.id] || 0) + 1;
  life.beatLast[b.id] = life.age;
  return b;
}

function schoolYear(life) {
  const { age, country: c, stats, flags, talent } = life;
  if (age < 6 || age > 17) return;
  const attendP = clamp(0.08 + life.wealthTier * 0.17 + c.edu / 18 - (flags.childWork ? 0.5 : 0), 0.05, 0.985);
  const inSchool = flags.childWork ? life.rng.chance(0.25) : life.rng.chance(attendP);
  if (inSchool) {
    flags.schoolYears += 1;
    const gain = (2.1 + (talent.mods.learning ? 0.6 : 0) + life.wealthTier * 0.15) * (0.82 + Math.min(0.45, c.tert / 220));
    stats.know = clamp(stats.know + gain, 0, 100);
    stats.rel = clamp(stats.rel + 0.4, 0, 100);
  } else {
    stats.know = clamp(stats.know + 0.4, 0, 100);
    if (age >= 10) life.assets += c.gdp * 0.025;
  }
}

// ---- main yearly step ---------------------------------------------------------------
export function stepYear(life) {
  const rng = life.rng;
  if (!life.alive) return { died: true };
  life.age += 1;
  const age = life.age;

  schoolYear(life);
  if (age === 18 && !life.flags.eduLevel) {
    life.flags.eduLevel = life.flags.schoolYears < 6 ? 'none' : 'highschool';
  }
  annualStatsUpdate(life);

  // death check — the year just lived was age-1 (age 1 = the first year of life = infant hazard)
  const h = hazardFor(life.country, life.gender, age - 1, life.stats.health, life.talent);
  if (rng.chance(h)) {
    return die(life);
  }

  // beat
  let beat = null;
  if (age >= 1) {
    const b = rollBeat(life);
    if (b) {
      beat = b;
      life.log.push({ age, year: life.birthYear + age, type: 'beat', text: b.text });
    }
  }

  // offer
  let pending = null;
  const rolled = rollOffer(life);
  if (rolled) {
    life.currentOffer = rolled;
    pending = rolled;
  }

  // milestone
  let milestone = null;
  if (MILESTONES[age] && !life.milestones[age]) {
    milestone = { age, question: MILESTONES[age] };
    life.currentMilestone = milestone;
  }

  return { died: false, beat, offer: pending, milestone, age };
}

export function die(life) {
  const rng = life.rng;
  const cause = pickCause(life.country, life.gender, life.age, life.flags, rng);
  life.alive = false;
  life.cause = cause;
  life.deathAge = life.age;
  life.currentOffer = null;
  life.log.push({
    age: life.age, year: life.birthYear + life.age, type: 'death', cause,
    text: {
      ko: `${life.age}세, ${CAUSES[cause].ko}(으)로 삶의 실이 스러졌다.`,
      en: `At age ${life.age}, the thread of life faded — ${CAUSES[cause].en.toLowerCase()}.`,
    },
  });
  // advance peers to this age for the final comparison
  for (const p of life.peers) advancePeer(p, life.age);
  return { died: true, cause, age: life.age };
}

export function setMilestoneNote(life, age, text) {
  life.milestones[age] = true;
  life.currentMilestone = null;
  const note = (text || '').trim();
  if (note) {
    life.notes.push({ age, text: note.slice(0, 200) });
    life.log.push({ age, year: life.birthYear + age, type: 'milestone', text: { ko: `“${note.slice(0, 200)}”`, en: `“${note.slice(0, 200)}”` }, note: true });
  }
  return true;
}

// ---- peer (parallel life) advancement -------------------------------------------------
export function advancePeer(p, targetAge) {
  while (p.alive && p.age < targetAge) {
    p.age += 1;
    const age = p.age;
    const rng = makeRng(((p.birthYear * 7919) ^ (p.index * 104729) ^ (age * 2654435761)) >>> 0);
    // stats drift
    const c = p.country;
    let dh = age <= 17 ? 0.3 : age < 35 ? -0.15 : age < 50 ? -0.6 : age < 65 ? -1.0 : age < 80 ? -1.8 : -2.8;
    if (dh < 0) dh *= (p.talent.mods.resilience || 1);
    p.stats.health = clamp(p.stats.health + dh + rng.range(-1, 1), 3, 100);
    if (age === 6 && p.plan.schoolDropAge > 6) p.events.push({ age, ko: '학교에 들어갔다.', en: 'Started school.' });
    if (age === p.plan.schoolDropAge) p.events.push({ age, ko: '학교를 그만두고 일을 시작했다.', en: 'Left school and started work.' });
    if (age === 18) {
      if (p.plan.schoolDropAge <= 18) p.eduLevel = 'none';
      else {
        const pr = clamp(0.16 + p.wealthTier * 0.13 + c.tert / 260 + p.stats.know / 240, 0.05, 0.86);
        p.eduLevel = rng.chance(pr) ? 'university' : rng.chance(0.45) ? 'vocational' : 'highschool';
      }
      p.events.push({ age, ko: '성인이 되었다.', en: 'Came of age.' });
    }
    if (age === 22 && p.plan.schoolDropAge > 18) p.events.push({ age, ko: p.eduLevel === 'university' ? '대학을 졸업하고 첫 직장을 찾았다.' : '첫 직장을 얻었다.', en: p.eduLevel === 'university' ? 'Graduated and found a first job.' : 'Found a first job.' });
    if (age === p.plan.migrateAge) {
      const cur = p.country.baseCode;
      const dests = MIGRATION_DEST.filter((d) => d !== cur && BY_CODE[d]);
      const destCode = rng.weighted(dests, (d) => MIGRATION_WEIGHT[MIGRATION_DEST.indexOf(d)]);
      p.country = eraCountry(destCode, p.country.era);
      p.baseCode = destCode; p.migrated = true; p.migratedTo = destCode;
      p.events.push({ age, ko: `${p.country.ko}(으)로 이주했다.`, en: `Migrated to ${p.country.en}.` });
    }
    if (age === p.plan.marriageAge) {
      p.married = true;
      p.partnerName = rng.pick(NAME_POOLS[poolFor(p.baseCode)] || NAME_POOLS.anglo);
      p.events.push({ age, ko: '결혼했다.', en: 'Married.' });
    }
    if (p.plan.childAges.includes(age)) {
      p.children += 1;
      p.events.push({ age, ko: p.children === 1 ? '첫아이가 태어났다.' : '아이가 태어났다.', en: p.children === 1 ? 'A first child was born.' : 'A child was born.' });
    }
    if (age === 62) { p.retired = true; p.events.push({ age, ko: '은퇴했다.', en: 'Retired.' }); }
    // income proxy
    const eduM = { university: 1.55, vocational: 1.22, highschool: 1.0, none: 0.68 }[p.eduLevel] || 0.7;
    p.income = age >= 18 ? Math.round(c.gdp * 0.72 * eduM * (p.retired ? 0.3 : 1) * (0.8 + p.stats.know / 200)) : 0;
    // happiness drift
    const tgt = 26 + c.happy * 4.2 + p.stats.health * 0.2 + (p.married ? 5 : 0) + (p.children > 0 ? 2 : 0);
    p.stats.happy = clamp(p.stats.happy + (clamp(tgt, 5, 96) - p.stats.happy) * 0.12 + rng.range(-1, 1), 0, 100);
    p.stats.rel = clamp(p.stats.rel + (p.married ? 0.1 : -0.15), 0, 100);
    p.stats.know = clamp(p.stats.know + (age < 18 ? 1.6 : 0.2), 0, 100);

    // death
    const h = hazardFor(p.country, p.gender, age <= 5 ? age - 1 : age, p.stats.health, p.talent);
    if (rng.chance(h)) {
      p.alive = false;
      p.deathAge = age;
      p.cause = pickCause(p.country, p.gender, age, {}, rng);
      p.events.push({ age, ko: `${age}세에 세상을 떠났다 (${CAUSES[p.cause].ko}).`, en: `Died at ${age} (${CAUSES[p.cause].en.toLowerCase()}).` });
      break;
    }
  }
  return p;
}

// ---- summary helpers ---------------------------------------------------------------
export function originStats(life) {
  if (!life.originCode || !BY_CODE[life.originCode]) return null;
  const c = BY_CODE[life.originCode];
  const lifeExp = life.gender === 'M' ? c.lifeM : c.lifeF;
  return { country: c, lifeExp, gdp: c.gdp, happy: c.happy, imr: c.imr };
}
export function thisStats(life) {
  const c = life.country;
  const lifeExp = life.gender === 'M' ? c.lifeM : c.lifeF;
  return { country: c, lifeExp, gdp: c.gdp, happy: c.happy, imr: c.imr };
}
