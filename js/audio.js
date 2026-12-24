// ============================================================================
// 별빛 연대기 · Starlight Chronicle — generative ambient music (Web Audio API)
// A slow, breathing pad with occasional twinkling notes. No audio files needed.
// ============================================================================

const SCALE = [220, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export class StarAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.playing = false;
    this.volume = 0.45;
    this.droneNodes = [];
    this.timer = null;
    this.twinkleTimer = null;
  }

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('no audio context');
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;

    // gentle feedback delay for spaciousness
    const delay = this.ctx.createDelay(1.2);
    delay.delayTime.value = 0.46;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.32;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.28;
    delay.connect(fb); fb.connect(delay);
    delay.connect(wet); wet.connect(this.master);
    this.fxIn = this.ctx.createGain();
    this.fxIn.gain.value = 1;
    this.fxIn.connect(delay);
    this.master.connect(this.ctx.destination);
    this.dryIn = this.ctx.createGain();
    this.dryIn.gain.value = 1;
    this.dryIn.connect(this.master);
  }

  start() {
    this.ensure();
    if (this.playing) return;
    const ctx = this.ctx;
    if (ctx.state === 'suspended') ctx.resume();
    this.playing = true;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.volume * 0.5, now, 1.2);

    // --- drone pad: three soft detuned voices through a low-pass filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.6;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.16;
    filter.connect(padGain);
    padGain.connect(this.dryIn);
    padGain.connect(this.fxIn);
    filter.connect(this.fxIn);

    const roots = [110, 164.81, 220, 246.94]; // A2, E3, A3, B3 — open, cosmic
    this.droneNodes = roots.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.42 : 0.22;
      osc.connect(g); g.connect(filter);
      osc.start();
      // slow breathing LFO on gain
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.035 + i * 0.013;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.09;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      lfo.start();
      return { osc, g, lfo };
    });

    // slow filter sweep
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.02;
    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 220;
    sweep.connect(sweepGain);
    sweepGain.connect(filter.frequency);
    sweep.start();
    this.sweep = sweep;

    // twinkles
    const twinkle = () => {
      if (!this.playing) return;
      this.playNote();
      this.twinkleTimer = setTimeout(twinkle, 2600 + Math.random() * 5200);
    };
    this.twinkleTimer = setTimeout(twinkle, 1800);
  }

  playNote(strength = 1) {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const f = SCALE[Math.floor(Math.random() * SCALE.length)] * (Math.random() < 0.3 ? 2 : 1);
    const osc = ctx.createOscillator();
    osc.type = Math.random() < 0.5 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.09 * strength, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 3.2);
    osc.connect(g);
    g.connect(this.dryIn);
    g.connect(this.fxIn);
    osc.start(now);
    osc.stop(now + 3.4);
  }

  chime() { this.playNote(1.8); setTimeout(() => this.playNote(1.2), 160); }

  stop() {
    if (!this.ctx) { this.playing = false; return; }
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0, now, 0.4);
    this.playing = false;
    clearTimeout(this.twinkleTimer);
    setTimeout(() => {
      if (this.playing) return;
      this.droneNodes.forEach((n) => { try { n.osc.stop(); n.lfo.stop(); } catch (e) { /* */ } });
      this.droneNodes = [];
      if (this.sweep) { try { this.sweep.stop(); } catch (e) { /* */ } this.sweep = null; }
    }, 1400);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.playing) this.master.gain.setTargetAtTime(this.volume * 0.5, this.ctx.currentTime, 0.15);
  }
}
