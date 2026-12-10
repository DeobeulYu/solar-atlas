import { onLangChange, t } from '../i18n';

/**
 * "Orbit Slow Jam": an original space R&B loop, synthesised live with the Web Audio API.
 * No audio files: every sound is built from oscillators and noise.
 *  - 76 BPM, swung 16ths
 *  - Dm9 → Gm9 → B♭maj7(♯11) → A7(♭9), one bar each
 *  - FM electric-piano chords, a wide detuned pad, a round sub bass, soft kick, snare on 2 & 4,
 *    swung hats, bell arpeggios into a dotted-8th delay, a long generated reverb and vinyl crackle
 *  - every 16 bars the drums drop out for a 4-bar "multiverse" breakdown with a filter sweep
 */
const BPM = 76;
const STEP = 60 / BPM / 4; // one 16th
const SWING = 0.18; // off-beat 16ths are pushed late by this share of a step

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
// D3=50, F3=53 …
const CHORDS: { root: number; notes: number[]; bell: number[] }[] = [
  { root: 38, notes: [50, 53, 57, 60, 64], bell: [74, 77, 81, 76] }, // Dm9
  { root: 43, notes: [55, 58, 62, 65, 69], bell: [74, 77, 79, 81] }, // Gm9
  { root: 46, notes: [50, 53, 57, 58, 64], bell: [77, 81, 82, 76] }, // B♭maj7♯11 (D F A B♭ E)
  { root: 45, notes: [49, 52, 55, 58, 61], bell: [73, 76, 79, 82] }, // A7♭9 (C♯ E G B♭ C♯)
];

class SpaceJam {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus!: BiquadFilterNode;
  private verb!: ConvolverNode;
  private verbIn!: GainNode;
  private delayIn!: GainNode;
  private noise!: AudioBuffer;
  private timer = 0;
  private next = 0;
  private step = 0;
  on = false;
  private listeners = new Set<(on: boolean) => void>();

  onChange(fn: (on: boolean) => void): void {
    this.listeners.add(fn);
  }

  private build(): void {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    this.bus = ctx.createBiquadFilter(); // master low-pass: opened / closed by the breakdown
    this.bus.type = 'lowpass';
    this.bus.frequency.value = 16000;
    this.bus.connect(comp).connect(this.master).connect(ctx.destination);

    // long, dark generated reverb (exponentially decaying stereo noise)
    const len = Math.floor(ctx.sampleRate * 4.2);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    this.verb = ctx.createConvolver();
    this.verb.buffer = ir;
    this.verbIn = ctx.createGain();
    this.verbIn.gain.value = 0.55;
    const verbTone = ctx.createBiquadFilter();
    verbTone.type = 'lowpass';
    verbTone.frequency.value = 4200;
    this.verbIn.connect(this.verb).connect(verbTone).connect(this.bus);

    // dotted-8th ping delay
    this.delayIn = ctx.createGain();
    const dl = ctx.createDelay(2);
    dl.delayTime.value = STEP * 3;
    const fb = ctx.createGain();
    fb.gain.value = 0.42;
    const dTone = ctx.createBiquadFilter();
    dTone.type = 'bandpass';
    dTone.frequency.value = 1800;
    dTone.Q.value = 0.6;
    this.delayIn.connect(dl).connect(dTone).connect(fb).connect(dl);
    dTone.connect(this.bus);
    dTone.connect(this.verbIn);

    // white noise for drums / crackle
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // vinyl crackle: sparse clicks, looped
    const cr = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const cd = cr.getChannelData(0);
    for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : (Math.random() * 2 - 1) * 0.012;
    const crackle = ctx.createBufferSource();
    crackle.buffer = cr;
    crackle.loop = true;
    const crf = ctx.createBiquadFilter();
    crf.type = 'highpass';
    crf.frequency.value = 1500;
    const crg = ctx.createGain();
    crg.gain.value = 0.11;
    crackle.connect(crf).connect(crg).connect(this.bus);
    crackle.start();
  }

  /* ---------------------------------------------------------------- voices */
  private env(g: GainNode, at: number, peak: number, a: number, d: number): void {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
  }

  /** FM electric piano: sine carrier, sine modulator (bell-ish attack, warm body). */
  private keys(note: number, at: number, vel: number, len: number): void {
    const ctx = this.ctx!;
    const f = midi(note);
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modG = ctx.createGain();
    const out = ctx.createGain();
    const pan = ctx.createStereoPanner();
    car.frequency.value = f;
    mod.frequency.value = f * 1.0;
    car.detune.value = (Math.random() - 0.5) * 8;
    modG.gain.setValueAtTime(f * 2.2 * vel, at);
    modG.gain.exponentialRampToValueAtTime(f * 0.15 + 1, at + 0.5);
    mod.connect(modG).connect(car.frequency);
    // tremolo
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 4.6;
    lfoG.gain.value = 0.008 * vel;
    lfo.connect(lfoG).connect(out.gain);
    this.env(out, at, 0.09 * vel, 0.006, len);
    pan.pan.value = ((note % 7) / 7 - 0.5) * 0.7;
    car.connect(out).connect(pan);
    pan.connect(this.bus);
    pan.connect(this.verbIn);
    for (const o of [car, mod, lfo]) {
      o.start(at);
      o.stop(at + len + 0.1);
    }
  }

  private pad(notes: number[], at: number, len: number, open: number): void {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(500 + open * 300, at);
    lp.frequency.linearRampToValueAtTime(900 + open * 1600, at + len * 0.6);
    lp.frequency.linearRampToValueAtTime(600, at + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.03, at + len * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, at + len + 0.4);
    lp.connect(g);
    g.connect(this.bus);
    g.connect(this.verbIn);
    for (const n of notes) {
      for (const det of [-9, 9]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n + 12);
        o.detune.value = det;
        const p = ctx.createStereoPanner();
        p.pan.value = det < 0 ? -0.6 : 0.6;
        o.connect(p).connect(lp);
        o.start(at);
        o.stop(at + len + 0.5);
      }
    }
  }

  private bass(note: number, at: number, len: number, vel = 1): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o.frequency.value = midi(note);
    o2.frequency.value = midi(note);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.34 * vel, at + 0.02);
    g.gain.setTargetAtTime(0.0001, at + len * 0.8, 0.08);
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.bus);
    for (const x of [o, o2]) {
      x.start(at);
      x.stop(at + len + 0.4);
    }
  }

  private kick(at: number, vel = 1): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, at);
    o.frequency.exponentialRampToValueAtTime(44, at + 0.13);
    const g = ctx.createGain();
    this.env(g, at, 0.6 * vel, 0.004, 0.36);
    o.connect(g).connect(this.bus);
    o.start(at);
    o.stop(at + 0.45);
  }

  private noiseHit(at: number, type: BiquadFilterType, freq: number, q: number, peak: number, dec: number, verb: number): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, at, peak, 0.002, dec);
    s.connect(f).connect(g);
    g.connect(this.bus);
    if (verb) {
      const v = ctx.createGain();
      v.gain.value = verb;
      g.connect(v).connect(this.verbIn);
    }
    s.start(at, Math.random() * 1.5);
    s.stop(at + dec + 0.05);
  }

  private snare(at: number): void {
    this.noiseHit(at, 'bandpass', 1900, 0.7, 0.22, 0.24, 1.2);
    // body + a few clap smears
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(200, at);
    o.frequency.exponentialRampToValueAtTime(150, at + 0.08);
    const g = ctx.createGain();
    this.env(g, at, 0.12, 0.002, 0.1);
    o.connect(g).connect(this.bus);
    o.start(at);
    o.stop(at + 0.15);
    for (const k of [0.011, 0.023]) this.noiseHit(at + k, 'bandpass', 1400, 1.2, 0.09, 0.05, 0.4);
  }

  private hat(at: number, vel: number, open = false): void {
    this.noiseHit(at, 'highpass', 7600, 0.5, 0.07 * vel, open ? 0.22 : 0.045, 0.08);
  }

  private bell(note: number, at: number, vel: number): void {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    this.env(out, at, 0.05 * vel, 0.004, 1.4);
    for (const [ratio, amp] of [
      [1, 1],
      [2.76, 0.35],
      [5.4, 0.12],
    ]) {
      const o = ctx.createOscillator();
      o.frequency.value = midi(note) * ratio;
      const g = ctx.createGain();
      g.gain.value = amp;
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + 1.5);
    }
    out.connect(this.bus);
    out.connect(this.delayIn);
    out.connect(this.verbIn);
  }

  /* ---------------------------------------------------------------- sequencer */
  private schedule(step: number, at: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const section = bar % 16;
    const breakdown = section >= 12; // bars 13–16: drums out, filter sweep
    const chord = CHORDS[bar % 4];

    if (s === 0) {
      this.pad(chord.notes, at, STEP * 16, breakdown ? 1 : 0.3);
      if (section === 12) this.bus.frequency.setTargetAtTime(900, at, 0.6);
      if (section === 15) this.bus.frequency.setTargetAtTime(16000, at + STEP * 12, 0.25);
    }
    // electric-piano chord stabs: on 1, the "and" of 2, a ghost on 4-e
    const stab = (vel: number, len: number) => chord.notes.forEach((n, i) => this.keys(n, at + i * 0.012, vel, len));
    if (s === 0) stab(1, STEP * 7);
    if (s === 6) stab(0.65, STEP * 4);
    if (s === 13 && bar % 2 === 1) stab(0.45, STEP * 3);

    if (!breakdown) {
      // sub bass
      const r = chord.root;
      if (s === 0) this.bass(r, at, STEP * 5);
      if (s === 7) this.bass(r, at, STEP * 2, 0.7);
      if (s === 10) this.bass(r + (bar % 2 ? 7 : 12), at, STEP * 3, 0.75);
      if (s === 14 && bar % 4 === 3) this.bass(r - 2, at, STEP * 2, 0.6);
      // drums
      if (s === 0 || s === 10 || (s === 7 && bar % 2 === 1)) this.kick(at, s === 0 ? 1 : 0.75);
      if (s === 4 || s === 12) this.snare(at);
      if (s % 2 === 0) this.hat(at, s % 4 === 0 ? 0.8 : 0.5, s === 14 && bar % 4 === 1);
      if (s === 15 && Math.random() < 0.35) {
        this.hat(at, 0.35);
        this.hat(at + STEP / 2, 0.3);
      }
    } else if (s === 0) {
      this.bass(chord.root, at, STEP * 14, 0.55);
    }
    // bell arpeggio, call-and-response: bars 3–4 of each 4, all through the breakdown
    if ((bar % 4 >= 2 || breakdown) && s % 2 === 0 && s < 12) {
      const n = chord.bell[(s / 2) % chord.bell.length] + (breakdown && s >= 8 ? 12 : 0);
      this.bell(n, at, 0.5 + Math.random() * 0.4);
    }
  }

  private tick = () => {
    const ctx = this.ctx!;
    while (this.next < ctx.currentTime + 0.15) {
      const swing = this.step % 2 === 1 ? STEP * SWING : 0;
      this.schedule(this.step, this.next + swing);
      this.next += STEP;
      this.step++;
    }
  };

  /* ---------------------------------------------------------------- control */
  async start(): Promise<void> {
    if (!this.ctx) this.build();
    const ctx = this.ctx!;
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    if (ctx.state !== 'running') return; // no user gesture yet — try again on the next one
    if (this.on) return;
    this.on = true;
    this.next = ctx.currentTime + 0.1;
    this.step = 0;
    this.bus.frequency.value = 16000;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0.55, ctx.currentTime, 0.5);
    this.timer = window.setInterval(this.tick, 25);
    this.listeners.forEach((f) => f(true));
  }

  stop(): void {
    if (!this.on || !this.ctx) return;
    this.on = false;
    clearInterval(this.timer);
    const ctx = this.ctx;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    this.listeners.forEach((f) => f(false));
  }

  /** Short sweep for warp jumps (only while the music plays). */
  riser(): void {
    if (!this.on || !this.ctx) return;
    const ctx = this.ctx;
    const at = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 4;
    f.frequency.setValueAtTime(300, at);
    f.frequency.exponentialRampToValueAtTime(6000, at + 0.35);
    f.frequency.exponentialRampToValueAtTime(200, at + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.25, at + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.2);
    s.connect(f).connect(g);
    g.connect(this.bus);
    g.connect(this.verbIn);
    s.start(at);
    s.stop(at + 1.3);
  }

  /** Little in-key "blip" for taps. */
  blip(): void {
    if (!this.on || !this.ctx) return;
    const notes = [74, 77, 81, 84, 86];
    this.bell(notes[Math.floor(Math.random() * notes.length)], this.ctx.currentTime + 0.01, 0.8);
  }

  suspend(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) {
      clearInterval(this.timer);
      this.ctx.suspend().catch(() => {});
    } else if (this.on) {
      this.ctx.resume().then(() => {
        this.next = this.ctx!.currentTime + 0.1;
        clearInterval(this.timer);
        this.timer = window.setInterval(this.tick, 25);
      });
    }
  }
}

export const music = new SpaceJam();
const KEY = 'atlas-music';

/** Header button. Off by default; the choice is remembered (it starts on the next gesture). */
export function initMusicToggle(): void {
  const btn = document.getElementById('music-toggle') as HTMLButtonElement | null;
  if (!btn) return;
  const sync = () => {
    btn.setAttribute('aria-pressed', String(music.on));
    btn.querySelector('.mv__label')!.textContent = t(music.on ? 'music.on' : 'music.off');
    btn.title = t('music.title');
    btn.setAttribute('aria-label', `${t(music.on ? 'music.on' : 'music.off')} — ${t('music.title')}`);
  };
  music.onChange(sync);
  btn.addEventListener('click', () => {
    if (music.on) {
      music.stop();
      localStorage.setItem(KEY, '0');
    } else {
      music.start();
      localStorage.setItem(KEY, '1');
    }
    sync();
  });
  if (localStorage.getItem(KEY) === '1') {
    const kick = (e: Event) => {
      if ((e.target as HTMLElement)?.closest?.('#music-toggle')) return;
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
      music.start();
    };
    window.addEventListener('pointerdown', kick);
    window.addEventListener('keydown', kick);
  }
  document.addEventListener('visibilitychange', () => music.suspend(document.hidden));
  onLangChange(sync);
  sync();
}
