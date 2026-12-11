import { onLangChange, t } from '../i18n';

/**
 * "Orbit Slow Jam": an original space R&B loop, synthesised live with the Web Audio API.
 * No audio files: every sound is built from oscillators and noise.
 *  - five tracks (76 / 66 / 88 / 94 / 98 BPM), swung 16ths
 *  - Dm9 → Gm9 → B♭maj7(♯11) → A7(♭9), one bar each
 *  - FM electric-piano chords, a wide detuned pad, a round sub bass, soft kick, snare on 2 & 4,
 *    swung hats, bell arpeggios into a dotted-8th delay, a long generated reverb and vinyl crackle
 *  - every 16 bars the drums drop out for a 4-bar "multiverse" breakdown with a filter sweep
 */
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

type Chord = { root: number; notes: number[]; bell: number[] };
/** [bar 0–3, 16th step, midi note, length in 16ths] */
type Note = [number, number, number, number];
interface Song {
  id: string;
  bpm: number;
  swing: number;
  style: 'slow' | 'lullaby' | 'groove' | 'neosoul' | 'bounce';
  chords: Chord[];
  lead: Note[];
}

/** Five original tracks in one mood (space R&B), different tempo, key, groove and tune. */
export const SONGS: Song[] = [
  {
    // Dm9 → Gm9 → B♭maj7♯11 → A7♭9 · swung slow jam, keys + bell call-and-response
    id: 'orbit',
    bpm: 76,
    swing: 0.18,
    style: 'slow',
    chords: [
      { root: 38, notes: [50, 53, 57, 60, 64], bell: [74, 77, 81, 76] },
      { root: 43, notes: [55, 58, 62, 65, 69], bell: [74, 77, 79, 81] },
      { root: 46, notes: [50, 53, 57, 58, 64], bell: [77, 81, 82, 76] },
      { root: 45, notes: [49, 52, 55, 58, 61], bell: [73, 76, 79, 82] },
    ],
    lead: [],
  },
  {
    // E♭maj9 → Cm11 → A♭maj9 → B♭13sus · half-time, dreamy, a slow sung-like lead
    id: 'nebula',
    bpm: 66,
    swing: 0.1,
    style: 'lullaby',
    chords: [
      { root: 39, notes: [51, 55, 58, 62, 65], bell: [75, 79, 82, 86] },
      { root: 36, notes: [51, 55, 58, 60, 65], bell: [72, 75, 79, 82] },
      { root: 44, notes: [51, 55, 56, 60, 62], bell: [72, 75, 80, 79] },
      { root: 46, notes: [56, 58, 60, 63, 67], bell: [70, 75, 77, 79] },
    ],
    lead: [
      [0, 0, 70, 6], [0, 6, 72, 2], [0, 8, 75, 8],
      [1, 0, 74, 4], [1, 4, 72, 4], [1, 8, 70, 8],
      [2, 0, 67, 6], [2, 6, 68, 2], [2, 8, 72, 6], [2, 14, 70, 2],
      [3, 0, 70, 12], [3, 12, 67, 4],
    ],
  },
  {
    // Am9 → Fmaj7♯11 → Dm9 → E7♯9 · bouncy 16th bass, finger snaps, a hooky lead
    id: 'horizon',
    bpm: 88,
    swing: 0.22,
    style: 'groove',
    chords: [
      { root: 45, notes: [57, 60, 64, 67, 71], bell: [81, 84, 88, 86] },
      { root: 41, notes: [53, 57, 60, 64, 71], bell: [77, 81, 84, 83] },
      { root: 38, notes: [53, 57, 60, 62, 64], bell: [74, 77, 81, 79] },
      { root: 40, notes: [56, 62, 64, 67], bell: [76, 80, 83, 86] },
    ],
    lead: [
      [0, 0, 76, 2], [0, 2, 79, 2], [0, 4, 81, 4], [0, 10, 79, 2], [0, 12, 76, 4],
      [1, 0, 74, 3], [1, 3, 76, 3], [1, 6, 72, 6],
      [2, 0, 76, 2], [2, 2, 79, 2], [2, 4, 84, 4], [2, 8, 83, 2], [2, 10, 81, 6],
      [3, 0, 80, 4], [3, 4, 76, 4], [3, 8, 71, 8],
    ],
  },
  {
    // Fm9 → B♭m9 → E♭13 → A♭maj9 · 94 BPM neo-soul: lazy off-beat keys, rimshots, ghosted kick
    id: 'satellite',
    bpm: 94,
    swing: 0.16,
    style: 'neosoul',
    chords: [
      { root: 41, notes: [56, 60, 63, 65, 67], bell: [77, 80, 84, 82] },
      { root: 46, notes: [56, 58, 60, 61, 65], bell: [77, 80, 82, 85] },
      { root: 39, notes: [55, 60, 61, 65], bell: [79, 82, 84, 85] },
      { root: 44, notes: [56, 58, 60, 63, 67], bell: [75, 79, 80, 84] },
    ],
    lead: [
      [0, 0, 77, 3], [0, 3, 80, 3], [0, 6, 82, 2], [0, 8, 84, 6], [0, 14, 82, 2],
      [1, 0, 80, 4], [1, 4, 77, 4], [1, 10, 75, 6],
      [2, 2, 72, 2], [2, 4, 75, 2], [2, 6, 77, 4], [2, 10, 80, 2], [2, 12, 77, 4],
      [3, 0, 75, 8], [3, 8, 72, 4], [3, 12, 70, 4],
    ],
  },
  {
    // E♭maj9 → Dm7 → Cm9 → F13sus · 98 BPM bounce: claps, rolling hats, a sliding sub, pluck hook
    id: 'bounce',
    bpm: 98,
    swing: 0.08,
    style: 'bounce',
    chords: [
      { root: 39, notes: [55, 58, 62, 63, 65], bell: [79, 82, 86, 87] },
      { root: 38, notes: [57, 60, 62, 65], bell: [77, 81, 84, 86] },
      { root: 36, notes: [55, 58, 62, 63, 67], bell: [75, 79, 82, 86] },
      { root: 41, notes: [58, 60, 62, 63, 67], bell: [77, 79, 82, 84] },
    ],
    lead: [
      [0, 2, 75, 2], [0, 4, 77, 2], [0, 6, 79, 4], [0, 11, 77, 1], [0, 12, 75, 4],
      [1, 0, 74, 6], [1, 8, 72, 2], [1, 10, 74, 2], [1, 12, 69, 4],
      [2, 2, 72, 2], [2, 4, 75, 2], [2, 6, 79, 3], [2, 9, 82, 3], [2, 12, 79, 4],
      [3, 0, 77, 6], [3, 6, 75, 2], [3, 8, 74, 8],
    ],
  },
];

class SpaceJam {
  private ctx: AudioContext | null = null;
  song: Song = SONGS[0];
  private STEP = 60 / SONGS[0].bpm / 4;
  private dl!: DelayNode;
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
    const dl = (this.dl = ctx.createDelay(2));
    dl.delayTime.value = this.STEP * 3;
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

  /** Rimshot: a short, woody click (neo-soul backbeat). */
  private rim(at: number): void {
    this.noiseHit(at, 'bandpass', 3200, 4, 0.13, 0.04, 0.5);
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(520, at);
    const g = ctx.createGain();
    this.env(g, at, 0.1, 0.001, 0.05);
    o.connect(g).connect(this.bus);
    o.start(at);
    o.stop(at + 0.08);
  }

  /** Clap: a few noise bursts a hair apart, then a short roomy tail. */
  private clap(at: number): void {
    for (const k of [0, 0.009, 0.019]) this.noiseHit(at + k, 'bandpass', 1500, 1.4, 0.16, 0.03, 0.3);
    this.noiseHit(at + 0.028, 'bandpass', 1300, 0.9, 0.18, 0.2, 1);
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
  /** Soft sung-like lead: triangle + sine with delayed vibrato, into delay and reverb. */
  private lead(note: number, at: number, len: number, vel = 1): void {
    const ctx = this.ctx!;
    const f = midi(note);
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    o2.frequency.value = f * 2;
    const vib = ctx.createOscillator();
    const vibG = ctx.createGain();
    vib.frequency.value = 5.2;
    vibG.gain.setValueAtTime(0, at);
    vibG.gain.linearRampToValueAtTime(f * 0.012, at + Math.min(0.5, len * 0.6));
    vib.connect(vibG);
    vibG.connect(o.frequency);
    vibG.connect(o2.frequency);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const g = ctx.createGain();
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.07 * vel, at + 0.06);
    g.gain.setTargetAtTime(0.05 * vel, at + 0.1, 0.2);
    g.gain.setTargetAtTime(0.0001, at + len, 0.12);
    o.connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(g);
    g.connect(this.bus);
    g.connect(this.delayIn);
    g.connect(this.verbIn);
    for (const x of [o, o2, vib]) {
      x.start(at);
      x.stop(at + len + 0.8);
    }
  }

  private schedule(step: number, at: number): void {
    const song = this.song;
    const S = this.STEP;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const section = bar % 16;
    const breakdown = section >= 12; // bars 13–16: drums out, filter sweep
    const chord = song.chords[bar % 4];
    const stab = (vel: number, len: number) => chord.notes.forEach((n, i) => this.keys(n, at + i * 0.012, vel, len));

    if (s === 0) {
      this.pad(chord.notes, at, S * 16, breakdown ? 1 : song.style === 'lullaby' ? 0.6 : 0.3);
      if (section === 12) this.bus.frequency.setTargetAtTime(900, at, 0.6);
      if (section === 15) this.bus.frequency.setTargetAtTime(16000, at + S * 12, 0.25);
    }
    // the tune: bars 5–12 of every 16 (8 bars = the 4-bar phrase twice)
    if (song.lead.length && section >= 4 && section < 12)
      for (const [b, st, n, len] of song.lead) if (b === bar % 4 && st === s) this.lead(n, at, S * len, section >= 8 ? 1 : 0.8);

    if (song.style === 'slow') {
      if (s === 0) stab(1, S * 7);
      if (s === 6) stab(0.65, S * 4);
      if (s === 13 && bar % 2 === 1) stab(0.45, S * 3);
      if (!breakdown) {
        const r = chord.root;
        if (s === 0) this.bass(r, at, S * 5);
        if (s === 7) this.bass(r, at, S * 2, 0.7);
        if (s === 10) this.bass(r + (bar % 2 ? 7 : 12), at, S * 3, 0.75);
        if (s === 14 && bar % 4 === 3) this.bass(r - 2, at, S * 2, 0.6);
        if (s === 0 || s === 10 || (s === 7 && bar % 2 === 1)) this.kick(at, s === 0 ? 1 : 0.75);
        if (s === 4 || s === 12) this.snare(at);
        if (s % 2 === 0) this.hat(at, s % 4 === 0 ? 0.8 : 0.5, s === 14 && bar % 4 === 1);
        if (s === 15 && Math.random() < 0.35) {
          this.hat(at, 0.35);
          this.hat(at + S / 2, 0.3);
        }
      } else if (s === 0) this.bass(chord.root, at, S * 14, 0.55);
      if ((bar % 4 >= 2 || breakdown) && s % 2 === 0 && s < 12) this.bell(chord.bell[(s / 2) % chord.bell.length] + (breakdown && s >= 8 ? 12 : 0), at, 0.5 + Math.random() * 0.4);
      return;
    }

    if (song.style === 'lullaby') {
      if (s === 0) stab(0.8, S * 14);
      if (s === 10 && bar % 2 === 0) stab(0.4, S * 5);
      if (!breakdown) {
        if (s === 0) this.bass(chord.root, at, S * 10, 0.9);
        if (s === 12) this.bass(chord.root + 7, at, S * 4, 0.6);
        // half-time: kick on 1 and the "a" of 3, one snare on beat 3
        if (s === 0 || (s === 11 && bar % 2 === 1)) this.kick(at, s === 0 ? 0.9 : 0.6);
        if (s === 8) this.snare(at);
        if (s % 2 === 0) this.hat(at, s % 4 === 0 ? 0.45 : 0.3);
      } else if (s === 0) this.bass(chord.root, at, S * 15, 0.5);
      // music-box triplet-ish bells: every 3rd 16th in the 2nd half of each phrase
      if ((bar % 4 >= 2 || breakdown) && s % 3 === 0 && s < 15) this.bell(chord.bell[(s / 3) % chord.bell.length], at, 0.35 + Math.random() * 0.3);
      return;
    }

    if (song.style === 'neosoul') {
      // lazy, behind-the-beat keys on the off-beats
      if (s === 0) stab(0.75, S * 5);
      if (s === 7) stab(0.55, S * 3);
      if (s === 10 && bar % 2 === 0) stab(0.45, S * 4);
      if (!breakdown) {
        const r = chord.root;
        const line: [number, number, number, number][] = [
          [0, 0, 4, 1], [5, 12, 1, 0.55], [6, 0, 2, 0.8], [10, 7, 2, 0.75], [13, 10, 1, 0.5], [14, 12, 2, 0.7],
        ];
        for (const [st, iv, len, v] of line) if (st === s) this.bass(r + iv, at, S * len, v);
        if (s === 0 || s === 9 || (s === 3 && bar % 2 === 1)) this.kick(at, s === 0 ? 1 : s === 3 ? 0.45 : 0.8);
        if (s === 4 || s === 12) this.rim(at);
        if (s === 12 && bar % 4 === 3) this.snare(at);
        this.hat(at, s % 4 === 0 ? 0.55 : s % 2 === 0 ? 0.4 : 0.22, s === 14 && bar % 2 === 1);
      } else if (s === 0) this.bass(chord.root, at, S * 14, 0.55);
      if ((bar % 4 === 3 || breakdown) && s % 4 === 2) this.bell(chord.bell[(s >> 2) % chord.bell.length], at, 0.4 + Math.random() * 0.3);
      return;
    }

    if (song.style === 'bounce') {
      if (s === 0) stab(0.85, S * 6);
      if (s === 6 || (s === 14 && bar % 2 === 0)) stab(0.5, S * 2);
      if (!breakdown) {
        const r = chord.root;
        // sub follows the kick, with an octave jump at the end of each bar
        if (s === 0) this.bass(r, at, S * 3, 1);
        if (s === 3) this.bass(r, at, S * 3, 0.8);
        if (s === 10) this.bass(r + 7, at, S * 2, 0.8);
        if (s === 14) this.bass(r + 12, at, S * 2, 0.7);
        if (s === 0 || s === 3 || s === 10 || (s === 11 && bar % 2 === 1)) this.kick(at, s === 0 ? 1 : 0.75);
        if (s === 4 || s === 12) this.clap(at);
        // straight 8ths with rolls (32nds) into beats 2 and 4
        if (s % 2 === 0) this.hat(at, s % 4 === 0 ? 0.6 : 0.45);
        if (s === 7 || s === 15) {
          this.hat(at, 0.3);
          this.hat(at + S / 2, 0.38);
          if (bar % 2 === 1) this.hat(at + S * 0.75, 0.42);
        }
      } else if (s === 0) this.bass(chord.root, at, S * 14, 0.55);
      if (breakdown && s % 2 === 0) this.bell(chord.bell[(s / 2) % chord.bell.length] + (s >= 8 ? 12 : 0), at, 0.45 + Math.random() * 0.3);
      return;
    }

    // groove
    if (s === 2 || s === 6 || (s === 11 && bar % 2 === 1)) stab(s === 2 ? 0.8 : 0.55, S * 2);
    if (!breakdown) {
      const r = chord.root;
      const line: [number, number, number][] = [
        [0, 0, 2], [3, 12, 1], [6, 7, 2], [8, 0, 2], [10, 12, 1], [13, 10, 1], [14, 7, 2],
      ];
      for (const [st, iv, len] of line) if (st === s) this.bass(r + iv, at, S * len, st === 0 ? 1 : 0.7);
      if (s === 0 || s === 6 || (s === 8 && bar % 2 === 0) || s === 14) this.kick(at, s === 0 ? 1 : 0.7);
      if (s === 4 || s === 12) {
        this.snare(at);
        this.noiseHit(at + 0.005, 'bandpass', 2600, 3, 0.16, 0.06, 0.6); // finger snap
      }
      this.hat(at, s % 4 === 2 ? 0.75 : s % 2 === 0 ? 0.45 : 0.25, s === 6 && bar % 2 === 0);
    } else if (s === 0) this.bass(chord.root, at, S * 14, 0.55);
    if (breakdown && s % 2 === 0) this.bell(chord.bell[(s / 2) % chord.bell.length] + (s >= 8 ? 12 : 0), at, 0.45 + Math.random() * 0.3);
  }

  /** Change track; if playing, the new one starts on the next 16th. */
  setSong(i: number): void {
    const song = SONGS[(i + SONGS.length) % SONGS.length];
    if (song === this.song) return;
    this.song = song;
    this.STEP = 60 / song.bpm / 4;
    if (this.ctx) {
      this.dl.delayTime.setTargetAtTime(this.STEP * 3, this.ctx.currentTime, 0.1);
      this.bus.frequency.setTargetAtTime(16000, this.ctx.currentTime, 0.1);
      this.step = 0;
    }
    this.listeners.forEach((f) => f(this.on));
  }

  private tick = () => {
    const ctx = this.ctx!;
    while (this.next < ctx.currentTime + 0.15) {
      const swing = this.step % 2 === 1 ? this.STEP * this.song.swing : 0;
      this.schedule(this.step, this.next + swing);
      this.next += this.STEP;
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
const SONG_KEY = 'atlas-song';

/** Header button. Off by default; the choice is remembered (it starts on the next gesture). */
export function initMusicToggle(): void {
  const btn = document.getElementById('music-toggle') as HTMLButtonElement | null;
  if (!btn) return;
  const sync = () => {
    btn.setAttribute('aria-pressed', String(music.on));
    btn.querySelector('.mv__label')!.textContent = t(music.on ? 'music.on' : 'music.off');
    // phones: the long label is hidden, so a note icon + a short word says "this is the music"
    const short = btn.querySelector('.music__short');
    if (short) short.textContent = t('music.off');
    btn.title = t('music.title');
    btn.setAttribute('aria-label', `${t(music.on ? 'music.on' : 'music.off')} — ${t('music.title')}`);
  };
  // track picker: a small ▾ button next to the toggle opens a menu of the songs
  const saved = Number(localStorage.getItem(SONG_KEY) ?? 0);
  if (saved > 0 && saved < SONGS.length) music.setSong(saved);
  const pickBtn = document.getElementById('music-pick') as HTMLButtonElement | null;
  const menu = document.getElementById('music-menu') as HTMLDivElement | null;
  const renderMenu = () => {
    if (!menu) return;
    const cur = SONGS.indexOf(music.song);
    menu.innerHTML = `<p class="music-menu__t">${t('music.pick')}</p>${SONGS.map(
      (_, i) => `<button type="button" role="menuitemradio" aria-checked="${i === cur}" data-song="${i}"><span class="music-menu__n">${i + 1}</span><span><b>${t(`music.t${i}`)}</b><small>${t(`music.d${i}`)}</small></span>${i === cur && music.on ? '<i class="music-menu__eq" aria-hidden="true"><i></i><i></i><i></i></i>' : ''}</button>`,
    ).join('')}`;
  };
  const setMenu = (open: boolean) => {
    if (!menu || !pickBtn) return;
    menu.hidden = !open;
    pickBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      renderMenu();
      (menu.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus();
    }
  };
  pickBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenu(menu!.hidden === true);
  });
  menu?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-song]');
    if (!b) return;
    const i = Number(b.dataset.song);
    music.setSong(i);
    localStorage.setItem(SONG_KEY, String(i));
    if (!music.on) {
      music.start();
      localStorage.setItem(KEY, '1');
    }
    renderMenu();
    setTimeout(() => setMenu(false), 350);
  });
  document.addEventListener('click', (e) => {
    if (menu && !menu.hidden && !(e.target as HTMLElement).closest('#music-menu, #music-pick')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && !menu.hidden) {
      setMenu(false);
      pickBtn?.focus();
    }
  });
  music.onChange(() => {
    sync();
    if (menu && !menu.hidden) renderMenu();
  });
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
  onLangChange(() => {
    sync();
    if (pickBtn) pickBtn.setAttribute('aria-label', t('music.pick'));
    if (menu && !menu.hidden) renderMenu();
  });
  if (pickBtn) pickBtn.setAttribute('aria-label', t('music.pick'));
  sync();
}
