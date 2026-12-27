// HANABI — Procedural Web Audio Japanese Hirajoshi 13-String Koto, Taiko & Mortar Synth

// Authentic Japanese Hirajoshi Pentatonic Scale (C - D - Eb - G - Ab across 2 octaves)
const HIRAJOSHI = [
  261.63, 293.66, 311.13, 392.00, 415.30,
  523.25, 587.33, 622.25, 783.99, 830.61, 1046.50,
];

export class HanabiAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuf = null;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
  }

  _buildNoiseBuffer() {
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
  }

  // Hollow bamboo mortar launch thoomp + silk whistle rise
  playLaunch() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Mortar hollow thump
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    // Rising silk tail hiss
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, now);
      bp.frequency.exponentialRampToValueAtTime(2400, now + 0.48);
      bp.Q.value = 4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.04, now + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.52);
    }
  }

  // Deep Taiko-like firework detonation + shimmering Hirajoshi Koto harmonic!
  playBurst(chainStep = 0, isPerfectApex = false, shellType = 'kiku') {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep resonant Taiko / sky-boom punch
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    const baseSub = isPerfectApex ? 128 : 108;
    boom.frequency.setValueAtTime(baseSub, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.36);
    bg.gain.setValueAtTime(isPerfectApex ? 0.28 : 0.2, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    boom.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.44);

    // 2. Crisp paper-gunpowder crackle burst
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(shellType === 'yanagi' ? 1400 : 2200, now);
      lp.frequency.exponentialRampToValueAtTime(420, now + 0.55);
      lp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(isPerfectApex ? 0.18 : 0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.62);
    }

    // 3. Musical Hirajoshi Koto Pluck ascending with chainStep!
    const noteIdx = Math.min(HIRAJOSHI.length - 1, chainStep);
    const freq = HIRAJOSHI[noteIdx];
    this._pluckKoto(ctx, freq, now + 0.02, isPerfectApex ? 0.14 : 0.095, 0.72);
    if (isPerfectApex || chainStep >= 2) {
      const fifth = HIRAJOSHI[Math.min(HIRAJOSHI.length - 1, noteIdx + 2)];
      this._pluckKoto(ctx, fifth, now + 0.075, 0.09, 0.85);
    }
  }

  // Spirit Crane celestial koto arpeggio
  playCraneChime() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 622.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this._pluckKoto(ctx, f, now + i * 0.06, 0.11, 1.1);
    });
  }

  // Temple festival finale gong
  playFinaleGong() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130.81, 196.0, 261.63, 311.13].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.06, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.2);
    });
  }

  _pluckKoto(ctx, freq, t, amp, dur) {
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, t);

    const hg = ctx.createGain();
    hg.gain.value = 0.28;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 5.2, t);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, t + dur);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    osc.connect(filter);
    harm.connect(hg);
    hg.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);

    osc.start(t);
    harm.start(t);
    osc.stop(t + dur + 0.04);
    harm.stop(t + dur + 0.04);
  }
}
