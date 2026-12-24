/* ---- hard zoom prevention: covers cases where viewport meta / CSS alone isn't enough on iOS Safari ---- */
['gesturestart','gesturechange','gestureend'].forEach(evt=>{
  document.addEventListener(evt, e => e.preventDefault());
});
document.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('touchmove', e => {
  if (e.touches && e.touches.length > 1) e.preventDefault();
}, { passive:false });
(function(){
  let lastTouchEnd = 0, lastX = 0, lastY = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    const t = e.changedTouches && e.changedTouches[0];
    const x = t ? t.clientX : 0, y = t ? t.clientY : 0;
    const dist = Math.hypot(x-lastX, y-lastY);
    if (now - lastTouchEnd <= 300 && dist < 30) e.preventDefault();
    lastTouchEnd = now; lastX = x; lastY = y;
  }, { passive:false });
})();

/* =========================================================
   인생 여권 - Life Simulator
   ========================================================= */

/* ---------------- SOUND ---------------- */
// synthesized via Web Audio API — no external audio files needed, no copyright concerns.
const Sound = (function(){
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function loadPref(){
    try{ muted = localStorage.getItem('lifesim_muted_v1') === '1'; }catch(e){ muted = false; }
  }
  loadPref();

  function ensureCtx(){
    if(!ctx){
      try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }
      catch(e){ return null; }
    }
    if(ctx.state==='suspended') ctx.resume();
    return ctx;
  }

  // one shared noise buffer (decaying white noise) reused for every percussive hit
  function getNoise(c){
    if(!noiseBuf){
      const dur = 0.35, len = Math.floor(c.sampleRate*dur);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for(let i=0;i<len;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/len, 1.6);
    }
    return noiseBuf;
  }
  function noiseHit(c, t0, dur, peak, filterFreq, filterType){
    const src = c.createBufferSource();
    src.buffer = getNoise(c);
    const filt = c.createBiquadFilter();
    filt.type = filterType || 'bandpass';
    filt.frequency.value = filterFreq || 1400;
    filt.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0+0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    src.connect(filt).connect(g).connect(c.destination);
    src.start(t0); src.stop(t0+dur+0.05);
  }
  // tone with an optional lowpass filter for a softer, rounder timbre than a raw oscillator
  function tone(c, freq, dur, type, peak, t0, lowpassFreq, detune){
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if(detune) osc.detune.setValueAtTime(detune, t0);
    let out = osc;
    if(lowpassFreq){
      const filt = c.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = lowpassFreq; filt.Q.value = 0.7;
      osc.connect(filt); out = filt;
    }
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0+0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    out.connect(gain).connect(c.destination);
    osc.start(t0); osc.stop(t0+dur+0.05);
  }

  // ---- SFX: each distinct in timbre so different actions feel different ----
  function click(){ // soft rounded UI tap
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    tone(c, 560, .06, 'triangle', .11, t0, 2200);
    noiseHit(c, t0, .02, .05, 3200, 'highpass');
  }
  function coin(){ // earning / buying — bright ascending chime
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    tone(c, 988,  .11, 'triangle', .14, t0);
    tone(c, 1318, .16, 'triangle', .13, t0+0.07);
    tone(c, 1976, .20, 'sine',     .06, t0+0.09);
  }
  function cashOut(){ // selling an asset — warmer "cha-ching"
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    tone(c, 660, .10, 'triangle', .13, t0, 3500);
    tone(c, 880, .18, 'triangle', .14, t0+0.05, 4200);
    noiseHit(c, t0+0.05, .05, .06, 6000, 'highpass');
  }
  function stampSlam(){ // punchy impact for the life-event stamp
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    tone(c, 150, .22, 'triangle', .20, t0, 500);
    noiseHit(c, t0, .14, .13, 900, 'lowpass');
  }
  function achievement(){ // 4-note major arpeggio + sparkle tail
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    [523.25,659.25,783.99,1046.50].forEach((f,i)=> tone(c, f, .16, 'triangle', .13, t0+i*0.09, 5200));
    tone(c, 1568, .30, 'sine', .05, t0+0.36);
  }
  function warn(){ // descending minor pair — bad news / diagnosis / critical health
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    tone(c, 330, .16, 'triangle', .13, t0, 2600);
    tone(c, 262, .26, 'triangle', .13, t0+0.14, 2200);
  }
  function death(){ // slow layered descending fade
    if(muted) return; const c = ensureCtx(); if(!c) return;
    const t0 = c.currentTime;
    tone(c, 220,    .55, 'sine', .12, t0);
    tone(c, 196,    .65, 'sine', .10, t0+0.35);
    tone(c, 164.81, 1.05,'sine', .09, t0+0.75);
    tone(c, 110,    1.40,'sine', .06, t0+0.90);
  }

  function setMuted(v){
    muted = v;
    try{ localStorage.setItem('lifesim_muted_v1', v?'1':'0'); }catch(e){}
  }
  function isMuted(){ return muted; }

  return { click, coin, cashOut, achievement, warn, death, stampSlam, setMuted, isMuted, ensureCtx };
})();
function toggleSound(){
  Sound.setMuted(!Sound.isMuted());
  updateSoundBtn();
}
function dismissTitleScreen(){
  Sound.ensureCtx();
  Sound.click();
  document.getElementById('titleScreen').classList.add('hide');
  document.getElementById('introScreen').classList.remove('hide');
}
function updateSoundBtn(){
  const btn = document.getElementById('soundToggleBtn');
  if(btn) btn.textContent = Sound.isMuted() ? '🔇' : '🔊';
}

let S = null; // game state
let chosenGender = '남';
let chosenTalent = '운동';

function selectGender(g){
  chosenGender = g;
  document.getElementById('genderM').classList.toggle('selected', g==='남');
  document.getElementById('genderF').classList.toggle('selected', g==='여');
}
function selectTalent(t){
  chosenTalent = t;
  document.querySelectorAll('.talent-btn').forEach(el=>{
    el.classList.toggle('selected', el.dataset.t===t);
  });
}

function rand(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }
function chance(p){ return Math.random() < p; }
function pick(arr){ return arr[rand(0,arr.length-1)]; }
function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }
function money(n){ return (n<0?'-':'') + Math.abs(Math.round(n)).toLocaleString() + '만원'; }

const SURNAMES = ['김','이','박','최','정','강','조','윤','장','임'];
const GIVEN_MALE = ['민준','도윤','시우','주원','예준','지호','현우','우진','준서','건우','성민','태윤','승현','재원','동현','민재','준혁','현준','도현','정우'];
const GIVEN_FEMALE = ['서윤','하윤','지안','서연','수아','유나','민서','채원','다은','소율','지우','예은','수빈','하은','지민','서현','예린','유진','나윤','채은'];
function randomGivenName(gender){
  const g = gender || (chance(0.5) ? '남' : '여');
  return g==='남' ? pick(GIVEN_MALE) : pick(GIVEN_FEMALE);
}
function randomName(gender){
  const g = gender || (chance(0.5) ? '남' : '여');
  return pick(SURNAMES) + randomGivenName(g);
}
// children take their father's surname: the player's own surname if the player is male,
// otherwise the spouse's surname (blind dates always pair the player with the opposite gender)
function fatherSurname(){
  if(S.gender==='남') return S.surname;
  if(S.relationship && S.relationship.gender==='남') return S.relationship.surname || S.relationship.name.charAt(0);
  return S.surname;
}

function ageEmoji(age, gender){
  if(age<1) return '👶';
  if(age<7) return gender==='남'?'👦':'👧';
  if(age<19) return gender==='남'?'🧑‍🎓':'👩‍🎓';
  if(age<40) return gender==='남'?'🧑':'👩';
  if(age<65) return gender==='남'?'👨':'👩';
  return gender==='남'?'👴':'👵';
}
function avatarStageKey(age){
  if(age<13) return 'child';
  if(age<19) return 'teen';
  if(age<30) return 'youth';
  if(age<50) return 'adult';
  if(age<65) return 'mid';
  return 'elder';
}
function renderAvatar(age, gender){
  const el = document.getElementById('avatar');
  if(!el) return;
  const key = (gender==='여'?'f':'m') + '-' + avatarStageKey(age);
  const emoji = ageEmoji(age, gender);
  if(el.dataset && el.dataset.faceKey === key){ return; }
  if(el.dataset) el.dataset.faceKey = key;
  const face = 'assets/art/face-' + key + '.webp';
  el.innerHTML = '<span class="avatar-emoji">' + emoji + '</span>' +
    '<img class="avatar-face" src="' + face + '" alt="" decoding="async" onerror="this.remove()">';
}
function stageLabel(age){
  if(age<1) return '영아기';
  if(age<7) return '유아기';
  if(age<13) return '초등학생';
  if(age<16) return '중학생';
  if(age<19) return '고등학생';
  if(age<25) return '청년기';
  if(age<40) return '성인기';
  if(age<65) return '중년기';
  return '노년기';
}

/* ---------------- INIT ---------------- */
function apMaxForAge(age){
  if(age<13) return 4;
  if(age<60) return 5;
  return 3;
}
const TALENT_BONUS = {
  '운동': {health:12, charm:4, smart:0, happy:2, flavor:'어릴 때부터 남다른 운동신경을 보이며 뛰어다녔다.'},
  '예술': {health:0, charm:9, smart:5, happy:2, flavor:'그림을 그리거나 노래를 부르며 예술적 감각을 키웠다.'},
  '학업': {health:0, charm:0, smart:14, happy:0, flavor:'또래보다 빨리 글을 읽고 숫자를 익혔다.'},
  '사교성': {health:0, charm:8, smart:0, happy:8, flavor:'항상 웃는 얼굴로 동네 친구들과 잘 어울렸다.'},
};

/* ---------------- BIRTH : 어디서 태어나는가 ---------------- */
let birthMode = 'random';   // 'random' = 실제 출생 통계, 'choose' = 직접 선택
let pendingBirth = null;
let pendingName = '';

function selectBirthMode(mode){
  birthMode = mode === 'choose' ? 'choose' : 'random';
  const r = document.getElementById('birthRandom'), c = document.getElementById('birthChoose');
  if(r) r.classList.toggle('selected', birthMode==='random');
  if(c) c.classList.toggle('selected', birthMode==='choose');
  const w = document.getElementById('birthPickWrap');
  if(w) w.classList.toggle('hide', birthMode!=='choose');
  updateBirthPreview();
  Sound.click();
}
function updateBirthPreview(){
  const el = document.getElementById('birthPreview');
  if(!el) return;
  if(birthMode==='choose'){
    const sel = document.getElementById('birthCountrySelect');
    const c = COUNTRY_BY_CODE[sel && sel.value];
    el.innerHTML = c ? `📍 <b>${flagOf(c.code)} ${c.ko}</b> · 기대수명 ${Math.round((c.lifeM+c.lifeF)/2)}세 · 1인당 소득 $${Math.round(c.gdp).toLocaleString()} · 도시화 ${Math.round(c.urb)}%` : '';
  } else {
    el.innerHTML = '🎲 지금 이 순간 태어나는 아기들의 <b>실제 출생 비율</b>로 출생 국가·도시·가정 형편이 정해져요.';
  }
}
function initBirthPicker(){
  const sel = document.getElementById('birthCountrySelect');
  if(!sel) return;
  const list = COUNTRIES.filter(c=>c.code!=='ROW').slice().sort((a,b)=> a.code==='KOR' ? -1 : b.code==='KOR' ? 1 : a.ko.localeCompare(b.ko, 'ko'));
  sel.innerHTML = list.map(c=>`<option value="${c.code}">${flagOf(c.code)} ${c.ko}</option>`).join('');
  sel.value = 'KOR';
  sel.onchange = () => { updateBirthPreview(); Sound.click(); };
  updateBirthPreview();
  const mv = document.getElementById('birthMap');
  if(mv) drawBirthMap(mv, drawBirthOrigin({mode:'choose', code:'KOR'}));
}

function startGame(){
  Sound.ensureCtx(); Sound.click();
  const sel = document.getElementById('birthCountrySelect');
  pendingBirth = drawBirthOrigin({ mode: birthMode, code: sel ? sel.value : 'KOR' });
  showBirthReveal(pendingBirth);
}

function showBirthReveal(b){
  const nm = document.getElementById('nameInput').value.trim() || randomName(chosenGender);
  pendingName = nm;
  document.getElementById('birthFlag').textContent = b.flag;
  document.getElementById('birthCountry').textContent = b.ko;
  document.getElementById('birthCity').textContent = b.city.ko + (b.urban ? ' · 도시' : ' · 시골');
  document.getElementById('birthKicker').textContent = nm + '의 첫 번째 여권 도장';
  const w = birthWealth(b.wealth.tier);
  document.getElementById('birthFacts').innerHTML = `
    <div class="bf-row"><span>가정 형편</span><b>${w.icon} ${w.ko}</b></div>
    <div class="bf-desc">${w.desc}</div>
    <div class="bf-grid">
      <div><small>기대수명</small><b>${Math.round(b.lifeExp)}세</b></div>
      <div><small>1인당 소득</small><b>$${Math.round(b.gdp).toLocaleString()}</b></div>
      <div><small>출생 비중</small><b>${b.birthShare.toFixed(1)}% · ${b.birthRank}위</b></div>
    </div>`;
  document.getElementById('birthNote').textContent = `전 세계 출생아의 ${b.birthShare.toFixed(1)}%가 이 나라에서 태어나요.`;
  const mapCv = document.getElementById('birthMap');
  if(mapCv){ mapCv.style.width = '100%'; drawBirthMap(mapCv, b); requestAnimationFrame(()=>drawBirthMap(mapCv, b)); }
  document.getElementById('introScreen').classList.add('hide');
  document.getElementById('birthScreen').classList.remove('hide');
  Sound.coin();
  if(window.LifeFX && window.LifeFX.onBirthReveal) window.LifeFX.onBirthReveal(b);
}

function enterLifeWithBirth(){
  Sound.click();
  document.getElementById('birthScreen').classList.add('hide');
  beginLife(pendingBirth);
}

function beginLife(b){
  Sound.ensureCtx();
  const nm = pendingName || document.getElementById('nameInput').value.trim() || randomName(chosenGender);
  const tb = TALENT_BONUS[chosenTalent];
  const bonus = b ? birthStartBonus(b) : { health:0, happy:0, smart:0, charm:0, money: rand(0,200) };
  const wInfo = b ? birthWealth(b.wealth.tier) : null;
  S = {
    name: nm,
    surname: nm.charAt(0) || pick(SURNAMES),
    gender: chosenGender,
    age: 0,
    birth: b || null,
    stats: {
      health: clamp(78 + tb.health + bonus.health, 20, 100),
      happy: clamp(74 + tb.happy + bonus.happy, 20, 100),
      charm: rand(30,45) + tb.charm,
      smart: clamp(rand(30,45) + tb.smart + bonus.smart, 15, 100),
    },
    money: bonus.money,
    job: null,
    relationship: null, // {name, gender, affection, stage:'dating'|'married', yearsTogether}
    kids: [],
    pet: null,
    business: null, // {type, level, invested}
    assets: { realEstate: [], cars: [], stocks: [], collectibles: [] },
    log: [],
    alive: true,
    talent: chosenTalent,
    endingsUnlocked: [],
    ap: 0,
    apMax: 0,
    lastCheckup: -99,
    diseaseRisk: 0,
    illness: null, // {name, treating, yearsWithIllness, hadSideEffect}
    criticalWarned: false,
    causeOfDeath: null,
    achievements: [],       // unlocked achievement ids
    unseenAchievements: [], // ids unlocked since the achievements list was last opened (drives the badge count)
    wasBroke: false,        // used by the "인생역전" achievement
    activeChains: [],       // in-progress story chains: {id, step, dueAge}
    completedChains: 0,     // finished story chains count (used by an achievement)
    curedIllnessCount: 0,   // used by an achievement
  };
  document.getElementById('introScreen').classList.add('hide');
  document.getElementById('header').style.display='block';
  document.getElementById('stageWindow').style.display='block';
  document.getElementById('logFeed').style.display='block';
  document.getElementById('actionDock').style.display='block';

  // ---- birthplace & infancy montage: skip ages 0-7 instantly so the game starts at age 8 ----
  if(b){
    addLog(`🌍 ${b.flag} ${b.ko} · ${b.city.ko}에서 태어났다.`, 'milestone');
    addLog(`${wInfo.icon} 가정 형편: ${wInfo.ko} — ${wInfo.desc}`, 'event');
    addLog(`🎒 출생지와 가정 형편에 따른 첫 저축 ${money(bonus.money)}을 가지고 인생을 시작한다.`, 'money');
  }
  addLog('📔 '+S.name+'('+(S.gender==='남'?'남':'여')+')이 태어났다.', 'milestone');
  S.age = 1;
  addLog('부모님의 사랑을 받으며 무럭무럭 자랐다.', 'event');
  S.age = 3;
  addLog(tb.flavor, 'event');
  S.age = 7;
  addLog('말을 배우고 걷기 시작하더니 어느새 학교에 갈 나이가 되었다.', 'event');
  S.age = 8;
  S.apMax = apMaxForAge(S.age);
  S.ap = S.apMax;
  addLog('🎒 초등학교에 입학했다! 이제부터 본격적인 인생이 시작된다.', 'milestone');
  render();
  if(b) stampEvent('BORN', `${b.flag} ${b.ko} · ${b.city.ko}`, 'baby', b.flag);
  if(window.LifeFX && window.LifeFX.onLifeBegin) window.LifeFX.onLifeBegin(S);
}

/* ---------------- ACTION POINTS ---------------- */
function useAP(){
  if(S.ap<=0){
    toast('⚡ 행동력이 없어요! "다음 해로 넘어가기"를 눌러주세요.');
    return false;
  }
  S.ap--;
  return true;
}
function toast(msg){
  const t = document.getElementById('toastBox');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(()=>t.classList.remove('show'), 1800);
}
function netWorth(){
  const re = S.assets.realEstate.reduce((a,r)=>a+r.value,0);
  const cr = S.assets.cars.reduce((a,c)=>a+c.value,0);
  const st = S.assets.stocks.reduce((a,s)=>a+s.value,0);
  const co = S.assets.collectibles.reduce((a,c)=>a+c.value,0);
  return S.money + re + cr + st + co;
}

/* ---------------- RENDER ---------------- */
function render(){
  checkAchievements();
  const headerEl = document.getElementById('header');
  headerEl.classList.remove('stage-child','stage-youth','stage-adult','stage-elder');
  headerEl.classList.add(S.age<13?'stage-child':S.age<25?'stage-youth':S.age<60?'stage-adult':'stage-elder');
  renderAvatar(S.age, S.gender);
  document.getElementById('nameLabel').textContent = S.name;
  let subtext = stageLabel(S.age);
  if(S.job) subtext += ' · ' + S.job.title;
  if(S.relationship && S.relationship.stage==='married') subtext += ' · 기혼';
  else if(S.relationship && S.relationship.stage==='dating') subtext += ' · 연애중';
  if(S.business) subtext += ' · ' + S.business.type + ' 사장';
  if(S.illness) subtext += ' · 🏥 ' + S.illness.name + ' 투병중';
  document.getElementById('subLabel').textContent = subtext;
  const blEl = document.getElementById('birthLabel');
  if(blEl && S.birth) blEl.textContent = `🌍 ${S.birth.flag} ${S.birth.ko} · ${S.birth.city.ko}`;
  document.getElementById('ageBadge').innerHTML = S.age + '<small>세</small>';
  document.getElementById('moneyLabel').textContent = money(S.money);
  document.getElementById('netWorthLabel').textContent = money(netWorth());
  document.getElementById('apCount').textContent = S.ap + '/' + S.apMax;
  document.getElementById('apPips').textContent = Array.from({length:S.apMax}).map((_,i)=> i<S.ap? '⚡':'·').join('');
  document.getElementById('apRowBox').classList.toggle('empty', S.ap<=0);

  const statDefs = [
    {k:'health', lbl:'건강', color:'#e0736b'},
    {k:'happy', lbl:'행복', color:'#e8c95f'},
    {k:'charm', lbl:'매력', color:'#e08fc0'},
    {k:'smart', lbl:'지능', color:'#7fb2e0'},
  ];
  document.getElementById('statRow').innerHTML = statDefs.map(d=>{
    const v = clamp(S.stats[d.k],0,100);
    return `<div class="stat-chip"><div class="lbl">${d.lbl}</div>
      <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${v}%; background:${d.color};"></div></div></div>`;
  }).join('');

  // enable/disable dock buttons contextually (all always openable; content adapts inside)
  if(window.LifeFX && window.LifeFX.onRender) window.LifeFX.onRender(S);
  // 헤더 높이가 스탯/자산 줄에 따라 바뀌므로 렌더 후 업적 토스트 위치를 다시 맞춘다.
  positionAchToastWrap();
}

function addLog(text, cls, delta){
  S.log.push({age:S.age, text, cls, delta});
  const feed = document.getElementById('logFeed');
  const div = document.createElement('div');
  div.className = 'entry ' + (cls||'');
  let deltaHtml = '';
  if(delta){
    deltaHtml = '<div class="delta">' + Object.entries(delta).map(([k,v])=>{
      if(v===0) return '';
      const sign = v>0?'+':'';
      const nm = {health:'건강',happy:'행복',charm:'매력',smart:'지능',money:'돈'}[k]||k;
      return `<span>${nm} ${sign}${k==='money'?money(v).replace('-',''):v}</span>`;
    }).join('') + '</div>';
  }
  // Phaser 캔버스가 메인 무대를 그리므로, 옛 DOM 방·캐릭터 일러스트(illus-card)는 로그에 넣지 않는다.
  div.innerHTML = `<div class="age-tag">만 ${S.age}세</div><div class="txt">${text}</div>${deltaHtml}`;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}

/* ---------------- ILLUSTRATION SYSTEM : pixel-art isometric diorama ---------------- */
// wide 200x100 stage so the room+character never get squashed (uses "slice" instead of stretching)
const FLOOR_L = '#caa06a', FLOOR_R = '#b78c54', TRIM_C = '#f0e2c0';

function isoRoom(t){
  let planksL='', planksR='', fanL='', fanR='';
  for(let i=1;i<5;i++) planksL += `<line x1="0" y1="${i*9}" x2="90" y2="${i*9}" stroke="#00000018" stroke-width="1.1"/>`;
  for(let i=1;i<8;i++){ const x=90+i*13.7; planksR += `<line x1="${x}" y1="0" x2="${x}" y2="46" stroke="#00000018" stroke-width="1.1"/>`; }
  for(let i=0;i<=5;i++) fanL += `<line x1="90" y1="47" x2="${i*18}" y2="100" stroke="#00000010" stroke-width="1"/>`;
  for(let i=0;i<=6;i++) fanR += `<line x1="90" y1="47" x2="${112+i*16}" y2="100" stroke="#00000010" stroke-width="1"/>`;
  return `
    <rect x="0" y="0" width="90" height="46" fill="${t.wallL}"/>
    <rect x="90" y="0" width="110" height="46" fill="${t.wallR}"/>
    <rect x="88" y="0" width="2" height="46" fill="#00000022"/>
    ${planksL}${planksR}
    <rect x="0" y="43" width="200" height="4" fill="${TRIM_C}"/>
    <polygon points="0,47 90,47 64,100 0,100" fill="${FLOOR_L}"/>
    <polygon points="90,47 200,47 200,100 116,100" fill="${FLOOR_R}"/>
    <g opacity="0.5">${fanL}${fanR}</g>
    <ellipse cx="100" cy="88" rx="34" ry="8" fill="${t.rug}" opacity="0.5"/>
    <polygon points="150,0 200,0 178,60 140,60" fill="#ffffff" opacity="0.10" class="px-lightshaft"/>
    <circle class="px-mote px-mote-a" cx="152" cy="16" r="1.1" fill="#fff" opacity="0.7"/>
    <circle class="px-mote px-mote-b" cx="168" cy="28" r="0.8" fill="#fff" opacity="0.55"/>
    <circle class="px-mote px-mote-c" cx="160" cy="8" r="0.7" fill="#fff" opacity="0.6"/>
  `;
}
function pixelPerson(outfit, pose, gender, xPos){
  const skin='#f2c49b', hair='#3a2c22', x = xPos!==undefined ? xPos : 100;
  pose = pose || 'idle';
  gender = gender || '남';
  const isF = gender === '여';
  let arms, face='', extra='';
  if(pose==='active'){
    arms = `
      <rect x="${x-15}" y="59" width="4" height="12" rx="1.5" fill="${outfit}" transform="rotate(-30 ${x-13} 65)"/>
      <rect x="${x+11}" y="59" width="4" height="12" rx="1.5" fill="${outfit}" transform="rotate(30 ${x+13} 65)"/>`;
    extra = `<circle cx="${x-12}" cy="55" r="1.6" fill="#7fc8f0"/><circle cx="${x+13}" cy="52" r="1.3" fill="#7fc8f0"/>`;
  } else if(pose==='study'){
    arms = `
      <rect x="${x-14}" y="74" width="11" height="4" rx="1.5" fill="${outfit}"/>
      <rect x="${x+3}" y="74" width="11" height="4" rx="1.5" fill="${outfit}"/>`;
    extra = `<rect x="${x-8}" y="71" width="16" height="6" rx="1" fill="#fdf8ec" stroke="#00000022" stroke-width="0.8"/><line x1="${x}" y1="71" x2="${x}" y2="77" stroke="#00000022" stroke-width="0.8"/>`;
  } else {
    arms = `
      <rect x="${x-11}" y="70" width="4" height="11" rx="1.5" fill="${outfit}"/>
      <rect x="${x+7}" y="70" width="4" height="11" rx="1.5" fill="${outfit}"/>`;
  }
  if(pose==='sleep'){
    face = `<rect x="${x-3.5}" y="64" width="3" height="1.3" fill="#2b2118"/><rect x="${x+0.5}" y="64" width="3" height="1.3" fill="#2b2118"/>`;
    extra += `<text x="${x+9}" y="54" font-size="9" fill="#7a6a55" font-family="'Galmuri9',sans-serif">Zzz</text>`;
  } else {
    face = `<rect x="${x-3}" y="63" width="2" height="2" fill="#2b2118"/><rect x="${x+1}" y="63" width="2" height="2" fill="#2b2118"/>`;
    if(isF) face += `<rect x="${x-2.2}" y="66.5" width="4.4" height="1" rx="0.5" fill="#c1443d" opacity="0.6"/>`;
  }
  // hair: longer side locks for women (reads clearly at a glance), short sideburns for men
  const hairSide = isF
    ? `<rect x="${x-7.5}" y="59" width="3" height="13" rx="1.2" fill="${hair}"/><rect x="${x+4.5}" y="59" width="3" height="13" rx="1.2" fill="${hair}"/>`
    : `<rect x="${x-7}" y="59" width="3" height="4" fill="${hair}"/><rect x="${x+4}" y="59" width="3" height="4" fill="${hair}"/>`;
  // torso: skirt flare for women, straight rectangle for men
  const torso = isF
    ? `<rect x="${x-8}" y="69" width="16" height="11" rx="2" fill="${outfit}"/><polygon points="${x-9},78 ${x+9},78 ${x+12},85 ${x-12},85" fill="${outfit}"/>`
    : `<rect x="${x-8}" y="69" width="16" height="15" rx="2" fill="${outfit}"/>`;
  const bobClass = pose==='sleep' ? 'px-breathe' : (pose==='active' ? '' : 'px-bob');
  const blink = pose!=='sleep' ? `<rect class="px-blink" x="${x-6}" y="62.6" width="12" height="2" fill="${skin}" opacity="0"/>` : '';
  return `
    <g class="${bobClass}">
    <rect x="${x-8}" y="83" width="6" height="9" fill="#3a3229"/>
    <rect x="${x+2}" y="83" width="6" height="9" fill="#3a3229"/>
    ${arms}
    ${torso}
    <rect x="${x-6}" y="59" width="12" height="11" rx="2" fill="${skin}"/>
    ${face}
    ${blink}
    <rect x="${x-7}" y="56" width="14" height="5" rx="2" fill="${hair}"/>
    ${hairSide}
    ${extra}
    </g>
  `;
}
/* ---- room props : give each scene something to look at besides the character ---- */
const PX_INK = '#2b2118';
function propDesk(x,c){ return `
  <rect x="${x-15}" y="71" width="30" height="15" rx="1" fill="#7a5c36"/>
  <rect x="${x-15}" y="69" width="30" height="3" fill="#8d6b40"/>
  <rect x="${x-7}" y="57" width="14" height="11" rx="1" fill="#3a3f47"/>
  <rect x="${x-5}" y="59" width="10" height="7" fill="${c}"/>
  <rect x="${x-2}" y="68" width="4" height="3" fill="#3a3f47"/>`; }
function propBed(x){ return `
  <rect x="${x-17}" y="70" width="34" height="17" rx="2" fill="#ffffff" stroke="#c7d3da" stroke-width="1.2"/>
  <rect x="${x-17}" y="67" width="11" height="6" rx="2" fill="#e8eef2" stroke="#c7d3da" stroke-width="1"/>
  <rect x="${x+2}" y="72" width="11" height="3" fill="#e2413a" opacity=".85"/>`; }
function propGift(x,c){ return `
  <rect x="${x-10}" y="74" width="20" height="14" fill="${c}"/>
  <rect x="${x-10}" y="79" width="20" height="4" fill="#ffffffaa"/>
  <rect x="${x-2}" y="74" width="4" height="14" fill="#ffffffaa"/>
  <path d="M${x-6} 74 Q${x} 63 ${x+6} 74" stroke="#ffffffcc" stroke-width="3" fill="none"/>`; }
function propTomb(x){ return `
  <ellipse cx="${x}" cy="88" rx="15" ry="4" fill="#00000022"/>
  <path d="M${x-11} 88 L${x-11} 73 Q${x-11} 62 ${x} 62 Q${x+11} 62 ${x+11} 73 L${x+11} 88 Z" fill="#c3c3ca" stroke="#7d7d86" stroke-width="1.4"/>
  <rect x="${x-1.6}" y="70" width="3.2" height="11" fill="#8f8f97"/>
  <rect x="${x-6}" y="74" width="12" height="3.2" fill="#8f8f97"/>`; }
function propHearts(x,c){ return `
  <path d="M${x-16} 68 q-6 -7 0 -12 q6 -4 9 2 q3 -6 9 -2 q6 5 0 12 q-5 5 -9 9 q-4 -4 -9 -9Z" fill="${c}" opacity=".9"/>
  <path d="M${x+8} 76 q-3.5 -4.5 0 -7 q3.5 -3 5.5 1 q2 -4 5.5 -1 q3.5 2.5 0 7 q-2.7 3 -5.5 5.5 q-2.8 -2.5 -5.5 -5.5Z" fill="${c}" opacity=".7"/>`; }
function propCouch(x,c){ return `
  <rect x="${x-17}" y="74" width="34" height="13" rx="3" fill="${c}"/>
  <rect x="${x-17}" y="65" width="9" height="11" rx="2" fill="${c}"/>
  <rect x="${x+8}" y="65" width="9" height="11" rx="2" fill="${c}"/>`; }
function propCar(x,c){ return `
  <rect x="${x-19}" y="74" width="38" height="11" rx="3" fill="${c}"/>
  <rect x="${x-12}" y="65" width="24" height="11" rx="3" fill="${c}"/>
  <rect x="${x-9}" y="68" width="8" height="6" fill="#cdeaf5"/>
  <rect x="${x+2}" y="68" width="8" height="6" fill="#cdeaf5"/>
  <circle cx="${x-11}" cy="87" r="4.5" fill="#2b2118"/>
  <circle cx="${x+11}" cy="87" r="4.5" fill="#2b2118"/>`; }
function propDoghouse(x,c){ return `
  <polygon points="${x-15},74 ${x},59 ${x+15},74" fill="#8a4a2a"/>
  <rect x="${x-13}" y="74" width="26" height="13" fill="${c}"/>
  <rect x="${x-5}" y="78" width="10" height="9" fill="#2b2118"/>`; }
function propCloud(x,c){ return `
  <ellipse cx="${x}" cy="62" rx="17" ry="8" fill="#fff" opacity="0.92"/>
  <ellipse cx="${x-9}" cy="66" rx="10" ry="6" fill="#fff" opacity="0.85"/>
  <line x1="${x-9}" y1="74" x2="${x-11}" y2="85" stroke="${c}" stroke-width="2.2"/>
  <line x1="${x}" y1="74" x2="${x-2}" y2="85" stroke="${c}" stroke-width="2.2"/>
  <line x1="${x+9}" y1="74" x2="${x+7}" y2="85" stroke="${c}" stroke-width="2.2"/>`; }
function propTrophy(x,c){ return `
  <rect x="${x-6}" y="83" width="12" height="4" fill="#7a5c36"/>
  <rect x="${x-3}" y="79" width="6" height="6" fill="${c}" stroke="#00000030" stroke-width="1"/>
  <rect x="${x-9}" y="68" width="18" height="12" rx="2" fill="${c}" stroke="#00000030" stroke-width="1.2"/>
  <rect x="${x-13}" y="70" width="5" height="6" rx="2" fill="${c}" stroke="#00000030" stroke-width="1"/>
  <rect x="${x+8}" y="70" width="5" height="6" rx="2" fill="${c}" stroke="#00000030" stroke-width="1"/>
  <rect x="${x-4}" y="71" width="8" height="3" fill="#ffffff55"/>`; }
function propDice(x,c){ return `
  <rect x="${x-12}" y="73" width="17" height="17" rx="2" fill="#fff" stroke="${PX_INK}" stroke-width="1.5"/>
  <circle cx="${x-6}" cy="78" r="1.4" fill="${PX_INK}"/><circle cx="${x-3.5}" cy="81.5" r="1.4" fill="${PX_INK}"/><circle cx="${x-1}" cy="85" r="1.4" fill="${PX_INK}"/>
  <rect x="${x+6}" y="66" width="15" height="15" rx="2" fill="${c}" stroke="${PX_INK}" stroke-width="1.5"/>`; }
function propWarning(x,c){ return `
  <polygon points="${x},61 ${x-15},87 ${x+15},87" fill="${c}" stroke="${PX_INK}" stroke-width="1.5"/>
  <rect x="${x-1.6}" y="70" width="3.2" height="10" fill="${PX_INK}"/>
  <rect x="${x-1.6}" y="82" width="3.2" height="3.2" fill="${PX_INK}"/>`; }
function propShop(x,c){ return `
  <rect x="${x-17}" y="74" width="34" height="13" fill="${c}"/>
  <rect x="${x-19}" y="65" width="38" height="9" fill="#e2413a" opacity="0.85"/>
  <rect x="${x-19}" y="65" width="6.3" height="9" fill="#fff" opacity="0.9"/>
  <rect x="${x-6.3}" y="65" width="6.3" height="9" fill="#fff" opacity="0.9"/>
  <rect x="${x+6.3}" y="65" width="6.3" height="9" fill="#fff" opacity="0.9"/>`; }
function propHouse(x,c){ return `
  <rect x="${x-15}" y="74" width="30" height="14" fill="${c}"/>
  <polygon points="${x-17},74 ${x},60 ${x+17},74" fill="#8a4a2a"/>
  <rect x="${x-4}" y="80" width="8" height="8" fill="#3a2c22"/>`; }
function propCoins(x,c){ return `
  <ellipse cx="${x-7}" cy="86" rx="10" ry="4" fill="${c}"/><ellipse cx="${x-7}" cy="82" rx="10" ry="4" fill="${c}"/><ellipse cx="${x-7}" cy="78" rx="10" ry="4" fill="${c}"/>
  <ellipse cx="${x+9}" cy="88" rx="7.5" ry="3.4" fill="${c}"/><ellipse cx="${x+9}" cy="84.5" rx="7.5" ry="3.4" fill="${c}"/>`; }
function propDumbbell(x,c){ return `
  <rect x="${x-12}" y="76" width="7" height="12" rx="1.5" fill="${c}"/>
  <rect x="${x+5}" y="76" width="7" height="12" rx="1.5" fill="${c}"/>
  <rect x="${x-5}" y="79.5" width="10" height="5" fill="${PX_INK}"/>
  <rect x="${x-16}" y="86" width="32" height="3" fill="#00000022"/>`; }
function propBook(x,c){ return `
  <rect x="${x-13}" y="80" width="26" height="6" rx="1" fill="${c}"/>
  <rect x="${x-10}" y="73" width="22" height="6" rx="1" fill="#e2413a" opacity="0.85"/>
  <rect x="${x-8}" y="66" width="18" height="6" rx="1" fill="#4C7A52" opacity="0.85"/>`; }
function propGamepad(x,c){ return `
  <rect x="${x-16}" y="76" width="32" height="12" rx="6" fill="${c}"/>
  <rect x="${x-11}" y="79" width="2.4" height="6" fill="#2b2118"/><rect x="${x-13.2}" y="80.8" width="6" height="2.4" fill="#2b2118"/>
  <circle cx="${x+8}" cy="80" r="1.8" fill="#2b2118"/><circle cx="${x+13}" cy="83" r="1.8" fill="#2b2118"/>`; }
function propPillow(x,c){ return `
  <rect x="${x-18}" y="78" width="36" height="10" rx="4" fill="#ffffff" stroke="#dcd3bf" stroke-width="1"/>
  <rect x="${x-13}" y="68" width="26" height="12" rx="5" fill="${c}"/>`; }
function propMirror(x,c){ return `
  <ellipse cx="${x}" cy="74" rx="11" ry="14" fill="#dbe8ef" stroke="${c}" stroke-width="3"/>
  <rect x="${x-2}" y="87" width="4" height="6" fill="${c}"/>
  <ellipse cx="${x-3}" cy="70" rx="3" ry="5" fill="#ffffff88"/>`; }
function propCouchTalk(x,c){ return `
  <rect x="${x-17}" y="76" width="30" height="11" rx="3" fill="${c}"/>
  <rect x="${x-17}" y="68" width="8" height="10" rx="2" fill="${c}"/>
  <path d="M${x+10} 62 q10 -2 9 8 q-1 7 -8 6 l-3 4 l0.5 -4.5 q-6 -2 -5 -8 q1 -6 6.5 -5.5Z" fill="#fff" stroke="#00000022" stroke-width="1"/>
  <circle cx="${x+13}" cy="68" r="1" fill="${PX_INK}"/><circle cx="${x+16}" cy="68" r="1" fill="${PX_INK}"/><circle cx="${x+19}" cy="68" r="1" fill="${PX_INK}"/>`; }
function propEasel(x,c){ return `
  <rect x="${x-2}" y="62" width="3" height="26" fill="#8d6b40"/>
  <rect x="${x-13}" y="62" width="22" height="16" rx="1" fill="#fff" stroke="#8d6b40" stroke-width="2"/>
  <path d="M${x-9} 76 l4 -8 l3 5 l3 -4 l3 7 Z" fill="${c}" opacity="0.8"/>`; }
function propSuitcase(x,c){ return `
  <rect x="${x-14}" y="72" width="28" height="18" rx="3" fill="${c}"/>
  <rect x="${x-6}" y="67" width="12" height="7" rx="2" fill="none" stroke="${c}" stroke-width="3"/>
  <rect x="${x-14}" y="80" width="28" height="3" fill="#ffffff33"/>`; }
function propBalloons(x,c){ return `
  <ellipse cx="${x-9}" cy="68" rx="7" ry="9" fill="${c}"/><line x1="${x-9}" y1="77" x2="${x-9}" y2="88" stroke="#8d6b40" stroke-width="1"/>
  <ellipse cx="${x+7}" cy="63" rx="6.5" ry="8.5" fill="#e8c23a"/><line x1="${x+7}" y1="71.5" x2="${x+7}" y2="88" stroke="#8d6b40" stroke-width="1"/>
  <ellipse cx="${x}" cy="72" rx="6" ry="8" fill="#7fc8a0"/><line x1="${x}" y1="80" x2="${x}" y2="88" stroke="#8d6b40" stroke-width="1"/>`; }
const PROP_FN = {
  weather:propCloud, money:propCoins, health:propBed, work:propDesk, social:propCouch,
  danger:propWarning, love:propHearts, family:propGift, business:propShop, property:propHouse,
  car:propCar, pet:propDoghouse, baby:propGift, wedding:propHearts, death:propTomb,
  diagnosis:propBed, promotion:propTrophy, lottery:propDice, danger2:propWarning, generic:propCouch,
  study:propBook, exercise:propDumbbell, game:propGamepad, rest:propPillow, selfcare:propMirror,
  counsel:propCouchTalk, hobby:propEasel, trip:propSuitcase, party:propBalloons, parttime:propShop,
};
// which pose the little pixel character strikes for a given scene category
const POSE_FOR_CAT = {
  exercise:'active', trip:'active', party:'active',
  study:'study',
  rest:'sleep',
};
const ILLUS_THEME = {
  weather:   {wallL:'#cfe8f7', wallR:'#a9d2e8', rug:'#8fc4e0', outfit:'#4C7799', prop:'#4C7799'},
  money:     {wallL:'#fff3c4', wallR:'#ffe485', rug:'#ffdd75', outfit:'#a5760a', prop:'#e8b93a'},
  health:    {wallL:'#ffe1e1', wallR:'#ffc4c4', rug:'#ff9d9d', outfit:'#c1443d', prop:'#c1443d'},
  work:      {wallL:'#e8e0cf', wallR:'#d8cdb0', rug:'#c2b394', outfit:'#5c4d33', prop:'#8fc1e0'},
  social:    {wallL:'#ffe4f0', wallR:'#ffcfe4', rug:'#ffb3d6', outfit:'#c25b8a', prop:'#e8a4c4'},
  danger:    {wallL:'#4a3a3a', wallR:'#3a2c2c', rug:'#6e2626', outfit:'#e0796c', prop:'#e8c23a'},
  love:      {wallL:'#ffd9e0', wallR:'#ffc2cf', rug:'#ff9fb3', outfit:'#c1443d', prop:'#e0576b'},
  family:    {wallL:'#fff0d9', wallR:'#ffe4bd', rug:'#ffd9a0', outfit:'#b5762a', prop:'#e8a94a'},
  business:  {wallL:'#e8f5e0', wallR:'#d3ecc4', rug:'#b7e0a0', outfit:'#4C7A52', prop:'#4C7A52'},
  property:  {wallL:'#e6ecf7', wallR:'#d0dbf0', rug:'#b7c8ea', outfit:'#4a5f8f', prop:'#7b93c2'},
  car:       {wallL:'#e0f0f7', wallR:'#c8e6f0', rug:'#a8d8ea', outfit:'#2f6f8f', prop:'#3f8fae'},
  pet:       {wallL:'#f5ecd9', wallR:'#ecdcb8', rug:'#e0c98a', outfit:'#8a6a2a', prop:'#c98a4a'},
  baby:      {wallL:'#fff5f0', wallR:'#ffe6da', rug:'#ffd9c2', outfit:'#d98a5f', prop:'#e89a6a'},
  wedding:   {wallL:'#fff0f5', wallR:'#ffe0ea', rug:'#ffd0e0', outfit:'#c1443d', prop:'#e0576b'},
  death:     {wallL:'#e8e8ec', wallR:'#d0d0d8', rug:'#b8b8c2', outfit:'#6b6b76', prop:'#9a9aa2'},
  diagnosis: {wallL:'#e0f0ff', wallR:'#c2e0ff', rug:'#a0c8f0', outfit:'#2f6f9f', prop:'#2f6f9f'},
  promotion: {wallL:'#fff8e0', wallR:'#ffedb8', rug:'#ffe08a', outfit:'#b5860a', prop:'#e8b93a'},
  lottery:   {wallL:'#fff0fa', wallR:'#ffdcf5', rug:'#f0c0ff', outfit:'#9a3fa0', prop:'#c65fd8'},
  danger2:   {wallL:'#efe4cf', wallR:'#e0cba0', rug:'#d8a25a', outfit:'#8a4a1a', prop:'#e8b93a'},
  generic:   {wallL:'#f0ece0', wallR:'#e0dac8', rug:'#d9d0b8', outfit:'#8a7d5f', prop:'#6b7f8a'},
  study:     {wallL:'#e6f0e8', wallR:'#d2e4d6', rug:'#b9d9c2', outfit:'#3a5f4d', prop:'#4C7A52'},
  exercise:  {wallL:'#e0f2ea', wallR:'#c5e6d8', rug:'#9fd6bd', outfit:'#2f7a5c', prop:'#e8583d'},
  game:      {wallL:'#eae0f7', wallR:'#d6c4ec', rug:'#c2a8e0', outfit:'#6a4a9a', prop:'#8a5fc2'},
  rest:      {wallL:'#e8ecf5', wallR:'#d4dcee', rug:'#c5cee6', outfit:'#5a6a8a', prop:'#8fa0c2'},
  selfcare:  {wallL:'#fdeaf2', wallR:'#fad3e6', rug:'#f0b8d8', outfit:'#a8477a', prop:'#e0a4c4'},
  counsel:   {wallL:'#eef2fb', wallR:'#dbe3f5', rug:'#c9d6ee', outfit:'#4a5f8f', prop:'#8fa8d8'},
  hobby:     {wallL:'#fff4e0', wallR:'#ffe6bd', rug:'#f5cf94', outfit:'#a85f2a', prop:'#e0576b'},
  trip:      {wallL:'#dff0f7', wallR:'#bfe2ef', rug:'#9dcfe4', outfit:'#2f7f9f', prop:'#3f8fae'},
  party:     {wallL:'#fff0e0', wallR:'#ffdcb8', rug:'#ffc98a', outfit:'#c2586a', prop:'#e05a7a'},
};
// scenes where a second character (friend / date / spouse) should appear alongside the player
const PAIR_CATS = {love:'opposite', wedding:'opposite', social:'random'};
function illustrationCard(category, emoji, size){
  const t = ILLUS_THEME[category] || ILLUS_THEME.generic;
  const propFn = PROP_FN[category] || propCouch;
  const pose = POSE_FOR_CAT[category] || 'idle';
  const sizeClass = size==='log' ? ' log' : (size ? ' small' : '');
  const mainGender = (typeof S !== 'undefined' && S && S.gender) || '남';
  let peopleSvg;
  if(PAIR_CATS[category]){
    let compGender;
    if(PAIR_CATS[category]==='opposite') compGender = mainGender==='남' ? '여' : '남';
    else compGender = chance(0.5) ? '남' : '여';
    const compOutfit = category==='social' ? '#4C7A52' : (mainGender==='남' ? '#c25b8a' : '#3a5f8f');
    peopleSvg = pixelPerson(t.outfit, pose, mainGender, 82) + pixelPerson(compOutfit, 'idle', compGender, 126);
  } else {
    peopleSvg = pixelPerson(t.outfit, pose, mainGender, 100);
  }
  return `<div class="illus-card${sizeClass}">
    <svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" class="illus-svg" shape-rendering="crispEdges">${isoRoom(t)}${propFn(38, t.prop)}${peopleSvg}</svg>
    <div class="illus-emoji">${emoji}</div>
  </div>`;
}
// heuristic category/emoji picker for events that don't declare one explicitly
// action-specific matches go first (most specific wins) before the broader life-event categories
const ACTION_KEYWORDS = [
  {cat:'study', emoji:'📖', words:['공부했다','공부에 매진','스스로 공부']},
  {cat:'exercise', emoji:'💪', words:['운동했다','헬스장','운동하며 몸을','운동신경']},
  {cat:'game', emoji:'🎮', words:['신나게 놀았다','동아리 활동','오락']},
  {cat:'rest', emoji:'😴', words:['푹 쉬면서','재충전했다']},
  {cat:'selfcare', emoji:'💅', words:['스타일을 가꾸며','자기관리에']},
  {cat:'counsel', emoji:'🧠', words:['심리 상담','마음의 짐']},
  {cat:'hobby', emoji:'🎨', words:['악기 연주','그림을 그리며','요리 클래스','창의력을 키웠다']},
  {cat:'trip', emoji:'✈️', words:['여행']},
  {cat:'party', emoji:'🎉', words:['파티']},
  {cat:'parttime', emoji:'🧾', words:['아르바이트']},
];
const CATEGORY_KEYWORDS = [
  {cat:'danger', emoji:'⚠️', words:['도둑','침입','사기','교통사고','화재','재난','태풍','지진','홍수','보이스피싱']},
  {cat:'weather', emoji:'🌦️', words:['비가','더위','폭염','한파','미세먼지','폭설','무지개','장마','눈이']},
  {cat:'wedding', emoji:'💍', words:['결혼']},
  {cat:'baby', emoji:'👶', words:['출산','육아','태어났']},
  {cat:'love', emoji:'❤️', words:['연애','데이트','고백','이별','썸','짝사랑']},
  {cat:'promotion', emoji:'🏆', words:['승진','진급','수상']},
  {cat:'money', emoji:'💰', words:['돈','복권','투자','세금','이자','중고','벌금','고지서']},
  {cat:'health', emoji:'🏥', words:['병원','건강','감기','식중독','수면','마라톤','응급실','시술','상담','검진']},
  {cat:'school', emoji:'🎓', words:['학교','입학','졸업','시험','수능','전학']},
  {cat:'work', emoji:'💼', words:['회사','직장','상사','야근','공모전','퇴사','동료','헤드헌터','재택']},
  {cat:'car', emoji:'🚗', words:['자동차','차량','운전면허']},
  {cat:'property', emoji:'🏠', words:['아파트','전세','매매','부동산']},
  {cat:'family', emoji:'👨‍👩‍👧', words:['아이가','자녀']},
  {cat:'pet', emoji:'🐾', words:['반려동물']},
  {cat:'business', emoji:'🏪', words:['가게','매장','경쟁','알바생','맛집']},
  {cat:'social', emoji:'🧑‍🤝‍🧑', words:['친구','동창','SNS','연인','이웃','층간소음','유명인','봉사활동','동아리']},
];
function categorize(ev){
  if(ev.cat) return {cat:ev.cat, emoji:ev.emoji||'❗'};
  for(const k of ACTION_KEYWORDS){
    if(k.words.some(w=>ev.text.includes(w))) return {cat:k.cat, emoji:k.emoji};
  }
  for(const k of CATEGORY_KEYWORDS){
    if(k.words.some(w=>ev.text.includes(w))) return {cat:k.cat, emoji:k.emoji};
  }
  return {cat:'generic', emoji:'❗'};
}
// fills in a nicer default scene for entries whose text has no obvious keyword match,
// based on the log's existing color-coding (cls), so ordinary play still shows a scene
const CLS_FALLBACK = {
  love:{cat:'love', emoji:'💕'},
  money:{cat:'money', emoji:'💰'},
  biz:{cat:'business', emoji:'🏪'},
  bad:{cat:'danger', emoji:'⚠️'},
  milestone:{cat:'generic', emoji:'✨'},
  event:{cat:'weather', emoji:'🌤️'},
  tax:{cat:'money', emoji:'🧾'},
};
function logVisual(text, cls){
  const heuristic = categorize({text});
  if(heuristic.cat==='generic' && cls && CLS_FALLBACK[cls]) return CLS_FALLBACK[cls];
  return heuristic;
}

function applyDelta(delta){
  if(!delta) return;
  if(delta.health!==undefined) S.stats.health = clamp(S.stats.health+delta.health,0,100);
  if(delta.happy!==undefined) S.stats.happy = clamp(S.stats.happy+delta.happy,0,100);
  if(delta.charm!==undefined) S.stats.charm = clamp(S.stats.charm+delta.charm,0,100);
  if(delta.smart!==undefined) S.stats.smart = clamp(S.stats.smart+delta.smart,0,100);
  if(delta.money!==undefined) S.money += delta.money;
  if(window.LifeFX && window.LifeFX.onDelta) window.LifeFX.onDelta(delta);
}

/* ---------------- ACHIEVEMENTS ---------------- */
// hand-written one-off milestones
const ACH_UNIQUE = [
  {id:'firstJob', icon:'💼', name:'첫 출근', desc:'생애 첫 직업을 가졌다', reward:30, check:s=>!!s.job},
  {id:'bizStart', icon:'🏪', name:'사장님 소리 듣기', desc:'첫 사업을 시작했다', reward:40, check:s=>!!s.business},
  {id:'firstHouse', icon:'🏠', name:'내 집 마련', desc:'부동산을 처음 소유했다', reward:60, check:s=>s.assets.realEstate.length>=1},
  {id:'firstCar', icon:'🚗', name:'첫 차', desc:'자동차를 처음 구매했다', reward:40, check:s=>s.assets.cars.length>=1},
  {id:'stockHolder', icon:'📈', name:'투자 입문', desc:'주식을 처음 보유했다', reward:30, check:s=>s.assets.stocks.length>=1},
  {id:'firstCollectible', icon:'💎', name:'수집 입문', desc:'수집품을 처음 보유했다', reward:40, check:s=>s.assets.collectibles.length>=1},
  {id:'married', icon:'💍', name:'결혼', desc:'결혼에 골인했다', reward:150, check:s=>s.relationship && s.relationship.stage==='married'},
  {id:'parent', icon:'👶', name:'부모가 되다', desc:'첫 아이가 태어났다', reward:100, check:s=>s.kids.length>=1},
  {id:'petOwner', icon:'🐾', name:'집사 등극', desc:'반려동물을 키우기 시작했다', reward:30, check:s=>!!s.pet},
  {id:'survivedIllness', icon:'🎗️', name:'투병 극복', desc:'큰 병을 이겨냈다', reward:200, check:s=>(s.curedIllnessCount||0)>=1},
  {id:'allAssetTypes', icon:'🗂️', name:'자산 올라운더', desc:'부동산·차·주식·수집품을 모두 보유했다', reward:300, check:s=>s.assets.realEstate.length>=1 && s.assets.cars.length>=1 && s.assets.stocks.length>=1 && s.assets.collectibles.length>=1},
  {id:'comeback', icon:'🔥', name:'인생역전', desc:'빚더미에서 다시 일어섰다', reward:400, check:s=>s.wasBroke && netWorth()>=1000},
  {id:'becomeAdult', icon:'🎉', name:'성인이 되다', desc:'만 19세가 되었다', reward:50, check:s=>s.age>=19},
  {id:'retirementAge', icon:'🌇', name:'은퇴할 나이', desc:'만 65세가 되었다', reward:200, check:s=>s.age>=65},
  {id:'allStatsHigh', icon:'⭐', name:'올스탯 우수', desc:'건강·행복·매력·지능을 모두 90 이상 달성했다', reward:500, check:s=>s.stats.health>=90 && s.stats.happy>=90 && s.stats.charm>=90 && s.stats.smart>=90},
  {id:'expertJob', icon:'🎓', name:'존경받는 전문가', desc:'의사 또는 변호사로 레벨 3 이상을 달성했다', reward:400, check:s=>s.job && (s.job.title==='의사'||s.job.title==='변호사') && (s.job.level||1)>=3},
  {id:'starActor', icon:'🌟', name:'만인의 스타', desc:'배우로 레벨 3 이상을 달성했다', reward:400, check:s=>s.job && s.job.title==='배우' && (s.job.level||1)>=3},
];

// tiered generators — each returns an array of achievements for a numeric threshold list
function tieredAch(prefix, icon, nameFn, descFn, thresholds, rewards, checkFn){
  return thresholds.map((t,i)=>({
    id: prefix+'_'+t, icon, name: nameFn(t), desc: descFn(t), reward: rewards[i],
    check: s=>checkFn(s,t),
  }));
}
const ACH_JOB_LEVEL = tieredAch('jobLv','💼', t=>`커리어 Lv.${t}`, t=>`직업 레벨 ${t}을 달성했다`,
  [1,2,3,4,5], [30,120,250,500,1000], (s,t)=>s.job && (s.job.level||1)>=t);
const ACH_BIZ_LEVEL = tieredAch('bizLv','🏬', t=>`사업 Lv.${t}`, t=>`사업 레벨 ${t}을 달성했다`,
  [1,2,3,4,5], [40,120,250,500,1000], (s,t)=>s.business && s.business.level>=t);
const ACH_REALESTATE = tieredAch('re','🏘️', t=>`부동산 ${t}채`, t=>`부동산을 ${t}채 보유했다`,
  [1,2,3,4], [60,200,400,800], (s,t)=>s.assets.realEstate.length>=t);
const ACH_CARS = tieredAch('car','🚗', t=>`자동차 ${t}대`, t=>`자동차를 ${t}대 보유했다`,
  [1,2,3], [40,150,300], (s,t)=>s.assets.cars.length>=t);
const ACH_STOCKS = tieredAch('stock','📈', t=>`주식 종목 ${t}개`, t=>`서로 다른 주식을 ${t}종목 보유했다`,
  [1,2,3,4], [30,120,250,450], (s,t)=>s.assets.stocks.length>=t);
const ACH_COLLECT = tieredAch('collect','💎', t=>`수집품 ${t}개`, t=>`수집품을 ${t}개 보유했다`,
  [1,2,3], [40,150,300], (s,t)=>s.assets.collectibles.length>=t);
const ACH_KIDS = tieredAch('kids','👨‍👩‍👧', t=>t>=3?'대가족':`자녀 ${t}명`, t=>`자녀를 ${t}명 두었다`,
  [1,2,3,4,5], [100,200,350,550,800], (s,t)=>s.kids.length>=t);
const NETWORTH_TIERS = [100,300,500,1000,2000,3000,5000,8000,10000,20000,30000,50000,100000,300000,1000000];
const NETWORTH_REWARDS = [20,40,60,100,150,220,350,500,700,1200,1800,2800,5000,12000,30000];
const ACH_NETWORTH = tieredAch('nw','💰', t=>`총자산 ${money(t)}`, t=>`총자산 ${money(t)}을 달성했다`,
  NETWORTH_TIERS, NETWORTH_REWARDS, (s,t)=>netWorth()>=t);
const CASH_TIERS = [500,2000,5000,20000,50000];
const CASH_REWARDS = [50,150,350,1200,2800];
const ACH_CASH = tieredAch('cash','🪙', t=>`현금 ${money(t)}`, t=>`현금 보유액 ${money(t)}을 달성했다`,
  CASH_TIERS, CASH_REWARDS, (s,t)=>s.money>=t);
const AGE_TIERS = [10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95];
const ACH_AGE = tieredAch('age','🎂', t=>`만 ${t}세`, t=>`만 ${t}세가 되었다`,
  AGE_TIERS, AGE_TIERS.map(t=>Math.round(t*3)), (s,t)=>s.age>=t);
const STAT_DEFS = [['health','건강','❤️'],['happy','행복','😊'],['charm','매력','✨'],['smart','지능','🧠']];
const STAT_TIERS = [50,80,100];
const STAT_REWARDS = [50,120,250];
let ACH_STATS = [];
STAT_DEFS.forEach(([key,label,icon])=>{
  ACH_STATS = ACH_STATS.concat(tieredAch('stat_'+key, icon, t=>`${label} ${t}`, t=>`${label} 스탯 ${t}을 달성했다`,
    STAT_TIERS, STAT_REWARDS, (s,t)=>s.stats[key]>=t));
});
const ACH_ILLNESS = tieredAch('illness','🎗️', t=>`투병 극복 ${t}회`, t=>`큰 병을 ${t}번 이겨냈다`,
  [1,3,5], [150,400,800], (s,t)=>(s.curedIllnessCount||0)>=t);
const ACH_CHAIN = tieredAch('chain','📖', t=>`특별한 이야기 ${t}편`, t=>`특별 이벤트 체인을 ${t}번 완결지었다`,
  [1,2,3], [150,350,600], (s,t)=>(s.completedChains||0)>=t);

const ACHIEVEMENTS = [].concat(
  ACH_UNIQUE, ACH_JOB_LEVEL, ACH_BIZ_LEVEL, ACH_REALESTATE, ACH_CARS, ACH_STOCKS, ACH_COLLECT,
  ACH_KIDS, ACH_NETWORTH, ACH_CASH, ACH_AGE, ACH_STATS, ACH_ILLNESS, ACH_CHAIN
);

let achToastQueue = [];
let achToastBusy = false;
function queueAchievementToast(ach){
  achToastQueue.push(ach);
  processAchToastQueue();
}
// 업적 토스트가 상단 여권 헤더(타이틀)와 겹치지 않도록 헤더 바로 아래에 띄운다.
function positionAchToastWrap(){
  const wrap = document.getElementById('achToastWrap');
  const phone = document.getElementById('phone');
  const header = document.getElementById('header');
  if(!wrap || !phone || !header) return;
  const pr = phone.getBoundingClientRect(), hr = header.getBoundingClientRect();
  if(hr.height <= 0) return;
  wrap.style.top = Math.round(hr.bottom - pr.top + 8) + 'px';
}
window.addEventListener('resize', positionAchToastWrap);
function processAchToastQueue(){
  if(achToastBusy || !achToastQueue.length) return;
  const wrap = document.getElementById('achToastWrap');
  if(!wrap) return;
  positionAchToastWrap();
  requestAnimationFrame(positionAchToastWrap);
  achToastBusy = true;
  const ach = achToastQueue.shift();
  const div = document.createElement('div');
  div.className = 'ach-toast';
  const rewardHtml = ach.reward ? `<span class="at-reward">+${money(ach.reward)}</span>` : '';
  div.innerHTML = `<span class="at-ico">${ach.icon}</span><span class="at-body"><b>🏆 업적 달성</b>${ach.name}${rewardHtml}</span>`;
  wrap.appendChild(div);
  requestAnimationFrame(()=>div.classList.add('show'));
  setTimeout(()=>{
    div.classList.remove('show');
    setTimeout(()=>{ div.remove(); achToastBusy=false; processAchToastQueue(); }, 350);
  }, 2200);
}
function checkAchievements(){
  if(typeof S==='undefined' || !S || !S.achievements) return;
  if(!S.unseenAchievements) S.unseenAchievements = [];
  if(S.money<0) S.wasBroke = true;
  ACHIEVEMENTS.forEach(a=>{
    if(!S.achievements.includes(a.id) && a.check(S)){
      S.achievements.push(a.id);
      S.unseenAchievements.push(a.id);
      if(a.reward){
        S.money += a.reward;
        addLog(`🏆 업적 [${a.name}] 달성! 보상으로 ${money(a.reward)}을 받았다.`, 'milestone', {money:a.reward});
      }
      Sound.achievement();
      queueAchievementToast(a);
    }
  });
  const badge = document.getElementById('achBadgeCount');
  if(badge){
    const unseen = S.unseenAchievements.length;
    badge.style.display = unseen ? 'flex' : 'none';
    badge.textContent = unseen;
  }
}
function showAchievements(){
  setSheetCloseable(true);
  S.unseenAchievements = []; // viewing the list clears the "new" badge
  const badge = document.getElementById('achBadgeCount');
  if(badge) badge.style.display = 'none';
  const html = ACHIEVEMENTS.map(a=>{
    const got = S.achievements && S.achievements.includes(a.id);
    const rewardHtml = got && a.reward ? `<span class="ac-reward">+${money(a.reward)}</span>` : '';
    return `<div class="ach-card${got?'':' locked'}"><div class="ac-ico">${got?a.icon:'🔒'}</div><div class="ac-body"><b>${got?a.name:'???'}</b><span>${got?a.desc:'아직 발견하지 못한 업적'}</span>${rewardHtml}</div></div>`;
  }).join('');
  document.getElementById('sheetContent').innerHTML = `<h3>🏆 업적 (${(S.achievements||[]).length}/${ACHIEVEMENTS.length})</h3><div class="ach-grid">${html}</div>`;
  document.getElementById('sheetBackdrop').classList.add('show');
}

/* ---------------- STAMP OVERLAY ---------------- */
function stampEvent(title, sub, cat, emoji){
  Sound.stampSlam();
  const overlay = document.getElementById('stampOverlay');
  const mark = document.getElementById('stampMark');
  const illus = cat ? illustrationCard(cat, emoji||'✨', true) : '';
  mark.innerHTML = illus + title + (sub? '<span class="sub">'+sub+'</span>' : '');
  mark.classList.remove('slam');
  overlay.classList.add('show');
  void mark.offsetWidth;
  mark.classList.add('slam');
  setTimeout(()=>{ overlay.classList.remove('show'); }, 1300);
}

/* ---------------- SHEET ---------------- */
function closeSheetIfBackdrop(e){
  if(e.target.id==='sheetBackdrop' && !document.getElementById('sheetCloseX').classList.contains('hidden')) closeSheet();
}
function closeSheet(){
  document.getElementById('sheetBackdrop').classList.remove('show');
}
function setSheetCloseable(closeable){
  document.getElementById('sheetCloseX').classList.toggle('hidden', !closeable);
}
function showSheet(html){
  setSheetCloseable(true);
  document.getElementById('sheetContent').innerHTML = html;
  document.getElementById('sheetBackdrop').classList.add('show');
}
function optionRow(ico,title,sub,onclick){
  return `<div class="sheet-option" onclick="Sound.click();${onclick}">
    <div class="op-ico">${ico}</div>
    <div class="op-body"><div class="op-title">${title}</div><div class="op-sub">${sub}</div></div>
  </div>`;
}

/* ---------------- ACTIVITY SHEET ---------------- */
function openSheet(kind){
  Sound.click();
  if(kind==='activity') return openActivitySheet();
  if(kind==='health') return openHealthSheet();
  if(kind==='love') return openLoveSheet();
  if(kind==='biz') return openBizSheet();
}

function openActivitySheet(){
  if(S.ap<=0){ showSheet(`<h3>📖 활동</h3>${noAPmessage()}`); return; }
  let opts = '';
  if(S.age < 19){
    // 8~18세 학생기
    opts += optionRow('📚','공부하기','지능 +, 행복 소폭 - · 행동력 1','doStudy()');
    opts += optionRow('🎮','놀기','행복 +, 매력 소폭 + · 행동력 1','doPlay()');
    opts += optionRow('🏃','운동하기','건강 +, 매력 + · 행동력 1','doExercise()');
    opts += optionRow('🎨','특기 배우기','악기·그림·무용 등 취미 습득 · 40~120만원 소요 · 행동력 1','doHobbyClass()');
    if(S.age>=10) opts += optionRow('👫','동아리 활동','매력 +, 지능 소폭 + · 행동력 1','doClub()');
    if(S.age>=13) opts += optionRow('🙋','봉사활동','매력 +, 행복 + · 행동력 1','doVolunteer()');
    if(S.age>=14) opts += optionRow('🧃','아르바이트','약간의 돈 획득 · 행동력 1','doPartTime()');
    if(S.age>=15) opts += optionRow('📜','자격증 공부','지능 +, 훗날 취업에 도움 · 행동력 1','doCertStudy()');
    if(S.age>=16) opts += optionRow('✈️','수학여행 가기','행복 +, 매력 + · 100~300만원 소요 · 행동력 1','doTrip()');
  } else {
    // 19세 이상 성인
    if(S.job){
      opts += optionRow('💼','열심히 일하기','월급 획득, 건강/행복 소폭 - · 행동력 1','doWork()');
      opts += optionRow('📈','승진 노리기','성공 시 직급/월급 상승 · 행동력 1','doPromote()');
    } else {
      opts += optionRow('📖','자기계발','지능 +, 50만원 지출 · 행동력 1','doStudyAdult()');
    }
    opts += optionRow('🏃','운동하기','건강 +, 매력 + · 행동력 1','doExercise()');
    opts += optionRow('✈️','여행가기','행복 +, 매력 + · 100~300만원 소요 · 행동력 1','doTrip()');
    opts += optionRow('🎨','취미 클래스','무작위 스탯 상승 · 40~120만원 소요 · 행동력 1','doHobbyClass()');
    opts += optionRow('🙋','봉사활동','매력 +, 행복 + · 행동력 1','doVolunteer()');
    opts += optionRow('📜','자격증 공부','지능 +, 이직에 도움 · 행동력 1','doCertStudy()');
    opts += optionRow('🎉','파티 열기','행복 +, 매력 + · 80~200만원 소요 · 행동력 1','doParty()');
  }
  showSheet(`<h3>📖 활동</h3><div class="sheet-desc">오늘은 무엇을 해볼까요? (남은 행동력: ${S.ap}/${S.apMax})</div>${opts}`);
}
function doStudy(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({smart:rand(3,7), happy:-rand(1,4)});
  addLog('열심히 공부했다.', 'event', {smart:5});
  closeSheet(); render();
}
function doStudyAdult(){
  if(!useAP()){ closeSheet(); render(); return; }
  if(S.money<50){ addLog('돈이 부족해서 자기계발을 할 수 없었다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({smart:rand(2,5), money:-50});
  addLog('책을 사서 스스로 공부했다.', 'event', {smart:3, money:-50});
  closeSheet(); render();
}
function doPlay(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({happy:rand(4,8), charm:rand(1,3), smart:-rand(0,2)});
  addLog('친구들과 신나게 놀았다.', 'event', {happy:6});
  closeSheet(); render();
}
function doExercise(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({health:rand(4,8), charm:rand(1,3)});
  addLog('땀 흘리며 운동했다.', 'event', {health:6});
  closeSheet(); render();
}
function doPartTime(){
  if(!useAP()){ closeSheet(); render(); return; }
  const earn = rand(50,150);
  applyDelta({money:earn, health:-rand(1,3)});
  addLog('아르바이트를 해서 용돈을 벌었다.', 'money', {money:earn});
  closeSheet(); render();
}
function doWork(){
  if(!useAP()){ closeSheet(); render(); return; }
  const earn = Math.round(S.job.salary * (0.9+Math.random()*0.3));
  applyDelta({money:earn, health:-rand(1,4), happy:-rand(1,4)});
  addLog(`${S.job.title}으로서 열심히 일해 월급을 받았다.`, 'money', {money:earn});
  closeSheet(); render();
}
function doPromote(){
  if(!useAP()){ closeSheet(); render(); return; }
  const successRate = 0.25 + S.stats.smart/300;
  if(chance(successRate)){
    S.job.level = (S.job.level||1)+1;
    S.job.salary = Math.round(S.job.salary*1.25);
    addLog(`🎉 승진했다! 이제 [${S.job.title} Lv.${S.job.level}], 월급이 ${money(S.job.salary)}으로 올랐다.`, 'milestone');
    stampEvent('PROMOTED', '승진', 'promotion', '📈');
  } else {
    applyDelta({happy:-rand(3,8)});
    addLog('승진에 도전했지만 이번엔 아쉽게 탈락했다.', 'bad', {happy:-5});
  }
  closeSheet(); render();
}
function doHobbyClass(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(40,120);
  if(S.money<cost){ addLog('돈이 부족해 클래스를 듣지 못했다.', 'bad'); closeSheet(); render(); return; }
  const opts = [
    ()=>({charm:rand(4,9), money:-cost, txt:'악기 연주를 배우며 매력을 키웠다.'}),
    ()=>({smart:rand(3,7), money:-cost, txt:'그림을 그리며 창의력을 키웠다.'}),
    ()=>({happy:rand(4,9), money:-cost, txt:'요리 클래스에서 즐거운 시간을 보냈다.'}),
  ];
  const r = pick(opts)();
  applyDelta(r);
  addLog(r.txt, 'event', r);
  closeSheet(); render();
}
function doClub(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({charm:rand(3,6), smart:rand(1,3)});
  addLog('동아리 활동을 하며 친구들과 어울렸다.', 'event', {charm:4, smart:2});
  closeSheet(); render();
}
function doVolunteer(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({charm:rand(2,5), happy:rand(3,7)});
  addLog('봉사활동을 하며 보람을 느꼈다.', 'event', {charm:3, happy:5});
  closeSheet(); render();
}
function doCertStudy(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({smart:rand(3,8), happy:-rand(0,3)});
  addLog('자격증 공부에 매진했다. 나중에 취업/이직에 도움이 될 것 같다.', 'event', {smart:5});
  closeSheet(); render();
}
function doTrip(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(100,300);
  if(S.money<cost){ addLog('여행 경비가 부족해 떠나지 못했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({happy:rand(6,14), charm:rand(2,5), money:-cost});
  addLog('여행을 떠나 새로운 곳을 둘러보며 행복한 시간을 보냈다.', 'event', {happy:9, money:-cost});
  closeSheet(); render();
}
function doParty(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(80,200);
  if(S.money<cost){ addLog('파티를 열 돈이 부족했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({happy:rand(5,10), charm:rand(3,7), money:-cost});
  addLog('사람들을 초대해 파티를 열었다. 다들 즐거워했다.', 'event', {happy:7, charm:5, money:-cost});
  closeSheet(); render();
}

/* ---------------- HEALTH SHEET ---------------- */
function openHealthSheet(){
  if(S.ap<=0){ showSheet(`<h3>💊 건강</h3>${noAPmessage()}`); return; }
  let opts='';
  opts += optionRow('🩺','정기 건강검진','질병을 조기에 발견해 위험을 낮춘다 · 60~120만원 · 행동력 1','doHealthCheckup()');
  opts += optionRow('🏥','병원 가기','건강 회복 (80~200만원) · 행동력 1','doHospital()');
  opts += optionRow('🛋️','휴식하기','행복/건강 소폭 + · 행동력 1','doRest()');
  opts += optionRow('💅','자기관리','매력 +, 30~80만원 소요 · 행동력 1','doSelfCare()');
  opts += optionRow('🏋️','헬스장 등록','건강/매력 +, 50~110만원 소요 · 행동력 1','doGym()');
  opts += optionRow('🧠','심리 상담','행복 크게 +, 60~140만원 소요 · 행동력 1','doCounseling()');
  if(S.age>=19) opts += optionRow('💉','성형/시술','매력 크게 +, 건강 소폭 -, 400~900만원 소요 · 행동력 1','doSurgery()');

  let illInfo = '';
  if(S.illness){
    illInfo = `<div class="sheet-desc" style="color:var(--stamp-red); font-weight:700;">🏥 현재 ${S.illness.name} 투병 중 (${S.illness.yearsWithIllness}년차) · ${S.illness.treating?'치료 중':'치료 미루는 중'}</div>`;
    if(S.illness.treating){
      opts += optionRow('🚫','치료 중단하기','치료비를 아끼지만 병이 악화될 수 있다 · 행동력 1','doToggleIllnessTreatment(false)');
    } else {
      opts += optionRow('💊','치료 시작하기','치료비가 들지만 완치 가능성이 높아진다 · 행동력 1','doToggleIllnessTreatment(true)');
    }
  } else if(S.age - S.lastCheckup > 5 && S.age>=25){
    illInfo = `<div class="sheet-desc">건강검진을 받은 지 오래됐어요. 정기 검진으로 질병을 미리 발견하세요.</div>`;
  }

  showSheet(`<h3>💊 건강</h3>${illInfo}<div class="sheet-desc">몸과 마음을 돌봐요. (남은 행동력: ${S.ap}/${S.apMax})</div>${opts}`);
}
function doHealthCheckup(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(60,120);
  if(S.money<cost){ addLog('검진비가 부족해 건강검진을 받지 못했다.', 'bad'); closeSheet(); render(); return; }
  S.lastCheckup = S.age;
  S.diseaseRisk = Math.max(0, S.diseaseRisk - rand(15,30));
  applyDelta({money:-cost, happy:2});
  addLog('정기 건강검진을 받았다. 큰 이상은 발견되지 않아 마음이 놓였다.', 'event', {money:-cost, happy:2});
  closeSheet(); render();
}
function doToggleIllnessTreatment(treat){
  if(!useAP()){ closeSheet(); render(); return; }
  S.illness.treating = treat;
  addLog(treat? `${S.illness.name} 치료를 다시 시작하기로 했다.` : `${S.illness.name} 치료를 잠시 중단하기로 했다.`, treat?'event':'bad');
  closeSheet(); render();
}
function doHospital(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(80,200);
  if(S.money<cost){ addLog('병원비가 부족해 진료를 받지 못했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({health:rand(10,20), money:-cost});
  addLog('병원에서 진료를 받고 건강을 회복했다.', 'event', {health:15, money:-cost});
  closeSheet(); render();
}
function doRest(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({happy:rand(3,7), health:rand(2,5)});
  addLog('푹 쉬면서 재충전했다.', 'event', {happy:5, health:3});
  closeSheet(); render();
}
function doSelfCare(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(30,80);
  if(S.money<cost){ addLog('돈이 부족해 자기관리를 하지 못했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({charm:rand(4,8), money:-cost});
  addLog('스타일을 가꾸며 자기관리에 힘썼다.', 'event', {charm:6, money:-cost});
  closeSheet(); render();
}
function doGym(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(50,110);
  if(S.money<cost){ addLog('헬스장 등록비가 부족했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({health:rand(6,12), charm:rand(3,7), money:-cost});
  addLog('헬스장에서 꾸준히 운동하며 몸을 만들었다.', 'event', {health:9, charm:5, money:-cost});
  closeSheet(); render();
}
function doCounseling(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(60,140);
  if(S.money<cost){ addLog('상담비가 부족했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({happy:rand(8,16), money:-cost});
  addLog('심리 상담을 받으며 마음의 짐을 조금 내려놓았다.', 'event', {happy:12, money:-cost});
  closeSheet(); render();
}
function doSurgery(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = rand(400,900);
  if(S.money<cost){ addLog('시술 비용이 부족했다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({charm:rand(10,18), health:-rand(2,6), money:-cost});
  addLog('시술을 받고 한층 더 자신감 있는 모습이 되었다.', 'event', {charm:14, money:-cost});
  closeSheet(); render();
}

/* ---------------- LOVE SHEET ---------------- */
function openLoveSheet(){
  if(S.ap<=0){ showSheet(`<h3>💌 관계</h3>${noAPmessage()}`); return; }
  let opts='';
  opts += optionRow('🧑‍🤝‍🧑','친구 사귀기','행복 +, 매력 소폭 + · 행동력 1','doMakeFriend()');

  if(S.age >= 16){
    if(!S.relationship){
      opts += optionRow('💘','소개팅 하기','새로운 인연을 만나본다 · 행동력 1','doBlindDate()');
    } else if(S.relationship.stage==='dating'){
      opts += optionRow('🌹','데이트하기','호감도 +, 행복 + · 행동력 1','doDate()');
      opts += optionRow('💍','프로포즈 하기','호감도가 충분하면 결혼! · 행동력 1','doPropose()');
      opts += optionRow('💔','이별하기','관계를 정리한다 · 행동력 1','doBreakup()');
    } else if(S.relationship.stage==='married'){
      opts += optionRow('🌹','배우자와 데이트','애정 +, 행복 + · 행동력 1','doDate()');
      if(S.age>=19 && S.age<=48) opts += optionRow('👶','아이 갖기','임신 시도 · 행동력 1','doHaveKid()');
      opts += optionRow('💔','이혼하기','결혼 관계를 정리한다 · 행동력 1','doDivorce()');
    }
  }

  if(!S.pet){
    opts += optionRow('🐶','반려동물 입양','강아지/고양이/햄스터 중 하나를 입양 · 행동력 1','doAdoptPet()');
  } else {
    opts += optionRow(S.pet.icon,S.pet.name+'와 놀아주기','행복 +, 건강 소폭 + · 행동력 1','doPetPlay()');
  }

  let famInfo = '';
  if(S.age<16){
    famInfo += `<div class="sheet-desc">연애는 만 16세부터 가능해요. 지금은 친구를 사귀거나 반려동물을 키워보세요!</div>`;
  }
  if(S.relationship){
    famInfo += `<div class="sheet-desc">배우자/연인: ${S.relationship.gender==='남'?'👦':'👧'}${S.relationship.name} · 호감도 ${S.relationship.affection}</div>`;
  }
  if(S.kids.length){
    famInfo += `<div class="sheet-desc">자녀: ${S.kids.map(k=>(k.gender==='남'?'👦':'👧')+k.name+'('+k.age+'세)').join(', ')}</div>`;
  }
  if(S.pet){
    famInfo += `<div class="sheet-desc">반려동물: ${S.pet.icon} ${S.pet.name} (${S.pet.type})</div>`;
  }
  showSheet(`<h3>💌 관계</h3>${famInfo || '<div class="sheet-desc">아직 특별한 인연이 없어요.</div>'}${opts}`);
}
function doMakeFriend(){
  if(!useAP()){ closeSheet(); render(); return; }
  const fname = randomName();
  applyDelta({happy:rand(3,8), charm:rand(1,3)});
  addLog(`${fname}님과 친구가 되었다. 함께 있으니 즐겁다.`, 'event', {happy:5, charm:2});
  closeSheet(); render();
}
const PET_TYPES = [
  {type:'강아지', icon:'🐶', cost:150},
  {type:'고양이', icon:'🐱', cost:130},
  {type:'햄스터', icon:'🐹', cost:40},
];
function doAdoptPet(){
  if(!useAP()){ closeSheet(); render(); return; }
  const def = pick(PET_TYPES);
  if(S.money<def.cost){ addLog(`입양 비용이 부족해 ${def.type}를 데려오지 못했다.`, 'bad'); closeSheet(); render(); return; }
  const petName = pick(['보리','콩이','두부','뭉치','호두','자몽','밤이','구름']);
  S.pet = { type: def.type, icon: def.icon, name: petName };
  applyDelta({happy:rand(8,15), money:-def.cost});
  addLog(`${def.icon} ${def.type} '${petName}'를 입양했다! 집이 더 활기차졌다.`, 'milestone', {happy:10, money:-def.cost});
  closeSheet(); render();
}
function doPetPlay(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({happy:rand(4,9), health:rand(1,4)});
  addLog(`${S.pet.icon} ${S.pet.name}와 신나게 놀았다.`, 'event', {happy:6, health:2});
  closeSheet(); render();
}
function doBlindDate(){
  if(!useAP()){ closeSheet(); render(); return; }
  const partnerGender = S.gender==='남' ? '여' : '남';
  const partnerName = randomName(partnerGender);
  const candidate = { name: partnerName, surname: partnerName.charAt(0), gender: partnerGender, affection: rand(30,55) };
  if(chance(0.65)){
    S.relationship = { name: candidate.name, surname: candidate.surname, gender: candidate.gender, affection: candidate.affection, stage:'dating', years:0 };
    applyDelta({happy:rand(4,10)});
    addLog(`소개팅에서 ${candidate.name}님을 만났다. 서로 호감을 느껴 연애를 시작했다! 💕`, 'love');
  } else {
    applyDelta({happy:-rand(1,5)});
    addLog(`소개팅에서 ${candidate.name}님을 만났지만, 인연이 되지 못했다.`, 'event', {happy:-3});
  }
  closeSheet(); render();
}
function doDate(){
  if(!useAP()){ closeSheet(); render(); return; }
  applyDelta({happy:rand(3,7)});
  S.relationship.affection = clamp(S.relationship.affection + rand(5,12), 0, 100);
  const cost = rand(20,60);
  if(S.money>=cost) applyDelta({money:-cost});
  addLog(`${S.relationship.name}님과 즐거운 시간을 보냈다. (호감도 ${S.relationship.affection})`, 'love');
  closeSheet(); render();
}
function doPropose(){
  if(!useAP()){ closeSheet(); render(); return; }
  if(S.relationship.affection >= 70){
    stampEvent('MARRIED', '결혼', 'wedding', '💍');
    addLog(`💍 ${S.relationship.name}님에게 프로포즈했고, 마침내 결혼했다! 두 사람은 부부가 되었다.`, 'milestone');
    S.relationship.stage = 'married';
    applyDelta({happy:rand(15,25)});
  } else {
    applyDelta({happy:-rand(3,8)});
    S.relationship.affection = clamp(S.relationship.affection-10,0,100);
    addLog(`프로포즈했지만 아직 준비가 되지 않았다며 거절당했다. 조금 더 데이트가 필요할 것 같다.`, 'bad', {happy:-5});
  }
  closeSheet(); render();
}
function doBreakup(){
  if(!useAP()){ closeSheet(); render(); return; }
  addLog(`${S.relationship.name}님과의 관계를 정리했다.`, 'bad', {happy:-8});
  applyDelta({happy:-8});
  S.relationship = null;
  closeSheet(); render();
}
function doDivorce(){
  if(!useAP()){ closeSheet(); render(); return; }
  addLog(`${S.relationship.name}님과 이혼했다. 재산의 일부를 분할했다.`, 'bad');
  applyDelta({happy:-rand(10,20), money:-Math.round(S.money*0.3)});
  S.relationship = null;
  closeSheet(); render();
}
function doHaveKid(){
  if(!useAP()){ closeSheet(); render(); return; }
  if(chance(0.6)){
    const kidGender = chance(0.5) ? '남' : '여';
    const kid = { name: fatherSurname() + randomGivenName(kidGender), age:0, gender:kidGender };
    S.kids.push(kid);
    stampEvent('BABY BORN', '출산', 'baby', '👶');
    addLog(`👶 ${kidGender==='남'?'아들':'딸'} ${kid.name}(이)가 태어났다! 가족이 한 명 더 늘었다.`, 'milestone');
    applyDelta({happy:rand(10,20), money:-rand(100,300)});
  } else {
    addLog('아이를 가지려 노력했지만 이번엔 잘 되지 않았다.', 'event', {happy:-4});
    applyDelta({happy:-4});
  }
  closeSheet(); render();
}

/* ---------------- BIZ / ASSET SHEET ---------------- */
function noAPmessage(){
  return `<div class="sheet-desc" style="color:var(--stamp-red); font-weight:700;">⚡ 이번 해의 행동력을 모두 사용했어요! "다음 해로 넘어가기"를 눌러주세요.</div>`;
}
const JOBS = [
  {title:'알바생', minAge:14, minSmart:0, minCharm:0, salary:120},
  {title:'편의점 매니저', minAge:18, minSmart:20, minCharm:0, salary:220},
  {title:'요리사', minAge:18, minSmart:30, minCharm:0, salary:300},
  {title:'프로게이머', minAge:16, minSmart:45, minCharm:0, salary:420},
  {title:'유튜버', minAge:16, minSmart:20, minCharm:45, salary:380},
  {title:'공무원', minAge:19, minSmart:45, minCharm:0, salary:320},
  {title:'회사원', minAge:19, minSmart:40, minCharm:0, salary:380},
  {title:'경찰관', minAge:20, minSmart:40, minCharm:0, salary:400},
  {title:'디자이너', minAge:19, minSmart:50, minCharm:0, salary:420},
  {title:'배우', minAge:19, minSmart:25, minCharm:65, salary:650},
  {title:'개발자', minAge:19, minSmart:60, minCharm:0, salary:560},
  {title:'교사', minAge:23, minSmart:60, minCharm:0, salary:480},
  {title:'변호사', minAge:23, minSmart:80, minCharm:0, salary:900},
  {title:'의사', minAge:25, minSmart:85, minCharm:0, salary:1100},
];
const SHOP_TYPES = [
  {type:'분식점', cost:1500, icon:'🍢'},
  {type:'카페', cost:2500, icon:'☕'},
  {type:'옷가게', cost:3000, icon:'👗'},
  {type:'베이커리', cost:3200, icon:'🥐'},
  {type:'서점', cost:2200, icon:'📚'},
  {type:'치킨집', cost:3800, icon:'🍗'},
  {type:'헬스장', cost:6000, icon:'🏋️'},
  {type:'편의점', cost:4500, icon:'🏪'},
];
const REAL_ESTATE_TYPES = [
  {type:'원룸', cost:3000, icon:'🏠'},
  {type:'오피스텔', cost:7000, icon:'🏬'},
  {type:'빌라', cost:11000, icon:'🏡'},
  {type:'토지', cost:16000, icon:'🌾'},
  {type:'아파트', cost:38000, icon:'🏢'},
  {type:'상가(점포)', cost:25000, icon:'🏪'},
  {type:'건물', cost:120000, icon:'🏙️'},
];
const RENTAL_REAL_ESTATE = ['상가(점포)','건물']; // 임대수익이 나오는 부동산
const CAR_TYPES = [
  {type:'오토바이', cost:400, icon:'🏍️'},
  {type:'중고차', cost:800, icon:'🚗'},
  {type:'세단', cost:3000, icon:'🚙'},
  {type:'전기차', cost:5500, icon:'⚡'},
  {type:'스포츠카', cost:9000, icon:'🏎️'},
];
const STOCK_TYPES = [
  {name:'안정형 펀드', icon:'📈', unit:500, volatility:0.10, drift:0.05},
  {name:'리츠(부동산펀드)', icon:'🏘️', unit:700, volatility:0.13, drift:0.06},
  {name:'성장주', icon:'🚀', unit:800, volatility:0.28, drift:0.10},
  {name:'코인', icon:'🪙', unit:300, volatility:0.55, drift:0.16},
];
const COLLECTIBLE_TYPES = [
  {name:'명품 시계', icon:'⌚', cost:2500},
  {name:'미술품', icon:'🖼️', cost:6000},
  {name:'빈티지카', icon:'🚘', cost:9000},
];
const MAX_PROPERTIES = 4;
const MAX_CARS = 3;
const MAX_COLLECTIBLES = 3;

function openBizSheet(){
  if(S.age<14){
    showSheet(`<h3>🏦 재산</h3><div class="sheet-desc">아직 일을 하기엔 너무 어려요. 조금 더 자라면 도전할 수 있어요!</div>`);
    return;
  }
  if(S.ap<=0){ showSheet(`<h3>🏦 재산</h3>${noAPmessage()}`); return; }

  let info = '';
  if(S.job) info += `<div class="sheet-desc">💼 현재 직업: ${S.job.title} (Lv.${S.job.level||1}) · 월급 ${money(S.job.salary)}</div>`;
  if(S.business) info += `<div class="sheet-desc">🏪 운영중인 가게: ${S.business.icon} ${S.business.type} (Lv.${S.business.level})</div>`;
  info += `<div class="sheet-desc">💰 현금 ${money(S.money)} · 총자산 ${money(netWorth())}</div>`;

  // 직장 — 가게를 운영 중이면 취업 불가 (가게를 먼저 정리해야 함)
  let jobOpts='';
  if(S.business){
    jobOpts = `<div class="sheet-desc">가게를 운영 중에는 취업할 수 없어요. 취업하려면 먼저 가게를 정리해야 해요.</div>`;
  } else if(!S.job){
    jobOpts += optionRow('💼','취업하기','조건에 맞는 일자리를 찾아본다 · 행동력 1','doGetJob()');
  } else {
    jobOpts += optionRow('📈','승진 도전','성공 시 직급/월급 상승 · 행동력 1','doPromote()');
    jobOpts += optionRow('🚪','퇴사하기','직장을 그만둔다 · 행동력 1','doQuitJob()');
  }

  // 창업 — 직장에 다니는 중이면 창업 불가 (퇴사해야 창업 가능)
  let bizOpts='';
  if(S.job){
    bizOpts = `<div class="sheet-desc">직장에 다니는 동안은 창업할 수 없어요. 창업하려면 먼저 퇴사해야 해요.</div>`;
  } else if(!S.business && S.age>=19){
    bizOpts += optionRow('🏗️','창업하기','나만의 가게를 차려본다 · 행동력 1','openShopChoice()');
  } else if(S.business){
    bizOpts += optionRow('📈','가게 확장하기',`투자해서 매장 규모를 키운다 (확장비용 약 ${money(Math.round(S.business.invested*0.6))}) · 행동력 1`,'doExpandBiz()');
    bizOpts += optionRow('🧾','가게 정리하기',`투자금의 절반(약 ${money(Math.round(S.business.invested*0.5))})을 회수하고 폐업한다 · 행동력 1`,'doCloseBiz()');
  }

  // 부동산
  let realEstateOwned = S.assets.realEstate.map((r,i)=>
    `<div class="owned-asset-row"><div class="oa-body"><b>${r.icon} ${r.type}${RENTAL_REAL_ESTATE.includes(r.type)?' 💵임대':''}</b>현재 시세: ${money(r.value)}</div>
      <button onclick="doSellRealEstate(${i})">매도</button></div>`).join('');
  let realEstateBuy = '';
  if(S.assets.realEstate.length < MAX_PROPERTIES){
    realEstateBuy = REAL_ESTATE_TYPES.map(r=>optionRow(r.icon, r.type+' 구매', `구매가 ${money(r.cost)}${RENTAL_REAL_ESTATE.includes(r.type)?' · 매년 임대수익 발생':' · 시세 변동 있음'} · 행동력 1`, `doBuyRealEstate('${r.type}')`)).join('');
  } else {
    realEstateBuy = `<div class="sheet-desc">보유 가능한 부동산 개수(${MAX_PROPERTIES}개)를 모두 채웠어요.</div>`;
  }

  // 자동차
  let carsOwned = S.assets.cars.map((c,i)=>
    `<div class="owned-asset-row"><div class="oa-body"><b>${c.icon} ${c.type}</b>현재 시세: ${money(c.value)}</div>
      <button onclick="doSellCar(${i})">매도</button></div>`).join('');
  let carsBuy = '';
  if(S.assets.cars.length < MAX_CARS){
    carsBuy = CAR_TYPES.map(c=>optionRow(c.icon, c.type+' 구매', `구매가 ${money(c.cost)} · 매력 +, 매년 감가/유지비 · 행동력 1`, `doBuyCar('${c.type}')`)).join('');
  } else {
    carsBuy = `<div class="sheet-desc">보유 가능한 차량 개수(${MAX_CARS}대)를 모두 채웠어요.</div>`;
  }

  // 주식투자
  let stockOwned = S.assets.stocks.map((s,i)=>{
    const years = Math.max(0, S.age - s.boughtAtAge);
    const returnPct = s.invested>0 ? Math.round((s.value-s.invested)/s.invested*100) : 0;
    const pctColor = returnPct>=0 ? 'var(--money-green)' : 'var(--stamp-red)';
    return `<div class="owned-asset-row"><div class="oa-body"><b>${s.icon} ${s.name}</b>평가금액: ${money(s.value)} · ${years}년 보유 · <span style="color:${pctColor}; font-weight:700;">수익률 ${returnPct>=0?'+':''}${returnPct}%</span></div>
      <button onclick="doSellStock(${i})">매도</button></div>`;
  }).join('');
  let stockBuy = STOCK_TYPES.map(s=>optionRow(s.icon, s.name+' 투자', `1회 투자금 ${money(s.unit)} · 연 기대수익률 ${Math.round(s.drift*100)}% · 변동성 ${Math.round(s.volatility*100)}% · 행동력 1`, `doInvestStock('${s.name}')`)).join('');

  // 명품/수집품
  let collectOwned = S.assets.collectibles.map((c,i)=>
    `<div class="owned-asset-row"><div class="oa-body"><b>${c.icon} ${c.name}</b>현재 가치: ${money(c.value)}</div>
      <button onclick="doSellCollectible(${i})">매도</button></div>`).join('');
  let collectBuy = '';
  if(S.assets.collectibles.length < MAX_COLLECTIBLES){
    collectBuy = COLLECTIBLE_TYPES.map(c=>optionRow(c.icon, c.name+' 구매', `구매가 ${money(c.cost)} · 가치 변동이 큼 · 행동력 1`, `doBuyCollectible('${c.name}')`)).join('');
  } else {
    collectBuy = `<div class="sheet-desc">보유 가능한 수집품 개수(${MAX_COLLECTIBLES}개)를 모두 채웠어요.</div>`;
  }

  showSheet(`
    <h3>🏦 재산</h3>
    ${info}
    <div class="asset-section-title">💼 직장</div>${jobOpts || '<div class="sheet-desc">해당 없음</div>'}
    <div class="asset-section-title">🏗️ 창업</div>${bizOpts || '<div class="sheet-desc">만 19세부터 창업할 수 있어요.</div>'}
    <div class="asset-section-title">🏠 부동산</div>${realEstateOwned}${realEstateBuy}
    <div class="asset-section-title">🚗 자동차</div>${carsOwned}${carsBuy}
    <div class="asset-section-title">📊 주식투자</div>${stockOwned}${stockBuy}
    <div class="asset-section-title">💎 명품/수집품</div>${collectOwned}${collectBuy}
  `);
}
function doGetJob(){
  if(!useAP()){ closeSheet(); render(); return; }
  if(S.business){ addLog('가게를 운영 중에는 취업할 수 없다. 먼저 가게를 정리해야 한다.', 'bad'); closeSheet(); render(); return; }
  const eligible = JOBS.filter(j=>S.age>=j.minAge && S.stats.smart>=j.minSmart && S.stats.charm>=(j.minCharm||0));
  if(!eligible.length){ addLog('아직 조건에 맞는 일자리가 없다.', 'bad'); closeSheet(); render(); return; }
  const job = pick(eligible);
  S.job = { title: job.title, salary: job.salary, level:1 };
  addLog(`✅ ${job.title}으로 취업했다! 월급 ${money(job.salary)}.`, 'money');
  closeSheet(); render();
}
function doQuitJob(){
  if(!useAP()){ closeSheet(); render(); return; }
  addLog(`${S.job.title} 일을 그만두었다.`, 'event', {happy:3});
  applyDelta({happy:3});
  S.job = null;
  closeSheet(); render();
}
function openShopChoice(){
  if(S.job){ toast('🚪 창업하려면 먼저 퇴사해야 해요.'); return; }
  if(!useAP()){ closeSheet(); render(); return; }
  let opts = SHOP_TYPES.map(s=>optionRow(s.icon, s.type, `초기 투자금 ${money(s.cost)}`, `doOpenShop('${s.type}')`)).join('');
  showSheet(`<h3>🏗️ 창업하기</h3><div class="sheet-desc">어떤 가게를 차려볼까요? (행동력은 이미 사용되었어요)</div>${opts}`);
}
function doOpenShop(type){
  if(S.job){ addLog('직장에 다니는 동안은 창업할 수 없다.', 'bad'); closeSheet(); render(); return; }
  const def = SHOP_TYPES.find(s=>s.type===type);
  if(S.money < def.cost){ addLog(`자금이 부족해 ${type}을 열 수 없었다. (필요 자금: ${money(def.cost)})`, 'bad'); closeSheet(); render(); return; }
  applyDelta({money:-def.cost});
  S.business = { type: def.type, icon: def.icon, level:1, invested: def.cost };
  stampEvent('NEW BUSINESS', type+' 창업', 'business', '🏪');
  addLog(`${def.icon} ${type}을 창업했다! 이제 사장님이다.`, 'milestone', {money:-def.cost});
  closeSheet(); render();
}
function doExpandBiz(){
  if(!useAP()){ closeSheet(); render(); return; }
  const cost = Math.round(S.business.invested*0.6);
  if(S.money<cost){ addLog('확장 자금이 부족하다.', 'bad'); closeSheet(); render(); return; }
  applyDelta({money:-cost});
  S.business.level++;
  S.business.invested += cost;
  addLog(`${S.business.icon} ${S.business.type}을 확장했다! 이제 Lv.${S.business.level}.`, 'biz', {money:-cost});
  closeSheet(); render();
}
function doCloseBiz(){
  if(!useAP()){ closeSheet(); render(); return; }
  const refund = Math.round(S.business.invested*0.5);
  applyDelta({money:refund});
  addLog(`${S.business.icon} ${S.business.type}을 정리했다. ${money(refund)}을 회수했다.`, 'event', {money:refund});
  S.business = null;
  closeSheet(); render();
}

/* ---------------- REAL ESTATE / CAR ---------------- */
function doBuyRealEstate(type){
  if(!useAP()){ closeSheet(); render(); return; }
  const def = REAL_ESTATE_TYPES.find(r=>r.type===type);
  if(S.assets.realEstate.length>=MAX_PROPERTIES){ addLog('더 이상 부동산을 보유할 수 없다.', 'bad'); closeSheet(); render(); return; }
  if(S.money<def.cost){ addLog(`자금이 부족해 ${type}을 구매할 수 없었다. (필요 자금: ${money(def.cost)})`, 'bad'); closeSheet(); render(); return; }
  applyDelta({money:-def.cost});
  S.assets.realEstate.push({ type:def.type, icon:def.icon, value:def.cost });
  Sound.coin();
  stampEvent('NEW PROPERTY', type+' 매입', 'property', '🏠');
  addLog(`${def.icon} ${type}을 매입했다! 자산 가치는 매년 변동될 수 있다.`, 'milestone', {money:-def.cost});
  closeSheet(); render();
}
function doSellRealEstate(idx){
  if(!useAP()){ closeSheet(); render(); return; }
  Sound.cashOut();
  const r = S.assets.realEstate[idx];
  const fee = Math.round(r.value*0.03);
  const refund = r.value - fee;
  applyDelta({money:refund});
  addLog(`${r.icon} ${r.type}을 ${money(refund)}에 매도했다. (중개수수료 ${money(fee)})`, 'event', {money:refund});
  S.assets.realEstate.splice(idx,1);
  closeSheet(); render();
}
function doBuyCar(type){
  if(!useAP()){ closeSheet(); render(); return; }
  const def = CAR_TYPES.find(c=>c.type===type);
  if(S.assets.cars.length>=MAX_CARS){ addLog('더 이상 차량을 보유할 수 없다.', 'bad'); closeSheet(); render(); return; }
  if(S.money<def.cost){ addLog(`자금이 부족해 ${type}을 구매할 수 없었다. (필요 자금: ${money(def.cost)})`, 'bad'); closeSheet(); render(); return; }
  applyDelta({money:-def.cost, charm:rand(3,8), happy:rand(3,8)});
  S.assets.cars.push({ type:def.type, icon:def.icon, value:def.cost, originalCost:def.cost });
  Sound.coin();
  stampEvent('NEW CAR', type+' 구매', 'car', '🚗');
  addLog(`${def.icon} ${type}을 구매했다! 매력과 행복이 올랐지만, 매년 유지비가 든다.`, 'milestone', {money:-def.cost, charm:5});
  closeSheet(); render();
}
function doSellCar(idx){
  if(!useAP()){ closeSheet(); render(); return; }
  Sound.cashOut();
  const c = S.assets.cars[idx];
  applyDelta({money:c.value});
  addLog(`${c.icon} ${c.type}을 ${money(c.value)}에 팔았다.`, 'event', {money:c.value});
  S.assets.cars.splice(idx,1);
  closeSheet(); render();
}

/* ---------------- STOCKS ---------------- */
function doInvestStock(name){
  if(!useAP()){ closeSheet(); render(); return; }
  const def = STOCK_TYPES.find(s=>s.name===name);
  if(S.money<def.unit){ addLog(`투자금이 부족해 ${name}에 투자할 수 없었다.`, 'bad'); closeSheet(); render(); return; }
  applyDelta({money:-def.unit});
  let holding = S.assets.stocks.find(s=>s.name===name);
  if(holding){ holding.value += def.unit; holding.invested += def.unit; }
  else { S.assets.stocks.push({ name:def.name, icon:def.icon, value:def.unit, invested:def.unit, boughtAtAge:S.age }); }
  addLog(`${def.icon} ${name}에 ${money(def.unit)}을 투자했다.`, 'biz', {money:-def.unit});
  closeSheet(); render();
}
function doSellStock(idx){
  if(!useAP()){ closeSheet(); render(); return; }
  Sound.cashOut();
  const s = S.assets.stocks[idx];
  const returnPct = s.invested>0 ? Math.round((s.value-s.invested)/s.invested*100) : 0;
  const years = Math.max(0, S.age - s.boughtAtAge);
  applyDelta({money:s.value});
  addLog(`${s.icon} ${s.name} 보유분(${years}년 보유, 수익률 ${returnPct>=0?'+':''}${returnPct}%)을 ${money(s.value)}에 매도했다.`, returnPct>=0?'event':'bad', {money:s.value});
  S.assets.stocks.splice(idx,1);
  closeSheet(); render();
}

/* ---------------- COLLECTIBLES ---------------- */
function doBuyCollectible(name){
  if(!useAP()){ closeSheet(); render(); return; }
  const def = COLLECTIBLE_TYPES.find(c=>c.name===name);
  if(S.assets.collectibles.length>=MAX_COLLECTIBLES){ addLog('더 이상 수집품을 보유할 수 없다.', 'bad'); closeSheet(); render(); return; }
  if(S.money<def.cost){ addLog(`자금이 부족해 ${name}을 구매할 수 없었다. (필요 자금: ${money(def.cost)})`, 'bad'); closeSheet(); render(); return; }
  applyDelta({money:-def.cost, happy:rand(2,6)});
  S.assets.collectibles.push({ name:def.name, icon:def.icon, value:def.cost });
  Sound.coin();
  stampEvent('NEW COLLECTIBLE', name+' 구매', 'lottery', '💎');
  addLog(`${def.icon} ${name}을 구매했다! 가치가 크게 오를 수도, 내릴 수도 있다.`, 'milestone', {money:-def.cost});
  closeSheet(); render();
}
function doSellCollectible(idx){
  if(!useAP()){ closeSheet(); render(); return; }
  Sound.cashOut();
  const c = S.assets.collectibles[idx];
  applyDelta({money:c.value});
  addLog(`${c.icon} ${c.name}을 ${money(c.value)}에 매도했다.`, 'event', {money:c.value});
  S.assets.collectibles.splice(idx,1);
  closeSheet(); render();
}

/* ---------------- RANDOM EVENTS ---------------- */
const RANDOM_EVENTS = [
  {min:5,max:99, text:'길을 걷다 지갑을 주웠다.', choices:[
    {label:'주인을 찾아준다', apply:()=>({happy:6, charm:3}), msg:'주인을 찾아주고 감사 인사를 받았다.'},
    {label:'그냥 가진다', apply:()=>({money:rand(30,100), charm:-4}), msg:'지갑 속 돈을 슬쩍 챙겼다.'},
  ]},
  {min:10,max:99, text:'감기에 걸려 몸이 좋지 않다.', choices:[
    {label:'병원에 간다 (30~60만원)', apply:()=>({health:8, money:-rand(30,60)}), msg:'병원에서 치료를 받고 나았다.'},
    {label:'그냥 버틴다', apply:()=>({health:-10}), msg:'참고 버텼더니 더 심해졌다.'},
  ]},
  {min:16,max:99, text:'친구가 복권을 사보라고 권한다.', choices:[
    {label:'복권을 산다', apply:()=>{ if(chance(0.1)) return {money:rand(500,2000)}; return {money:-rand(10,30)}; }, msg:'복권을 샀다.'},
    {label:'사지 않는다', apply:()=>({}), msg:'유혹을 뿌리쳤다.'},
  ]},
  {min:8,max:20, text:'학교에서 친구와 다투었다.', choices:[
    {label:'먼저 사과한다', apply:()=>({happy:4, charm:2}), msg:'화해하고 더 가까워졌다.'},
    {label:'무시한다', apply:()=>({happy:-6}), msg:'서먹한 사이가 되었다.'},
  ]},
  {min:19,max:99, text:'회사(또는 동네)에서 투자 제안을 받았다.', choices:[
    {label:'투자한다', apply:()=>{ if(chance(0.45)) return {money:rand(200,700)}; return {money:-rand(150,400)};}, msg:'제안에 응했다.'},
    {label:'거절한다', apply:()=>({}), msg:'제안을 정중히 거절했다.'},
  ]},
  {min:0,max:99, text:'갑자기 큰 비가 내려 옷이 다 젖었다.', choices:[
    {label:'그냥 웃어넘긴다', apply:()=>({happy:2}), msg:'그냥 웃어넘겼다.'},
    {label:'짜증을 낸다', apply:()=>({happy:-4}), msg:'하루종일 기분이 안 좋았다.'},
  ]},
  {min:20,max:99, text:'오랜 친구에게서 안부 연락이 왔다.', choices:[
    {label:'반갑게 답한다', apply:()=>({happy:5}), msg:'옛 이야기를 나누며 즐거웠다.'},
    {label:'바빠서 무시한다', apply:()=>({happy:-2}), msg:'답장할 겨를이 없었다.'},
  ]},
  {min:12,max:99, text:'몸매/외모 관리에 관심이 생겼다.', choices:[
    {label:'헬스장에 등록한다 (40~90만원)', apply:()=>({charm:6, health:4, money:-rand(40,90)}), msg:'꾸준히 관리를 시작했다.'},
    {label:'그냥 둔다', apply:()=>({}), msg:'특별히 하지 않았다.'},
  ]},
  {min:19,max:99, text:'주변에서 사기성 투자 권유가 들어왔다.', choices:[
    {label:'단칼에 거절한다', apply:()=>({smart:2}), msg:'단호히 거절했다.'},
    {label:'혹시나 하며 투자한다', apply:()=>({money:-rand(100,500)}), msg:'결국 돈을 잃었다.'},
  ]},
  {min:8,max:15, text:'학교 과학경진대회에 나가볼 기회가 생겼다.', choices:[
    {label:'열심히 준비한다', apply:()=>({smart:rand(4,8), happy:-2}), msg:'밤새 준비해서 상을 받았다!'},
    {label:'그냥 넘긴다', apply:()=>({happy:2}), msg:'대신 편하게 쉬었다.'},
  ]},
  {min:8,max:18, text:'같은 반 친구가 괴롭힘을 당하는 걸 목격했다.', choices:[
    {label:'도와준다', apply:()=>({charm:5, happy:4}), msg:'친구를 도와주고 고마운 인사를 들었다.'},
    {label:'모른 척한다', apply:()=>({happy:-5}), msg:'마음이 편치 않았다.'},
  ]},
  {min:9,max:18, text:'장기자랑/특기발표회에 나가게 되었다.', choices:[
    {label:'최선을 다한다', apply:()=>{ if(chance(0.5)) return {charm:rand(6,10), happy:6}; return {happy:-3};}, msg:'무대에 올랐다.'},
    {label:'포기한다', apply:()=>({happy:-2}), msg:'무대에 서지 않았다.'},
  ]},
  {min:19,max:99, text:'헤드헌터에게서 좋은 자리를 제안받았다.', choices:[
    {label:'제안을 받아들인다', apply:()=>{ if(S.job){ const raise=Math.round(S.job.salary*0.3); S.job.salary+=raise; return {happy:5};} return {money:rand(100,300)};}, msg:'좋은 제안이었다.'},
    {label:'거절한다', apply:()=>({}), msg:'지금 자리가 더 좋다고 판단했다.'},
  ]},
  {min:19,max:99, text:'갑자기 교통사고가 났다!', choices:[
    {label:'병원에서 제대로 치료받는다', apply:()=>({health:-rand(5,15), money:-rand(200,500)}), msg:'다행히 크게 다치진 않았다.'},
    {label:'괜찮다며 그냥 넘긴다', apply:()=>({health:-rand(15,30)}), msg:'몸이 계속 좋지 않았다.'},
  ]},
  {min:0,max:99, text:'동네에 큰 화재/재난 소식이 들렸다.', choices:[
    {label:'이웃을 돕는다', apply:()=>({charm:5, happy:3, money:-rand(20,50)}), msg:'다 함께 힘을 모았다.'},
    {label:'내 할 일을 한다', apply:()=>({}), msg:'별 일 없이 지나갔다.'},
  ]},
  {min:19,max:99, text:'친구가 동업을 제안했다.', choices:[
    {label:'함께 한다', apply:()=>{ if(chance(0.4)) return {money:rand(300,900)}; return {money:-rand(200,600)};}, msg:'동업에 뛰어들었다.'},
    {label:'혼자 하는게 낫다고 판단한다', apply:()=>({smart:2}), msg:'신중하게 거절했다.'},
  ]},
  {min:0,max:99, text:'우연히 길에서 옛 친구를 만났다.', choices:[
    {label:'반갑게 인사한다', apply:()=>({happy:4, charm:2}), msg:'반가운 재회였다.'},
    {label:'바빠서 눈을 피한다', apply:()=>({happy:-1}), msg:'그냥 지나쳤다.'},
  ]},
  {min:19,max:60, text:'재택근무/휴가 기회가 생겼다.', choices:[
    {label:'푹 쉰다', apply:()=>({happy:rand(6,12), health:rand(2,6)}), msg:'꿀맛 같은 휴식을 취했다.'},
    {label:'다른 일을 더 한다', apply:()=>({money:rand(50,150), health:-3}), msg:'대신 부수입을 챙겼다.'},
  ]},
  {min:13,max:19, text:'짝사랑하던 친구에게 고백할 기회가 생겼다.', choices:[
    {label:'용기내어 고백한다', apply:()=>{ if(chance(0.5)) return {happy:rand(8,15)}; return {happy:-rand(4,8)};}, msg:'큰 용기를 냈다.'},
    {label:'그냥 마음에 담아둔다', apply:()=>({happy:-1}), msg:'다음 기회를 기다리기로 했다.'},
  ]},
  {min:25,max:99, text:'건강검진에서 주의 소견이 나왔다.', choices:[
    {label:'생활습관을 바로 고친다', apply:()=>({health:rand(6,12), happy:-2}), msg:'식단과 운동을 관리하기 시작했다.'},
    {label:'별일 아니라며 넘긴다', apply:()=>({health:-rand(4,10)}), msg:'그다지 신경쓰지 않았다.'},
  ]},
  {min:0,max:99, text:'SNS에 올린 게시물이 화제가 되었다.', choices:[
    {label:'즐긴다', apply:()=>({charm:rand(3,8), happy:5}), msg:'많은 관심을 받아 기분이 좋았다.'},
    {label:'부담스러워 게시물을 지운다', apply:()=>({happy:-2}), msg:'조용히 지내는 게 편했다.'},
  ]},
  {min:19,max:99, text:'가까운 사람이 창업 투자를 요청했다.', choices:[
    {label:'믿고 투자한다', apply:()=>{ if(chance(0.35)) return {money:rand(400,1200)}; return {money:-rand(300,700)};}, msg:'중요한 결정을 내렸다.'},
    {label:'거절한다', apply:()=>({happy:-2}), msg:'미안하지만 거절했다.'},
  ]},
  {min:0,max:99, text:'이상한 꿈을 꿔서 하루 종일 신경이 쓰인다.', choices:[
    {label:'별일 아니라고 넘긴다', apply:()=>({happy:1}), msg:'금방 잊어버렸다.'},
    {label:'꿈해몽을 찾아본다', apply:()=>({happy:3, smart:1}), msg:'재미로 찾아보며 하루를 보냈다.'},
  ]},
  {min:30,max:99, text:'동창회에서 다들 잘 살고 있는 모습을 봤다.', choices:[
    {label:'자극을 받아 더 열심히 산다', apply:()=>({smart:3, happy:-2}), msg:'새로운 목표가 생겼다.'},
    {label:'비교하지 않고 내 삶에 집중한다', apply:()=>({happy:4}), msg:'마음이 한결 편해졌다.'},
  ]},

  /* ---- 날씨/계절 ---- */
  {min:0,max:99, text:'기록적인 폭염이 찾아왔다.', choices:[
    {label:'시원한 카페로 피신한다 (20~40만원)', apply:()=>({happy:6, money:-rand(20,40)}), msg:'에어컨 바람에 살 것 같았다.'},
    {label:'그냥 버틴다', apply:()=>({health:-7, happy:-3}), msg:'더위에 지쳐 하루를 힘겹게 보냈다.'},
  ]},
  {min:0,max:99, text:'매서운 한파가 찾아와 손발이 꽁꽁 얼었다.', choices:[
    {label:'따뜻한 옷을 산다 (30~70만원)', apply:()=>({happy:4, health:2, money:-rand(30,70)}), msg:'든든하게 챙겨 입고 나갔다.'},
    {label:'참고 다닌다', apply:()=>({health:-6}), msg:'감기 기운이 살짝 돌았다.'},
  ]},
  {min:0,max:99, text:'미세먼지가 최악 수준이라는 경보가 떴다.', choices:[
    {label:'마스크를 쓰고 외출을 줄인다', apply:()=>({health:3, happy:-1}), msg:'조심한 덕에 큰 탈은 없었다.'},
    {label:'평소처럼 지낸다', apply:()=>({health:-5}), msg:'기침이 며칠 계속됐다.'},
  ]},
  {min:0,max:99, text:'폭설로 온 동네가 마비되었다.', choices:[
    {label:'눈사람을 만들며 즐긴다', apply:()=>({happy:8}), msg:'오랜만에 동심으로 돌아간 기분이었다.'},
    {label:'길이 막혀 짜증이 났다', apply:()=>({happy:-5, health:-2}), msg:'미끄러운 길에 몇 번이나 넘어질 뻔했다.'},
  ]},
  {min:0,max:99, text:'퇴근길/하굣길에 예쁜 무지개를 봤다.', choices:[
    {label:'사진을 찍어 간직한다', apply:()=>({happy:5}), msg:'작은 행복을 느낀 하루였다.'},
    {label:'그냥 지나친다', apply:()=>({}), msg:'별 생각 없이 지나쳤다.'},
  ]},

  /* ---- 기술/SNS ---- */
  {min:14,max:99, text:'최신 스마트폰이 출시되어 눈길이 간다.', choices:[
    {label:'큰맘 먹고 구매한다 (300~700만원)', apply:()=>({happy:8, charm:5, money:-rand(300,700)}), msg:'새 폰을 손에 쥐니 기분이 좋았다.'},
    {label:'기존 것을 계속 쓴다', apply:()=>({money:rand(0,0)}), msg:'돈을 아끼기로 했다.'},
  ]},
  {min:14,max:99, text:'유용해 보이는 온라인 강의를 추천받았다.', choices:[
    {label:'수강한다 (50~120만원)', apply:()=>({smart:rand(5,10), money:-rand(50,120)}), msg:'새로운 지식을 얻었다.'},
    {label:'패스한다', apply:()=>({}), msg:'다음 기회에 듣기로 했다.'},
  ]},
  {min:14,max:99, text:'SNS 계정이 해킹당해 이상한 게시물이 올라왔다.', choices:[
    {label:'바로 대응해 계정을 지킨다', apply:()=>({smart:4, happy:-3}), msg:'침착하게 비밀번호를 바꾸고 신고했다.'},
    {label:'방치한다', apply:()=>({money:-rand(50,200), happy:-6}), msg:'개인정보가 유출되어 피해를 입었다.'},
  ]},
  {min:10,max:99, text:'내가 올린 영상/사진이 온라인에서 소소하게 화제가 됐다.', choices:[
    {label:'재미있게 즐긴다', apply:()=>({charm:rand(4,9), happy:6}), msg:'주변에서 알아보는 사람도 생겼다.'},
    {label:'부담스러워 비공개로 돌린다', apply:()=>({happy:-2}), msg:'조용히 지내는 게 편했다.'},
  ]},

  /* ---- 직장 (재직중일 때만) ---- */
  {min:19,max:99, cond:S=>!!S.job, text:'회사 회식 자리가 잡혔다.', choices:[
    {label:'참석해서 사람들과 어울린다', apply:()=>({charm:rand(4,8), health:-3}), msg:'동료들과 가까워졌지만 몸은 조금 힘들었다.'},
    {label:'빠지고 집에서 쉰다', apply:()=>({happy:-3, health:3}), msg:'눈치가 보였지만 푹 쉬었다.'},
  ]},
  {min:19,max:99, cond:S=>!!S.job, text:'상사와 의견 충돌이 생겼다.', choices:[
    {label:'차분히 대화로 조율한다', apply:()=>({charm:4, smart:2}), msg:'대화 끝에 오해를 풀었다.'},
    {label:'꾹 참고 넘긴다', apply:()=>({happy:-7}), msg:'속으로만 스트레스를 삭였다.'},
  ]},
  {min:19,max:99, cond:S=>!!S.job, text:'연속으로 야근이 이어지고 있다.', choices:[
    {label:'책임감을 갖고 버틴다', apply:()=>({money:rand(50,150), health:-8, happy:-5}), msg:'수당은 받았지만 몸이 축났다.'},
    {label:'상사에게 조율을 요청한다', apply:()=>({happy:3, smart:1}), msg:'업무량을 조금 줄일 수 있었다.'},
  ]},
  {min:19,max:99, cond:S=>!!S.job, text:'사내 아이디어 공모전에 참여할 기회가 생겼다.', choices:[
    {label:'열심히 준비해서 제출한다', apply:()=>{ if(chance(0.4)) return {money:rand(100,300), smart:5}; return {smart:3, happy:-2};}, msg:'며칠 밤을 새워 준비했다.'},
    {label:'참여하지 않는다', apply:()=>({}), msg:'이번엔 그냥 지나가기로 했다.'},
  ]},

  /* ---- 사업 (창업 중일 때만) ---- */
  {min:19,max:99, cond:S=>!!S.business, text:'가게 근처에 강력한 경쟁 매장이 새로 생겼다.', choices:[
    {label:'마케팅에 투자해 손님을 지킨다 (100~250만원)', apply:()=>({money:-rand(100,250), happy:-2}), msg:'홍보에 힘써 단골을 지켜냈다.'},
    {label:'지켜보기만 한다', apply:()=>({money:-rand(150,400)}), msg:'손님이 눈에 띄게 줄었다.'},
  ]},
  {min:19,max:99, cond:S=>!!S.business, text:'우리 가게가 지역 맛집/인기점 리스트에 소개되었다!', choices:[
    {label:'기쁘게 손님을 맞이한다', apply:()=>({money:rand(200,500), happy:8}), msg:'매출이 눈에 띄게 올랐다.'},
    {label:'갑자기 몰릴 손님이 부담스럽다', apply:()=>({happy:-3, health:-3}), msg:'몸은 힘들었지만 나쁘지 않았다.'},
  ]},
  {min:19,max:99, cond:S=>!!S.business, text:'가게 아르바이트생과 트러블이 생겼다.', choices:[
    {label:'대화로 원만히 해결한다', apply:()=>({charm:3, happy:-1}), msg:'서로 오해를 풀었다.'},
    {label:'그냥 내보낸다', apply:()=>({money:-rand(50,150), happy:-4}), msg:'급하게 새 사람을 구해야 했다.'},
  ]},

  /* ---- 자녀 (자녀가 있을 때만) ---- */
  {min:0,max:99, cond:S=>S.kids.length>0, text:'아이가 학교에서 상을 받아왔다.', choices:[
    {label:'크게 축하해준다 (20~50만원)', apply:()=>({happy:rand(8,14), money:-rand(20,50)}), msg:'가족 모두 함께 기뻐했다.'},
    {label:'칭찬만 해준다', apply:()=>({happy:5}), msg:'아이가 뿌듯해했다.'},
  ]},
  {min:0,max:99, cond:S=>S.kids.length>0, text:'아이가 열이 나서 병원에 데려가야 한다.', choices:[
    {label:'바로 병원에 데려간다 (50~150만원)', apply:()=>({money:-rand(50,150), happy:-2}), msg:'다행히 금방 회복했다.'},
    {label:'집에서 지켜본다', apply:()=>({happy:-6}), msg:'밤새 걱정하며 지켜봤다.'},
  ]},
  {min:0,max:99, cond:S=>S.kids.some(k=>k.age>=10), text:'아이가 사춘기가 왔는지 부쩍 반항이 늘었다.', choices:[
    {label:'차분히 대화를 시도한다', apply:()=>({happy:4, charm:2}), msg:'속마음을 조금 들을 수 있었다.'},
    {label:'화를 내며 다그친다', apply:()=>({happy:-7}), msg:'사이가 더 서먹해졌다.'},
  ]},

  /* ---- 반려동물 (있을 때만) ---- */
  {min:0,max:99, cond:S=>!!S.pet, text:'반려동물이 갑자기 아파 보인다.', choices:[
    {label:'동물병원에 데려간다 (40~100만원)', apply:()=>({happy:6, money:-rand(40,100)}), msg:'다행히 금방 나았다.'},
    {label:'며칠 더 지켜본다', apply:()=>({happy:-5}), msg:'괜히 마음이 쓰였다.'},
  ]},
  {min:0,max:99, cond:S=>!!S.pet, text:'반려동물이 집안 물건을 엉망으로 만들어놨다.', choices:[
    {label:'웃어넘긴다', apply:()=>({happy:4}), msg:'그러려니 하고 치웠다.'},
    {label:'혼을 낸다', apply:()=>({happy:-3}), msg:'혼내고 나니 마음이 좋지 않았다.'},
  ]},

  /* ---- 금융 ---- */
  {min:19,max:99, text:'예금 이자가 생각보다 짭짤하게 들어왔다.', choices:[
    {label:'기분 좋게 받는다', apply:()=>({money:rand(20,80), happy:2}), msg:'작지만 쏠쏠한 수입이었다.'},
    {label:'그대로 재예치한다', apply:()=>({smart:1}), msg:'복리의 힘을 믿어보기로 했다.'},
  ]},
  {min:14,max:99, text:'안 쓰는 물건을 중고로 팔아볼까 생각이 들었다.', choices:[
    {label:'중고거래로 정리한다', apply:()=>({money:rand(30,120)}), msg:'생각보다 짭짤하게 팔렸다.'},
    {label:'그냥 놔둔다', apply:()=>({}), msg:'귀찮아서 미뤄두었다.'},
  ]},
  {min:19,max:99, text:'예상치 못한 세금 고지서가 날아왔다.', choices:[
    {label:'바로 납부한다', apply:()=>({money:-rand(100,300)}), msg:'깔끔하게 처리했다.'},
    {label:'이의를 제기해본다', apply:()=>{ if(chance(0.4)) return {money:-rand(20,60), smart:2}; return {money:-rand(150,350)};}, msg:'절차를 알아보았다.'},
  ]},
  {min:19,max:99, text:'그럴듯한 보이스피싱 전화를 받았다.', choices:[
    {label:'바로 끊고 신고한다', apply:()=>({smart:4}), msg:'침착하게 대응해 피해를 막았다.'},
    {label:'혹시나 하고 정보를 알려준다', apply:()=>({money:-rand(200,600)}), msg:'뒤늦게 사기임을 깨달았다.'},
  ]},
  {min:19,max:99, cond:S=>S.assets.cars.length>0, text:'운전 중 과속으로 단속에 걸렸다.', choices:[
    {label:'벌금을 낸다', apply:()=>({money:-rand(60,150)}), msg:'깨끗하게 인정하고 냈다.'},
    {label:'다음부터 조심하기로 다짐한다', apply:()=>({money:-rand(60,150), smart:1}), msg:'앞으로는 규정 속도를 지키기로 했다.'},
  ]},

  /* ---- 법/이웃 ---- */
  {min:20,max:99, text:'법원에서 배심원/증인 출석 요청서가 왔다.', choices:[
    {label:'참석해서 시민의 의무를 다한다', apply:()=>({charm:3, happy:-2}), msg:'새로운 경험이었다.'},
    {label:'사정을 설명하고 불참한다', apply:()=>({money:-rand(20,50)}), msg:'약간의 과태료를 냈다.'},
  ]},
  {min:19,max:99, text:'윗집/아랫집과 층간소음 문제가 생겼다.', choices:[
    {label:'직접 찾아가 대화로 푼다', apply:()=>({charm:4, happy:-2}), msg:'서로 조심하기로 하고 마무리됐다.'},
    {label:'관리실에 민원을 넣는다', apply:()=>({happy:-4}), msg:'해결까지 시간이 좀 걸렸다.'},
  ]},

  /* ---- 기묘하고 재미있는 이벤트 ---- */
  {min:16,max:99, text:'우연히 길거리 캐스팅으로 방송 출연 제안을 받았다.', choices:[
    {label:'출연해본다', apply:()=>{ if(chance(0.5)) return {charm:rand(10,18), happy:8}; return {happy:-3};}, msg:'큰 결심을 하고 카메라 앞에 섰다.'},
    {label:'거절하고 평범한 일상을 지킨다', apply:()=>({happy:2}), msg:'조용한 삶이 더 편했다.'},
  ]},
  {min:0,max:99, text:'재미로 오늘의 별자리 운세를 봤다.', choices:[
    {label:'좋은 운세라 믿고 기분 좋게 지낸다', apply:()=>({happy:4}), msg:'괜히 하루 종일 기분이 좋았다.'},
    {label:'나쁜 운세라 조심하며 지낸다', apply:()=>({happy:-2, smart:1}), msg:'괜히 신경이 쓰였다.'},
  ]},
  {min:19,max:99, cond:S=>!S.relationship, text:'예전에 좋아했던 사람이 SNS로 연락을 해왔다.', choices:[
    {label:'반갑게 답장한다', apply:()=>({happy:rand(5,10)}), msg:'옛 추억을 떠올리며 대화를 나눴다.'},
    {label:'답장하지 않는다', apply:()=>({}), msg:'지금은 그냥 지나간 인연으로 남기기로 했다.'},
  ]},
  {min:8,max:99, text:'누군가 즉석 복권을 선물로 줬다.', choices:[
    {label:'바로 긁어본다', apply:()=>{ if(chance(0.15)) return {money:rand(100,500)}; return {happy:1};}, msg:'긁는 순간 두근거렸다.'},
    {label:'기념으로 간직한다', apply:()=>({happy:2}), msg:'서랍 속에 잘 넣어두었다.'},
  ]},
  {min:10,max:99, text:'길에서 우연히 유명인을 목격했다.', choices:[
    {label:'다가가서 인사/사진을 요청한다', apply:()=>({happy:6, charm:2}), msg:'좋은 추억이 생겼다.'},
    {label:'멀리서 조용히 지켜본다', apply:()=>({happy:3}), msg:'괜히 신기해서 한동안 쳐다봤다.'},
  ]},

  /* ---- 건강/체력 ---- */
  {min:16,max:99, text:'지역 마라톤 대회 참가 제안을 받았다.', choices:[
    {label:'도전해본다', apply:()=>({health:rand(6,12), charm:4, happy:-2}), msg:'힘들었지만 완주의 기쁨을 느꼈다.'},
    {label:'무리라고 판단하고 거절한다', apply:()=>({happy:1}), msg:'다음을 기약했다.'},
  ]},
  {min:0,max:99, text:'갑자기 응급실에 가야 하는 사고가 있었다.', choices:[
    {label:'바로 병원에서 제대로 치료받는다', apply:()=>({health:-rand(5,10), money:-rand(150,400)}), msg:'다행히 큰 문제는 없었다.'},
    {label:'괜찮다고 버틴다', apply:()=>({health:-rand(15,25)}), msg:'며칠간 몸 상태가 안 좋았다.'},
  ]},
  {min:0,max:99, text:'상한 음식을 먹고 식중독에 걸렸다.', choices:[
    {label:'병원에 간다 (30~70만원)', apply:()=>({health:6, money:-rand(30,70)}), msg:'약을 먹고 금방 나았다.'},
    {label:'집에서 쉬며 버틴다', apply:()=>({health:-10}), msg:'며칠 동안 고생했다.'},
  ]},
  {min:14,max:99, text:'요즘 밤에 잠이 잘 오지 않는다.', choices:[
    {label:'수면 클리닉에 가본다 (50~100만원)', apply:()=>({health:5, happy:3, money:-rand(50,100)}), msg:'전문가의 도움으로 한결 나아졌다.'},
    {label:'그냥 참고 지낸다', apply:()=>({health:-5, happy:-3}), msg:'피곤함이 계속 쌓였다.'},
  ]},

  /* ---- 여행/외출 ---- */
  {min:19,max:99, text:'여행지에서 지갑을 잃어버렸다.', choices:[
    {label:'바로 카드사에 신고한다', apply:()=>({smart:3, happy:-3}), msg:'큰 피해 없이 정리할 수 있었다.'},
    {label:'여행이 끝난 뒤 처리하려 미룬다', apply:()=>({money:-rand(100,300)}), msg:'그 사이 카드가 도용당했다.'},
  ]},
  {min:19,max:99, text:'타려던 비행기/기차가 갑자기 연착됐다.', choices:[
    {label:'라운지에서 여유롭게 기다린다 (30~60만원)', apply:()=>({happy:4, money:-rand(30,60)}), msg:'느긋하게 기다리니 나쁘지 않았다.'},
    {label:'그냥 대기줄에서 기다린다', apply:()=>({happy:-5}), msg:'지치고 짜증이 났다.'},
  ]},

  /* ---- 도난/침입 ---- */
  {min:14,max:99, cat:'danger', emoji:'🕵️', text:'집에 누군가 몰래 침입해 물건을 훔쳐갔다!', choices:[
    {label:'경찰에 신고하고 보험 처리한다', apply:()=>({money:-rand(50,150), happy:-4}), msg:'다행히 피해를 조금 줄일 수 있었다.'},
    {label:'그냥 넘어간다', apply:()=>({money:-rand(200,500), happy:-8}), msg:'귀중품을 잃어버려 속이 많이 상했다.'},
  ]},
  {min:14,max:99, cat:'danger', emoji:'🧤', text:'누군가 내 가방/차량을 노리는 걸 목격했다.', choices:[
    {label:'큰 소리로 위협해 쫓아낸다', apply:()=>({charm:2, happy:2}), msg:'침착하게 대처해 피해를 막았다.'},
    {label:'무서워서 그냥 지나친다', apply:()=>({happy:-3}), msg:'놀란 가슴을 쓸어내렸다.'},
  ]},

  /* ---- 천재지변 ---- */
  {min:0,max:99, cat:'danger2', emoji:'🌪️', text:'강력한 태풍이 마을을 휩쓸고 지나갔다.', choices:[
    {label:'미리 대비해둔 덕에 피해가 적었다', apply:()=>{ const hasRE=S.assets.realEstate.length>0; if(hasRE){ const r=pick(S.assets.realEstate); r.value=Math.max(100,Math.round(r.value*0.95)); } return {happy:-2, money:-rand(20,60)};}, msg:'다행히 큰 피해는 면했다.'},
    {label:'미처 대비하지 못해 피해를 입었다', apply:()=>{ const hasRE=S.assets.realEstate.length>0; if(hasRE){ const r=pick(S.assets.realEstate); r.value=Math.max(100,Math.round(r.value*0.85)); return {happy:-6};} return {money:-rand(150,400), happy:-6};}, msg:'복구하는 데 시간이 걸렸다.'},
  ]},
  {min:0,max:99, cat:'danger2', emoji:'🌊', text:'갑작스러운 폭우로 동네 일부가 침수됐다.', choices:[
    {label:'이웃들과 함께 물을 퍼내며 복구한다', apply:()=>({charm:4, happy:-3, health:-3}), msg:'다 함께 힘을 모아 복구했다.'},
    {label:'안전한 곳으로 대피한다', apply:()=>({money:-rand(30,80), happy:-2}), msg:'무사히 대피해 큰 탈은 없었다.'},
  ]},
  {min:0,max:99, cat:'danger2', emoji:'🏚️', text:'인근에서 지진이 발생해 다들 불안에 떨었다.', choices:[
    {label:'침착하게 대피 매뉴얼대로 행동한다', apply:()=>({smart:3, happy:-3}), msg:'다행히 큰 피해 없이 지나갔다.'},
    {label:'당황해서 우왕좌왕한다', apply:()=>({happy:-6, health:-3}), msg:'놀란 마음이 며칠간 가시지 않았다.'},
  ]},

  /* ---- 인생역전 복권 ---- */
  {min:19,max:99, cat:'lottery', emoji:'🎉', text:'믿을 수 없게도, 사두었던 로또가 1등에 당첨됐다!!', choices:[
    {label:'믿기지 않지만 당첨금을 받는다', apply:()=>({money:rand(5000,15000), happy:rand(20,30)}), msg:'인생이 하루아침에 바뀌었다.'},
    {label:'혹시 몰라 조용히 숨긴다', apply:()=>({money:rand(4000,12000), happy:rand(10,20)}), msg:'조용히 인출해 티 나지 않게 지냈다.'},
  ]},

  /* ---- 몸싸움/시비 ---- */
  {min:14,max:99, cat:'social', emoji:'🥊', text:'길에서 누군가와 시비가 붙어 몸싸움 직전까지 갔다.', choices:[
    {label:'침착하게 대화로 상황을 진정시킨다', apply:()=>({charm:5, happy:-2}), msg:'다행히 큰 싸움 없이 마무리됐다.'},
    {label:'참지 못하고 몸싸움을 벌인다', apply:()=>({health:-rand(8,18), money:-rand(50,150), charm:-4}), msg:'경찰까지 출동하는 소동이 벌어졌다.'},
  ]},
  {min:14,max:99, cat:'social', emoji:'😡', text:'가까운 친구와 크게 다투고 말았다.', choices:[
    {label:'먼저 연락해서 화해를 청한다', apply:()=>({happy:5, charm:3}), msg:'오히려 사이가 더 돈독해졌다.'},
    {label:'자존심 때문에 연락하지 않는다', apply:()=>({happy:-8}), msg:'한동안 마음이 무거웠다.'},
  ]},

  /* ---- 소소한 행운/불행 ---- */
  {min:0,max:99, cat:'generic', emoji:'🍀', text:'별거 아닌 하루였지만 이상하게 운이 좋았다.', choices:[
    {label:'행운을 만끽한다', apply:()=>({happy:5, money:rand(10,40)}), msg:'작은 행운들이 겹쳐 기분 좋은 하루였다.'},
    {label:'별로 신경쓰지 않는다', apply:()=>({happy:1}), msg:'평범하게 하루를 보냈다.'},
  ]},
  {min:0,max:99, cat:'generic', emoji:'🙃', text:'별거 아닌 하루였는데 하필 일이 계속 꼬였다.', choices:[
    {label:'그냥 웃어넘긴다', apply:()=>({happy:-2}), msg:'액땜했다고 생각하기로 했다.'},
    {label:'괜히 짜증을 낸다', apply:()=>({happy:-6}), msg:'기분이 계속 나빴다.'},
  ]},

  /* ---- 스토리 체인: 이 선택은 내년에도 이어지는 이야기로 연결된다 ---- */
  {min:19,max:99, cat:'business', emoji:'🤝', text:'친한 친구가 진지하게 동업을 제안해왔다. 함께 작은 사업을 시작해보자고 한다.', choices:[
    {label:'함께 시작해본다', apply:()=>({money:-rand(100,300), happy:3, _chain:'startup'}), msg:'설레는 마음으로 함께 하기로 했다.'},
    {label:'조심스러워 거절한다', apply:()=>({smart:2}), msg:'신중하게 거절했다.'},
  ]},
  {min:22,max:99, cat:'work', emoji:'🧑‍🏫', text:'직장 선배가 진심 어린 조언을 해주며 종종 챙겨주기 시작했다.', choices:[
    {label:'선배의 조언을 마음에 새긴다', apply:()=>({happy:3, smart:2, _chain:'mentor'}), msg:'좋은 인연이 될 것 같은 예감이 들었다.'},
    {label:'적당히 거리를 둔다', apply:()=>({}), msg:'가볍게 흘려들었다.'},
  ]},
];
function maybeRandomEvent(){
  const pool = RANDOM_EVENTS.filter(e=>S.age>=e.min && S.age<=e.max && (!e.cond || e.cond(S)));
  if(!pool.length || !chance(0.45)) return;
  const ev = pick(pool);
  const {cat, emoji} = categorize(ev);
  const html = ev.choices.map((c,i)=>optionRow('❓', c.label, '', `resolveEvent(${RANDOM_EVENTS.indexOf(ev)},${i})`)).join('');
  setSheetCloseable(false);
  document.getElementById('sheetContent').innerHTML = `${illustrationCard(cat, emoji)}<h3>❗ 예상치 못한 일</h3><div class="sheet-desc">${ev.text}</div>${html}`;
  document.getElementById('sheetBackdrop').classList.add('show');
}
function resolveEvent(evIdx, choiceIdx){
  const ev = RANDOM_EVENTS[evIdx];
  const c = ev.choices[choiceIdx];
  const delta = c.apply();
  applyDelta(delta);
  const cls = (delta.money && delta.money<0) || (delta.health && delta.health<0) ? 'bad' : 'event';
  addLog(ev.text + ' → ' + c.msg, cls, delta);
  if(delta._chain){
    S.activeChains.push({id:delta._chain, step:0, dueAge:S.age+1});
  }
  closeSheet();
  render();
}

/* ---------------- STORY CHAINS ---------------- */
// multi-year follow-up events: a normal random-event choice can kick one off by
// returning {_chain:'id'} from its apply(); the chain then resumes on a later year.
const CHAIN_DEFS = {
  startup: [
    { text:'작년에 함께하기로 한 동업 프로젝트, 최근 상황이 궁금해진다.', choices:[
        {label:'추가로 투자해 힘을 보탠다', apply:()=>{ if(chance(0.5)) return {money:rand(400,1000), happy:4}; return {money:-rand(200,500)};}, msg:'과감하게 더 투자했다.'},
        {label:'지켜보기만 한다', apply:()=>{ if(chance(0.5)) return {money:rand(100,300)}; return {money:-rand(50,150)};}, msg:'조용히 결과를 지켜봤다.'},
      ]},
  ],
  mentor: [
    { text:'예전에 조언을 구했던 선배가 좋은 자리를 소개해주고 싶다며 연락해왔다.', choices:[
        {label:'적극적으로 만나본다', apply:()=>{ if(S.job){ const raise=Math.round((S.job.salary||100)*0.25); S.job.salary=(S.job.salary||100)+raise; return {happy:6, charm:2};} return {money:rand(150,350), charm:3};}, msg:'선배 덕분에 좋은 기회를 얻었다.'},
        {label:'지금 자리가 편해서 넘긴다', apply:()=>({happy:-1}), msg:'정중히 사양했다.'},
      ]},
  ],
};
function maybeChainEvent(){
  const idx = S.activeChains.findIndex(ch=>ch.dueAge<=S.age);
  if(idx===-1) return false;
  const chain = S.activeChains[idx];
  const def = CHAIN_DEFS[chain.id];
  const step = def[chain.step];
  if(!step){ S.activeChains.splice(idx,1); return false; }
  const html = step.choices.map((c,i)=>optionRow('📖', c.label, '', `resolveChainStep(${idx},${i})`)).join('');
  setSheetCloseable(false);
  document.getElementById('sheetContent').innerHTML = `${illustrationCard('generic','📖')}<h3>📖 이어지는 이야기</h3><div class="sheet-desc">${step.text}</div>${html}`;
  document.getElementById('sheetBackdrop').classList.add('show');
  return true;
}
function resolveChainStep(chainIdx, choiceIdx){
  const chain = S.activeChains[chainIdx];
  const def = CHAIN_DEFS[chain.id];
  const step = def[chain.step];
  const c = step.choices[choiceIdx];
  const delta = c.apply();
  applyDelta(delta);
  const cls = (delta.money && delta.money<0) || (delta.health && delta.health<0) ? 'bad' : 'event';
  addLog(step.text + ' → ' + c.msg, cls, delta);
  chain.step++;
  if(chain.step >= def.length){
    S.activeChains.splice(chainIdx,1);
    S.completedChains = (S.completedChains||0)+1;
  } else {
    chain.dueAge = S.age+1;
  }
  closeSheet();
  render();
}

/* ---------------- NEXT YEAR / TICK ---------------- */
function nextYear(){
  if(!S.alive) return;
  Sound.click();
  S.age++;

  // reset action points for the new year
  S.apMax = apMaxForAge(S.age);
  S.ap = S.apMax;

  // passive stat drift
  applyDelta({ health:-rand(0,2), happy:-rand(0,2) });

  // job passive tiny income already handled by manual work; but give baseline small salary tick for realism if employed and player forgot to work
  if(S.job){
    // small passive stress
  }

  // real estate appreciation (or occasional dip) — 토지는 변동성은 낮지만 장기 상승 기대값이 더 높음
  let totalRent = 0;
  S.assets.realEstate.forEach(r=>{
    let growth;
    if(r.type==='토지') growth = -0.01 + Math.random()*0.14; // -1% ~ +13%
    else growth = -0.02 + Math.random()*0.10; // -2% ~ +8%
    r.value = Math.max(100, Math.round(r.value * (1+growth)));
    if(RENTAL_REAL_ESTATE.includes(r.type)){
      const rent = Math.round(r.value*0.045);
      totalRent += rent;
    }
  });
  if(totalRent>0){
    S.money += totalRent;
    addLog(`🏢 보유한 상가/건물에서 임대수익이 들어왔다.`, 'biz', {money:totalRent});
  }
  // car depreciation + upkeep cost
  S.assets.cars.forEach(c=>{
    const drop = 0.05 + Math.random()*0.10; // 5% ~ 15% depreciation
    c.value = Math.max(Math.round(c.originalCost*0.05), Math.round(c.value*(1-drop)));
    const upkeep = Math.round(c.value*0.03) + rand(10,30);
    S.money -= upkeep;
  });
  // property tax (재산세/종합부동산세) — 1가구 1주택은 낮은 세율, 다주택일수록 세율이 오른다
  if(S.assets.realEstate.length>0){
    const count = S.assets.realEstate.length;
    const rate = count<=1 ? 0.003 : count===2 ? 0.008 : 0.018;
    const totalValue = S.assets.realEstate.reduce((a,r)=>a+r.value,0);
    const propTax = Math.round(totalValue*rate);
    if(propTax>0){
      S.money -= propTax;
      const label = count<=1 ? '1가구 1주택(낮은 세율)' : count===2 ? '1가구 2주택(세율 인상)' : `다주택자 ${count}채(중과세율)`;
      addLog(`🧾 재산세가 부과됐다. [${label}] ${money(propTax)}이 빠져나갔다.`, 'tax', {money:-propTax});
    }
  }
  // car tax (자동차세)
  if(S.assets.cars.length>0){
    const carTax = S.assets.cars.reduce((a,c)=>a+Math.round(c.value*0.02),0);
    if(carTax>0){
      S.money -= carTax;
      addLog(`🚗 자동차세가 부과됐다. ${money(carTax)}이 빠져나갔다.`, 'tax', {money:-carTax});
    }
  }
  // stock volatility — now centered on each stock's expected annual return (drift), not just symmetric noise
  S.assets.stocks.forEach(s=>{
    const def = STOCK_TYPES.find(t=>t.name===s.name);
    const vol = def? def.volatility : 0.2;
    const drift = def? def.drift : 0.05;
    const change = drift + (Math.random()*2-1) * vol;
    s.value = Math.max(0, Math.round(s.value * (1+change)));
  });
  S.assets.stocks = S.assets.stocks.filter(s=>s.value>0);
  // collectibles — 변동성이 크고, 드물게 경매에서 대박이 나기도 한다
  S.assets.collectibles.forEach(c=>{
    if(chance(0.06)){
      c.value = Math.round(c.value * (1.5+Math.random()*1.5));
      addLog(`✨ ${c.icon} ${c.name}이 경매에서 예상보다 훨씬 높은 값을 받을 수 있는 상태가 되었다!`, 'event');
    } else {
      const change = -0.15 + Math.random()*0.30; // -15% ~ +15%
      c.value = Math.max(100, Math.round(c.value * (1+change)));
    }
  });

  // business revenue — this is the store owner's main income (replaces a salary since job & business are mutually exclusive)
  if(S.business){
    const luck = 0.6 + Math.random()*0.9; // 0.6 ~ 1.5
    const revenue = Math.round(S.business.invested * 0.3 * S.business.level * luck);
    S.money += revenue;
    if(chance(0.12)){
      const loss = Math.round(S.business.invested*0.15);
      S.money -= loss;
      addLog(`⚠️ ${S.business.type}에 어려움이 생겨 손실이 발생했다. (매출 ${money(revenue)} - 손실 ${money(loss)})`, 'bad', {money:revenue-loss});
    } else {
      addLog(`${S.business.icon} ${S.business.type} 운영 수익이 들어왔다.`, 'biz', {money:revenue});
    }
  }

  // relationship affection decays slightly if married and no interaction (soft)
  if(S.relationship){
    S.relationship.affection = clamp(S.relationship.affection - rand(0,3), 0, 100);
    if(S.relationship.affection<=0 && S.relationship.stage==='dating'){
      addLog(`${S.relationship.name}님과의 사이가 소원해져 결국 헤어졌다.`, 'bad');
      S.relationship = null;
    }
  }

  // kids aging
  S.kids.forEach(k=>{ k.age++; });
  const grownUp = S.kids.filter(k=>k.age>=19);
  if(grownUp.length){
    grownUp.forEach(k=>addLog(`${k.gender==='남'?'아들':'딸'} ${k.name}가 어른이 되어 독립했다.`, 'milestone'));
    S.kids = S.kids.filter(k=>k.age<19);
  }
  // small childcare cost
  const youngKids = S.kids.filter(k=>k.age<19).length;
  if(youngKids>0){
    const cost = youngKids*rand(20,60);
    S.money -= cost;
  }

  // pet aging flavor
  if(S.pet && chance(0.15)){
    addLog(`${S.pet.icon} ${S.pet.name}가 재롱을 부리며 하루를 즐겁게 해주었다.`, 'event', {happy:3});
    applyDelta({happy:3});
  }

  // ---- disease risk drift: skipping checkups & poor health silently raise risk ----
  const yearsSinceCheckup = S.age - S.lastCheckup;
  if(!S.illness){
    let riskGain = 0;
    if(S.age>=30) riskGain += 0.4;
    if(S.age>=50) riskGain += 0.8;
    if(S.age>=70) riskGain += 1.3;
    if(S.stats.health<40) riskGain += 1.0;
    if(yearsSinceCheckup>5) riskGain += 0.6;
    S.diseaseRisk += riskGain;
  }

  // ---- illness onset ----
  if(!S.illness && S.age>=20){
    const onsetChance = clamp(S.diseaseRisk*0.006, 0, 0.5);
    if(chance(onsetChance)){
      const illnessName = pick(['암','심장질환','뇌졸중','당뇨 합병증']);
      S.illness = { name: illnessName, treating:null, yearsWithIllness:0 };
      S.diseaseRisk = 0;
      Sound.warn();
      stampEvent('DIAGNOSED', illnessName, 'diagnosis', '🏥');
      addLog(`😟 정밀 검진 결과 ${illnessName} 진단을 받았다.`, 'bad');
      showIllnessChoice();
      render();
      return; // let the player decide on treatment before anything else happens this year
    }
  }

  // ---- illness progression (if already diagnosed) ----
  if(S.illness){
    S.illness.yearsWithIllness++;
    if(S.illness.treating){
      const treatCost = rand(200,500);
      S.money -= treatCost;
      applyDelta({health:-rand(2,6)});
      const cureChance = 0.28 + S.stats.smart/300 + (S.illness.yearsWithIllness>=2?0.2:0);
      if(chance(cureChance)){
        if(chance(0.3)){
          applyDelta({health:-rand(5,12)});
          addLog(`🎗️ 오랜 치료 끝에 ${S.illness.name}을 완치했다! 다만 후유증이 남아 예전만큼 건강하지는 않다.`, 'milestone', {money:-treatCost});
        } else {
          addLog(`🎉 치료를 받은 끝에 ${S.illness.name}을 완전히 이겨냈다!`, 'milestone', {money:-treatCost});
        }
        S.illness = null;
        S.curedIllnessCount = (S.curedIllnessCount||0)+1;
      } else {
        addLog(`${S.illness.name} 치료를 계속 받고 있다. (치료비 ${money(treatCost)} 지출)`, 'bad', {money:-treatCost});
      }
    } else {
      if(chance(0.08)){
        addLog(`다행히 ${S.illness.name}이 자연스럽게 호전되었다.`, 'event');
        S.illness = null;
        S.curedIllnessCount = (S.curedIllnessCount||0)+1;
      } else {
        const drop = rand(6,14) + S.illness.yearsWithIllness*2;
        applyDelta({health:-drop});
        addLog(`${S.illness.name}을 치료하지 않고 방치한 탓에 병세가 점점 악화되고 있다.`, 'bad', {health:-drop});
      }
    }
  }

  // milestone messages by age
  if(S.age===13) addLog('중학교에 입학했다.', 'milestone');
  if(S.age===16) addLog('고등학교에 입학했다.', 'milestone');
  if(S.age===19) addLog('성인이 되었다! 이제 무엇이든 도전할 수 있다.', 'milestone');
  if(S.age===65) addLog('은퇴할 나이가 되었다.', 'milestone');

  // ---- critical health warning: gives the player one grace year before a low-health death can trigger ----
  if(S.stats.health<=20 && !S.illness && !S.criticalWarned){
    S.criticalWarned = true;
    Sound.warn();
    stampEvent('WARNING', '건강 위험', 'health', '⚠️');
    addLog('⚠️ 최근 건강이 심각하게 나빠졌다. 병원에 가보는 게 좋을 것 같다.', 'bad');
    render();
    return;
  }
  if(S.stats.health>30) S.criticalWarned = false;

  // ---- death check — tied to illness progression / extreme neglect rather than a flat age dice roll ----
  let deathChance = 0;
  let causeOfDeath = '노환으로 별세';
  if(S.illness){
    if(S.illness.treating){
      deathChance = 0.05 + S.illness.yearsWithIllness*0.03;
      causeOfDeath = S.illness.name+' 투병 끝에 별세';
    } else {
      deathChance = 0.12 + S.illness.yearsWithIllness*0.08;
      causeOfDeath = S.illness.name+'을 방치하다 별세';
    }
  } else {
    if(S.age>=90) deathChance += (S.age-90)*0.05;
    if(S.stats.health<=10) deathChance += 0.45;
  }
  if(S.stats.health<=0) deathChance = 1;
  if(S.age>=99) deathChance = 1;
  if(chance(clamp(deathChance,0,1))){
    S.causeOfDeath = causeOfDeath;
    return doDeath();
  }

  // story-chain follow-up takes priority over a fresh random event this year
  if(maybeChainEvent()){ render(); return; }

  // random event
  maybeRandomEvent();

  render();
}
function showIllnessChoice(){
  const html = `
    ${illustrationCard('diagnosis','🏥')}
    <h3>🏥 ${S.illness.name} 진단</h3>
    <div class="sheet-desc">의사에게서 ${S.illness.name} 진단을 받았다. 어떻게 대응할까요?</div>
    ${optionRow('💊','적극적으로 치료받기','매년 치료비가 들지만 완치 가능성이 높아진다','decideIllness(true)')}
    ${optionRow('🚫','치료를 미룬다','비용은 아끼지만 병이 빠르게 악화될 수 있다','decideIllness(false)')}
  `;
  setSheetCloseable(false);
  document.getElementById('sheetContent').innerHTML = html;
  document.getElementById('sheetBackdrop').classList.add('show');
}
function decideIllness(treat){
  S.illness.treating = treat;
  addLog(treat? `${S.illness.name} 치료를 적극적으로 받기로 결심했다.` : `${S.illness.name} 치료를 미루기로 했다. 마음이 편치 않다.`, treat?'event':'bad');
  closeSheet();
  render();
}

function doDeath(){
  S.alive = false;
  checkAchievements();
  Sound.death();
  stampEvent('THE END', S.age+'세 · '+(S.causeOfDeath||'사망'), 'death', '🕊️');
  setTimeout(()=>{ showEnding(); }, 1200);
}

/* ---------------- ENDING ---------------- */
function computeEnding(){
  const h = S.stats.happy;
  if(S.age<35) return {icon:'🌠', title:'요절한 인생', desc:'짧지만 강렬한 삶을 살다 갔다.'};
  if(netWorth()>=100000) return {icon:'🏆', title:'자수성가한 재벌', desc:'엄청난 자산을 일군 인생의 승자였다.'};
  if(S.business && S.business.level>=4) return {icon:'🏪', title:'성공한 사업가', desc:'자신만의 브랜드를 크게 키워낸 사장님이었다.'};
  if(S.job && (S.job.title==='의사'||S.job.title==='변호사') && (S.job.level||1)>=3) return {icon:'🎓', title:'존경받는 전문가', desc:'실력으로 인정받은 전문직의 삶을 살았다.'};
  if(S.job && S.job.title==='배우' && (S.job.level||1)>=3) return {icon:'🌟', title:'만인의 스타', desc:'많은 사람들의 사랑을 받은 화려한 삶이었다.'};
  if(S.relationship && S.relationship.stage==='married' && S.kids.length>=3 && h>=65) return {icon:'👨‍👩‍👧‍👦', title:'화목한 대가족의 가장', desc:'많은 가족과 함께 행복하게 살았다.'};
  if(S.relationship && S.relationship.stage==='married' && S.kids.length>=1) return {icon:'💑', title:'행복한 가정을 이룬 사람', desc:'사랑하는 가족과 함께한 따뜻한 인생이었다.'};
  if(!S.relationship && S.kids.length===0 && h<40) return {icon:'🌧️', title:'고독했던 인생', desc:'홀로 조용히 삶을 마감했다.'};
  if(!S.relationship && S.kids.length===0) return {icon:'🕊️', title:'자유로운 싱글 라이프', desc:'누구에게도 얽매이지 않은 자유로운 삶을 즐겼다.'};
  if(h>=80) return {icon:'😊', title:'행복 그 자체였던 인생', desc:'늘 웃음이 넘쳤던 삶이었다.'};
  if(S.age>=90) return {icon:'🧓', title:'장수의 아이콘', desc:'긴 세월을 살아낸 인생이었다.'};
  if(S.money<0 || netWorth()<200) return {icon:'💸', title:'탕진잼 인생', desc:'벌어도 다 쓰고 만 화려한 낭비의 삶이었다.'};
  return {icon:'📖', title:'평범하지만 소중한 인생', desc:'특별하진 않았지만 그 나름의 의미가 있는 삶이었다.'};
}
function computeScore(){
  return S.age*100 + Math.round(netWorth()/10) + S.kids.length*300 + (S.business? S.business.level*500:0) + (S.job? (S.job.level||1)*200:0);
}
function showEnding(){
  const score = computeScore();
  const ending = computeEnding();
  const el = document.getElementById('endingScreen');
  const reHtml = S.assets.realEstate.length? S.assets.realEstate.map(r=>`${r.icon}${r.type}(${money(r.value)})`).join(', ') : '없음';
  const carHtml = S.assets.cars.length? S.assets.cars.map(c=>`${c.icon}${c.type}(${money(c.value)})`).join(', ') : '없음';
  const stockHtml = S.assets.stocks.length? S.assets.stocks.map(s=>{
    const returnPct = s.invested>0 ? Math.round((s.value-s.invested)/s.invested*100) : 0;
    return `${s.icon}${s.name}(${money(s.value)}, ${returnPct>=0?'+':''}${returnPct}%)`;
  }).join(', ') : '없음';
  const collectHtml = S.assets.collectibles.length? S.assets.collectibles.map(c=>`${c.icon}${c.name}(${money(c.value)})`).join(', ') : '없음';
  el.innerHTML = `
    <div class="ending-card">
      ${illustrationCard('death','🕊️')}
      <h2>${S.name}의 인생이 끝났습니다</h2>
      <div class="id-sub">만 ${S.age}세 · ${stageLabel(S.age)}</div>
      <div class="id-sub">사인: ${S.causeOfDeath || '노환으로 별세'}</div>
      <div class="ending-badge">
        <div class="eb-icon">${ending.icon}</div>
        <div class="eb-title">${ending.title}</div>
        <div class="eb-desc">${ending.desc}</div>
      </div>
      <div class="ending-stats">
        ${S.birth ? `<div>🌍 <b>출생</b>: ${S.birth.flag} ${S.birth.ko} · ${S.birth.city.ko}</div>` : ''}
        <div>💰 <b>현금</b>: ${money(S.money)}</div>
        <div>🏦 <b>총자산</b>: ${money(netWorth())}</div>
        <div>💼 <b>직업</b>: ${S.job? S.job.title+' (Lv.'+(S.job.level||1)+')' : '무직'}</div>
        <div>🏪 <b>사업</b>: ${S.business? S.business.icon+' '+S.business.type+' (Lv.'+S.business.level+')' : '없음'}</div>
        <div>🏠 <b>부동산</b>: ${reHtml}</div>
        <div>🚗 <b>차량</b>: ${carHtml}</div>
        <div>📊 <b>주식</b>: ${stockHtml}</div>
        <div>💎 <b>수집품</b>: ${collectHtml}</div>
        <div>💍 <b>관계</b>: ${S.relationship? (S.relationship.stage==='married'?'기혼':'연애중') : '독신'}</div>
        <div>👶 <b>자녀</b>: ${S.kids.length}명</div>
        <div>🐾 <b>반려동물</b>: ${S.pet? S.pet.icon+' '+S.pet.name : '없음'}</div>
        <div>⭐ <b>인생 점수</b>: ${score}</div>
      </div>
      <div class="lb-name-row">
        <input id="lbNameInput" placeholder="내 기록에 표시할 이름" value="${S.name}">
        <button onclick="submitScore(${score})">등록</button>
      </div>
      <div class="lb-list" id="lbList">불러오는 중...</div>
      <button class="restart-btn" onclick="restartGame()">🔄 다시 인생 시작하기</button>
    </div>
  `;
  document.getElementById('header').style.display='none';
  document.getElementById('logFeed').style.display='none';
  document.getElementById('actionDock').style.display='none';
  el.classList.remove('hide');
  refreshLeaderboard();
}
const LOCAL_SCORE_KEY = 'lifesim_myscores_v1';
function loadLocalScores(){
  try{
    const raw = localStorage.getItem(LOCAL_SCORE_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){ return []; }
}
function saveLocalScore(entry){
  try{
    const list = loadLocalScores();
    list.push(entry);
    list.sort((a,b)=>b.score-a.score);
    localStorage.setItem(LOCAL_SCORE_KEY, JSON.stringify(list.slice(0,20)));
  }catch(e){ console.error('score save failed', e); }
}
function submitScore(score){
  const nm = document.getElementById('lbNameInput').value.trim() || S.name;
  saveLocalScore({name:nm, score, age:S.age, money:S.money, cause:S.causeOfDeath||'노환으로 별세'});
  refreshLeaderboard();
}
function refreshLeaderboard(){
  const listEl = document.getElementById('lbList');
  const top = loadLocalScores().slice(0,10);
  if(!top.length){ listEl.innerHTML = '<div style="color:var(--ink-soft);">아직 등록된 기록이 없어요. 첫 기록을 남겨보세요!</div>'; return; }
  listEl.innerHTML = '<div style="font-weight:700; margin-bottom:6px;">🏆 내 최고 기록 (이 기기에 저장됨)</div>' +
    top.map((e,i)=>`<div class="lb-row"><span>${i+1}. ${e.name}</span><span>${e.score}점 (${e.age}세)</span></div>`).join('');
}
function restartGame(){
  Sound.click();
  pendingBirth = null; pendingName = '';
  document.getElementById('endingScreen').classList.add('hide');
  document.getElementById('birthScreen').classList.add('hide');
  document.getElementById('introScreen').classList.remove('hide');
  document.getElementById('logFeed').innerHTML = '';
  document.getElementById('nameInput').value = '';
  document.getElementById('header').style.display='none';
  document.getElementById('stageWindow').style.display='none';
  document.getElementById('logFeed').style.display='none';
  document.getElementById('actionDock').style.display='none';
  const mv = document.getElementById('birthMap');
  if(mv) drawBirthMap(mv, drawBirthOrigin({mode:'choose', code:'KOR'}));
}

initBirthPicker();
updateSoundBtn();

/* ---- 테스트/디버그 핸들 (Playwright 등에서 읽기 전용으로 사용) ---- */
window.LifeGame = {
  get S(){ return S; },
  get pendingBirth(){ return pendingBirth; },
  startGame, enterLifeWithBirth, showBirthReveal, beginLife,
  selectBirthMode, selectGender, selectTalent,
  nextYear, openSheet, closeSheet, doDeath, showEnding, restartGame,
  get birthMode(){ return birthMode; },
};
