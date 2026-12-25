// ============================================================================
// 인생여권 — Phaser 3 장면 레이어 (모바일 세로뷰 430×900)
//  · 생애 단계 배경(일러스트) · 픽셀 캐릭터 · 파티클 · 탭 반응 · 단계 전환 배너
//  · DOM HUD 와 LifeFX 로 연결 (onLifeBegin / onRender / onDelta / onStamp)
// ============================================================================
(function () {
  if (!window.Phaser) return;

  const W = 430, H = 900;

  // 생애 단계 — 나이 경계, 장면 라벨, 옷 색, 반짝임 색
  const STAGES = [
    { key: 'child', maxAge: 12, label: '초등학생', emoji: '🎒', outfit: '#6a8f7a', tint: [0xffe08a, 0xffc46b, 0xbfe6a0] },
    { key: 'teen',  maxAge: 18, label: '중·고등학생', emoji: '📚', outfit: '#4a6a8f', tint: [0xbfe0ff, 0xffe08a, 0xc7b6ff] },
    { key: 'youth', maxAge: 29, label: '청년기', emoji: '🌱', outfit: '#c25b6b', tint: [0xffd0dc, 0xffe08a, 0xa8e6d0] },
    { key: 'adult', maxAge: 49, label: '성인기', emoji: '💼', outfit: '#8a5a2a', tint: [0xffe08a, 0xffc46b, 0xa8e6d0] },
    { key: 'mid',   maxAge: 64, label: '중년기', emoji: '🏡', outfit: '#5c4d33', tint: [0xe8d8b0, 0xffc46b, 0xd8c8a8] },
    { key: 'elder', maxAge: 200, label: '노년기', emoji: '🧓', outfit: '#7a6a5c', tint: [0xfff3d6, 0xe8e0d0, 0xffe08a] },
  ];
  function stageIdxForAge(age) {
    for (let i = 0; i < STAGES.length; i++) if (age <= STAGES[i].maxAge) return i;
    return STAGES.length - 1;
  }

  // 캐릭터는 Higgsfield 2D 일러스트 WebP(char-*.webp)만 사용한다. SVG/벡터 폴백은 두지 않는다.

  // DOM 레이아웃으로 stage window 의 위치를 디자인 좌표(430×900)로 환산
  function computeBand() {
    const phone = document.getElementById('phone');
    const sw = document.getElementById('stageWindow');
    if (!phone || !sw) return null;
    const pr = phone.getBoundingClientRect();
    if (pr.width <= 0 || pr.height <= 0) return null;
    const r = sw.getBoundingClientRect();
    if (r.height < 24) return null;
    const kh = H / pr.height;
    return {
      top: (r.top - pr.top) * kh,
      bottom: (r.bottom - pr.top) * kh,
      height: r.height * kh,
    };
  }

  class StageScene extends Phaser.Scene {
    constructor() { super({ key: 'stage' }); }

    preload() {
      for (const s of STAGES) this.load.image('bg-' + s.key, 'assets/art/stage-' + s.key + '.webp');
      // Higgsfield(Nano Banana) 2D 일러스트 캐릭터 — 성별 × 생애 6단계 (투명 WebP)
      for (const sx of ['m', 'f']) {
        for (const s of STAGES) this.load.image('char-' + sx + '-' + s.key, 'assets/art/char-' + sx + '-' + s.key + '.webp');
      }
    }

    create() {
      this.cameras.main.setBackgroundColor('#2a1c14');

      // ---- runtime textures ----
      if (!this.textures.exists('fx-dot')) {
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1); g.fillCircle(6, 6, 6);
        g.generateTexture('fx-dot', 12, 12); g.destroy();
      }
      if (!this.textures.exists('fx-soft')) {
        const g2 = this.make.graphics({ x: 0, y: 0, add: false });
        g2.fillStyle(0xffffff, 0.35); g2.fillCircle(24, 24, 24);
        g2.fillStyle(0xffffff, 0.6); g2.fillCircle(24, 24, 14);
        g2.generateTexture('fx-soft', 48, 48); g2.destroy();
      }

      // ---- stage backgrounds (cover, centred on the visible stage band) ----
      this.bgs = {};
      STAGES.forEach((s, i) => {
        const key = 'bg-' + s.key;
        if (!this.textures.exists(key)) return;
        const img = this.add.image(W / 2, H / 2, key).setOrigin(0.5, 0.5).setAlpha(i === 0 ? 1 : 0);
        const src = this.textures.get(key).getSourceImage();
        const sw = (src && src.width) || W, sh = (src && src.height) || H;
        const cover = Math.max(W / sw, H / sh);
        img.setScale(cover);
        img._coverW = sw * cover; img._coverH = sh * cover;
        img._loaded = true;
        this.bgs[s.key] = img;
      });

      // procedural fallback backdrop (in case art textures are unavailable)
      if (Object.keys(this.bgs).length === 0) {
        const g = this.add.graphics();
        g.fillGradientStyle(0x241a33, 0x241a33, 0x4a2f22, 0x4a2f22, 1);
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 60; i++) {
          g.fillStyle(0xffe9b0, 0.15 + Math.random() * 0.35);
          g.fillCircle(Math.random() * W, Math.random() * H * 0.6, 0.8 + Math.random() * 1.4);
        }
        g.setDepth(0);
      }

      // soft vignette so overlays and banner text stay readable
      try {
        if (!this.textures.exists('fx-vignette')) {
          const vc = this.textures.createCanvas('fx-vignette', W, H);
          const vctx = vc.getContext ? vc.getContext() : vc.context;
          const vg = vctx.createLinearGradient(0, 0, 0, H);
          vg.addColorStop(0, 'rgba(20,12,8,0.42)');
          vg.addColorStop(0.16, 'rgba(20,12,8,0)');
          vg.addColorStop(0.84, 'rgba(20,12,8,0)');
          vg.addColorStop(1, 'rgba(20,12,8,0.5)');
          vctx.fillStyle = vg; vctx.fillRect(0, 0, W, H);
          vc.refresh();
        }
        this.add.image(W / 2, H / 2, 'fx-vignette').setDepth(1.5);
      } catch (e) { }

      // ---- ambient particle emitter (tinted per stage) ----
      this.emitter = null;
      try {
        this.emitter = this.add.particles(0, 0, 'fx-dot', {
          x: { min: 0, max: W },
          y: -12,
          lifespan: { min: 4200, max: 7200 },
          speedY: { min: 14, max: 44 },
          speedX: { min: -14, max: 14 },
          scale: { start: 0.5, end: 0.15 },
          alpha: { start: 0.55, end: 0 },
          quantity: 1,
          frequency: 420,
          blendMode: 'ADD',
          tint: STAGES[0].tint,
        });
        this.emitter.setDepth(2);
      } catch (e) { this.emitter = null; }

      // ---- character shadow ----
      this.shadow = this.add.ellipse(W / 2, 500, 64, 16, 0x140d08, 0.32).setDepth(3);
      this.char = null;
      this.charKey = null;
      this.idleTween = null;
      this.stageKey = 'child';
      this.band = computeBand() || { top: 210, bottom: 520, height: 310 };

      // ---- input: tap the stage ----
      this.input.on('pointerdown', (p) => this.react(p.x, p.y));

      this.layout();
      this.applyStage('child', true);

      // ---- LifeFX bridge (game.js hooks) ----
      const self = this;
      window.LifeFX = {
        _self: self,
        onLifeBegin(S) { self.syncFromState(S); self.scheduleLayout(); },
        onRender(S) { self.syncFromState(S); },
        onDelta(delta) { self.floatDelta(delta); },
        onStamp() { self.cameras.main.flash(140, 255, 236, 190); self.cameras.main.shake(120, 0.004); },
        onBirthReveal() { },
        relayout() { self.scheduleLayout(); },
      };

      // ---- viewport changes (iOS Safari 주소창·회전 포함) : 이벤트 기반 + rAF 디바운스 ----
      // (예전에는 1.2초마다 getBoundingClientRect 로 무대 위치를 폴링했다 → 불필요한 레이아웃 재계산을 없앤다.)
      this._layoutRaf = 0;
      this._onViewport = () => this.scheduleLayout();
      window.addEventListener('resize', this._onViewport, { passive: true });
      window.addEventListener('orientationchange', this._onViewport, { passive: true });
      if (window.visualViewport) window.visualViewport.addEventListener('resize', this._onViewport, { passive: true });
      this.events.once('shutdown', () => {
        window.removeEventListener('resize', this._onViewport);
        window.removeEventListener('orientationchange', this._onViewport);
        if (window.visualViewport) window.visualViewport.removeEventListener('resize', this._onViewport);
        if (this._layoutRaf) { cancelAnimationFrame(this._layoutRaf); this._layoutRaf = 0; }
        if (this.idleTween) { this.idleTween.stop(); this.idleTween = null; }
      });
    }

    // 무대 밴드 재계산을 rAF 한 번으로 합친다(연속 이벤트에도 레이아웃을 한 번만 읽음)
    scheduleLayout() {
      if (this._layoutRaf) return;
      this._layoutRaf = requestAnimationFrame(() => {
        this._layoutRaf = 0;
        const b = computeBand();
        if (b && (Math.abs(b.top - this.band.top) > 2 || Math.abs(b.bottom - this.band.bottom) > 2)) {
          this.band = b; this.layout();
        }
      });
    }

    // ---- layout: fit backgrounds / character to the current stage band ----
    layout() {
      const b = this.band || { top: 210, bottom: 520, height: 310 };
      const cy = (b.top + b.bottom) / 2;
      for (const k in this.bgs) {
        const img = this.bgs[k];
        img.setPosition(W / 2, cy);
      }
      this.cx = W / 2;
      this.feetY = b.bottom - 4;
      if (this.shadow) {
        this.shadow.setPosition(this.cx, this.feetY - 2);
        const sw = Math.max(46, Math.min(110, b.height * 0.26));
        this.shadow.setSize(sw, sw * 0.24);
      }
      if (this.char) this.fitChar();
    }

    fitChar() {
      if (!this.char) return;
      const b = this.band;
      const targetH = Math.max(110, Math.min(210, b.height * 0.68));
      const th = this.char.height || 420;
      const s = targetH / th;
      this.char.setScale(s);
      this.char.setPosition(this.cx, this.feetY);
      this.charH = targetH;
      if (this.shadow) this.shadow.setPosition(this.cx, this.feetY - 2);
    }

    // ---- state sync ----
    syncFromState(S) {
      if (!S) return;
      const idx = stageIdxForAge(S.age);
      const st = STAGES[idx];
      if (st.key !== this.stageKey) {
        this.applyStage(st.key, false);
      }
      this.ensureChar(S.gender || '남');
    }

    applyStage(key, silent) {
      const prev = this.stageKey;
      this.stageKey = key;
      const st = STAGES.find(s => s.key === key) || STAGES[0];
      for (const k in this.bgs) {
        const img = this.bgs[k];
        if (k === key) {
          img.setDepth(1);
          this.tweens.killTweensOf(img);
          this.tweens.add({ targets: img, alpha: 1, duration: silent ? 0 : 420, ease: 'Sine.easeOut' });
        } else if (img.alpha > 0) {
          this.tweens.killTweensOf(img);
          this.tweens.add({ targets: img, alpha: 0, duration: silent ? 0 : 420, ease: 'Sine.easeOut', onComplete: () => { if (this.stageKey !== k) img.setDepth(0); } });
        }
      }
      if (this.emitter) {
        try { this.emitter.particleTint = st.tint; } catch (e) { }
      }
      if (this.charKey && !this.charKey.endsWith(key)) {
        // outfit changes with the stage → regenerate sprite
        this.charKey = null;
        if (this.idleTween) { this.idleTween.stop(); this.idleTween = null; }
        if (this.char) { this.tweens.killTweensOf(this.char); this.char.destroy(); this.char = null; }
      }
      if (!silent && prev !== key) {
        this.showBanner(st.emoji + ' ' + st.label);
        this.cameras.main.flash(160, 255, 240, 210);
      }
    }

    ensureChar(gender) {
      const st = STAGES.find(s => s.key === this.stageKey) || STAGES[0];
      const key = 'char-' + (gender === '여' ? 'f' : 'm') + '-' + st.key;
      if (this.charKey === key) {
        if (!this.char && this.textures.exists(key)) this.placeChar(key);
        return;
      }
      this.charKey = key;
      if (this.idleTween) { this.idleTween.stop(); this.idleTween = null; }
      if (this.char) { this.tweens.killTweensOf(this.char); this.char.destroy(); this.char = null; }
      if (this.textures.exists(key)) { this.placeChar(key); return; }
      console.warn('[scene] character illustration texture missing:', key);
    }

    // 캐릭터 숨쉬기(둥실) 트윈 — 항상 하나만 유지한다(탭 반응이 여러 번 겹쳐도 트윈이 쌓이지 않음)
    startIdle() {
      if (!this.char) return;
      if (this.idleTween) { this.idleTween.stop(); this.idleTween = null; }
      this.idleTween = this.tweens.add({
        targets: this.char, y: this.feetY - 3, duration: 1350, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }

    placeChar(key) {
      if (this.idleTween) { this.idleTween.stop(); this.idleTween = null; }
      if (this.char) { this.tweens.killTweensOf(this.char); this.char.destroy(); }
      const img = this.add.image(this.cx, this.feetY, key).setOrigin(0.5, 1).setDepth(4);
      this.char = img;
      this.fitChar();
      this.startIdle();
      if (this.charKey !== key) this.charKey = key;
    }

    update() {
      if (this.charKey && !this.char && this.textures.exists(this.charKey)) {
        this.placeChar(this.charKey);
      }
      if (this.char && Math.abs(this.char.x - this.cx) > 0.5) this.fitChar();
    }

    // ---- tap reaction ----
    react(px, py) {
      const b = this.band;
      if (!b || !this.char) return;
      // ripple
      const ring = this.add.circle(px, py, 10, 0xffe9b0, 0.45).setDepth(6);
      this.tweens.add({ targets: ring, scale: 3.2, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
      // hop (진행 중인 숨쉬기 트윈을 멈추고 한 번만 점프 → 끝나면 다시 숨쉬기 하나만)
      this.tweens.killTweensOf(this.char);
      if (this.idleTween) { this.idleTween.stop(); this.idleTween = null; }
      this.char.y = this.feetY;
      this.tweens.add({
        targets: this.char, y: this.feetY - 18, duration: 120, yoyo: true, ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.char) return;
          this.char.y = this.feetY;
          this.startIdle();
        },
      });
      // floating emoji / sparks
      const glyphs = ['✨', '💛', '⭐', '🍀', '💫', '🎈'];
      for (let i = 0; i < 3; i++) {
        const t = this.add.text(px + Phaser.Math.Between(-26, 26), py - Phaser.Math.Between(4, 20), glyphs[Phaser.Math.Between(0, glyphs.length - 1)], {
          fontSize: (14 + Phaser.Math.Between(0, 8)) + 'px',
        }).setOrigin(0.5).setDepth(7);
        this.tweens.add({ targets: t, y: t.y - 46 - i * 8, alpha: 0, duration: 820 + i * 120, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
      }
      try { if (window.Sound && Sound.click) Sound.click(); } catch (e) { }
    }

    // ---- floating stat delta (from applyDelta) ----
    floatDelta(delta) {
      if (!delta || !this.char) return;
      const b = this.band;
      const names = { health: '건강', happy: '행복', charm: '매력', smart: '지능', money: '💰' };
      let i = 0;
      for (const k of ['health', 'happy', 'charm', 'smart', 'money']) {
        const v = delta[k];
        if (v === undefined || v === 0) continue;
        const label = (k === 'money')
          ? '💰 ' + (v > 0 ? '+' : '-') + Math.abs(Math.round(v)).toLocaleString() + '만원'
          : names[k] + ' ' + (v > 0 ? '+' : '') + v;
        const tx = this.cx + (i % 2 === 0 ? -34 : 34) + (i > 1 ? (i === 2 ? -18 : 18) : 0);
        const ty = this.feetY - (this.charH || 130) - 10 - i * 20;
        const txt = this.add.text(tx, ty, label, {
          fontFamily: 'Galmuri11, "Do Hyeon", sans-serif', fontSize: '16px',
          color: v > 0 ? '#b6f2b0' : '#ffa39a', stroke: '#2b2118', strokeThickness: 5,
        }).setOrigin(0.5).setDepth(8);
        this.tweens.add({ targets: txt, y: ty - 46, alpha: 0, duration: 1000, ease: 'Quad.easeOut', onComplete: () => txt.destroy() });
        i++;
        if (i >= 4) break;
      }
    }

    showBanner(label) {
      const b = this.band;
      const y = b.top + b.height * 0.22;
      const t = this.add.text(W / 2, y, label, {
        fontFamily: 'Galmuri11, "Do Hyeon", sans-serif', fontSize: '27px', color: '#fff3d6',
        stroke: '#2b2118', strokeThickness: 7, align: 'center',
      }).setOrigin(0.5).setDepth(9).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, y: y - 12, duration: 320, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, y: y - 30, delay: 1250, duration: 420, onComplete: () => t.destroy() });
    }
  }

  // Phaser.CANVAS: 가벼운 장면(배경·픽셀 캐릭터·파티클)에 충분하고, 구형 모바일·소프트웨어 렌더러에서도
  // WebGL 스위즐/뷰포트 편차 없이 동일하게 그려진다.
  const config = {
    type: Phaser.CANVAS,
    parent: 'gameCanvasHost',
    width: W,
    height: H,
    backgroundColor: '#2a1c14',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: W, height: H },
    render: { antialias: true, powerPreference: 'high-performance' },
    audio: { noAudio: true },
    banner: false,
    scene: [StageScene],
  };
  try {
    window.__phaserGame = new Phaser.Game(config);
  } catch (e) {
    console.warn('Phaser init failed — DOM UI continues without the scene layer.', e);
  }
})();
