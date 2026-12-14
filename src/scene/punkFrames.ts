import * as THREE from 'three';

/**
 * LAYER 2 of the punk universe — each body is a hand-cut punk STICKER: the planet (always a
 * perfect sphere) inside a thick white die-cut contour that follows its silhouette, mounted
 * on 2–3 ORGANIC torn-paper pieces — roughly planet-shaped but lopsided, with a few torn
 * flaps poking out, bites taken out, fibre wiggle and a white torn core along the edge.
 * Never polygons, never an even circle, never a zigzag or scallop.
 *
 * Because the planet is rendered in WebGL, a DOM clip-path can't reach it, so every outline
 * is a polar profile (edge distance from the planet centre for each of 512 angles, in planet
 * radii) in a tiny texture — the shader-side equivalent of an SVG clipPath. Each paper's
 * small offset is baked into its profile.
 *
 * Texture: 512 × 2, RGBA8.
 *   row 0  R sticker contour width (0..RIM) · G paper C edge · B paper B edge · A paper A edge (LO..HI)
 *   row 1  R spare · G paper C white tear core · B … B · A … A                    (width, 0..RIM)
 * Paper C is the back-most and largest, A the front-most, just behind the sticker.
 */

/** Tuning knobs for the paper stack behind each planet (sizes are × the planet radius). */
export const FRAME = {
  /** base radius range, centre drift, lumpiness, torn flaps (count range, height range) */
  sheets: {
    c: { size: [1.2, 1.3], drift: 0.13, lump: 0.13, flaps: [2, 3], flapH: [0.08, 0.2] },
    b: { size: [1.13, 1.2], drift: 0.1, lump: 0.1, flaps: [1, 3], flapH: [0.06, 0.16] },
    a: { size: [1.08, 1.13], drift: 0.05, lump: 0.06, flaps: [1, 2], flapH: [0.04, 0.1] },
  },
  /** white die-cut sticker contour around the sphere: width range (radii) */
  sticker: [0.045, 0.085],
  /** how ragged the torn edges are (radius units) */
  tear: 0.016,
  /** paper inks (sRGB): back paper C, middle paper B, front paper A — all three differ per body */
  inks: {
    c: ['#2346ff', '#6b2bd9', '#ff2fa8', '#0b0a0c', '#2ee6ff'],
    b: ['#ff2fa8', '#ffe21a', '#2ee6ff', '#46e6b4', '#d6ff1f', '#ff2fa8'],
    a: ['#ffe21a', '#2ee6ff', '#ff2fa8', '#f2ecdc', '#6b2bd9', '#2346ff'],
  },
  /** background collage brightness (0..1) and how much it calms around the planet */
  collageGain: 0.64,
  calm: 0.38,
};

const N = 512;
const LO = 0.6, HI = 3.4, RIM = 0.3; // keep in step with sheetEdge / sheetRim in ComicEffect.ts

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function seedOf(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

interface SheetKnob {
  size: number[];
  drift: number;
  lump: number;
  flaps: number[];
  flapH: number[];
}

const TAU = Math.PI * 2;
/** angle of sample i — the shader reads u = atan(y, x) / 2π + 0.5 */
const angOf = (i: number) => (i / N) * TAU - Math.PI;
/** shortest signed angle difference */
const dAng = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/**
 * An organic paper piece around the planet: a lopsided blob (low harmonics), shifted off
 * centre, with a few torn flaps — sharp, asymmetric points where the tear ran out — and a
 * couple of shallow bites.
 */
function organicProfile(r: () => number, k: SheetKnob): Float32Array {
  const out = new Float32Array(N);
  const base = k.size[0] + r() * (k.size[1] - k.size[0]);
  const ox = (r() - 0.5) * 2 * k.drift, oy = (r() - 0.5) * 2 * k.drift;
  const harm = [2, 3, 4, 5].map((n) => ({ n, a: (k.lump / (n * 0.6)) * (0.4 + r() * 0.6), ph: r() * TAU }));
  const nFlaps = k.flaps[0] + Math.floor(r() * (k.flaps[1] - k.flaps[0] + 1));
  const flaps = Array.from({ length: nFlaps }, () => ({
    at: r() * TAU,
    h: k.flapH[0] + r() * (k.flapH[1] - k.flapH[0]),
    wl: 0.18 + r() * 0.4, // width on each side differs: torn corners, not symmetric spikes
    wr: 0.12 + r() * 0.3,
    sharp: 0.9 + r() * 0.8,
  }));
  const bites = Array.from({ length: 1 + Math.floor(r() * 3) }, () => ({ at: r() * TAU, d: 0.02 + r() * 0.05, w: 0.1 + r() * 0.3 }));
  // chunky torn stretches: a closed, smoothed random walk (straight-ish runs that change course)
  const walk = new Float32Array(N);
  let v = 0, slope = 0;
  for (let i = 0; i < N; i++) {
    if (r() < 0.04) slope = (r() - 0.5) * 0.004;
    v += slope - v * 0.01;
    walk[i] = v;
  }
  for (let i = 0; i < N; i++) walk[i] -= ((walk[N - 1] - walk[0]) * i) / (N - 1);
  const wm = walk.reduce((a, b) => a + b, 0) / N;
  for (let i = 0; i < N; i++) {
    const th = angOf(i);
    let rad = base + (walk[i] - wm) * (k.lump / 0.1);
    for (const h of harm) rad += h.a * Math.cos(h.n * th + h.ph);
    // offset centre → distance along this ray to a circle-ish shape centred at (ox, oy)
    rad += ox * Math.cos(th) + oy * Math.sin(th);
    for (const f of flaps) {
      const d = dAng(th, f.at);
      const w = d < 0 ? f.wl : f.wr;
      const t = Math.max(0, 1 - Math.abs(d) / w);
      rad += f.h * Math.pow(t, f.sharp);
    }
    for (const b of bites) {
      const d = dAng(th, b.at) / b.w;
      if (Math.abs(d) < 1) rad -= b.d * (1 - d * d);
    }
    out[i] = rad;
  }
  return out;
}

/** The white die-cut contour: a smoothly wandering width that hugs the sphere, never even. */
function stickerProfile(r: () => number): Float32Array {
  const [w0, w1] = FRAME.sticker;
  const out = new Float32Array(N);
  const harm = [1, 2, 3, 5, 7].map((n) => ({ n, a: (0.5 + r() * 0.5) / n, ph: r() * TAU }));
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < N; i++) {
    let v = 0;
    for (const h of harm) v += h.a * Math.cos(h.n * angOf(i) + h.ph);
    out[i] = v;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  // a couple of little nubs where the scissors wandered
  const nubs = Array.from({ length: 2 + Math.floor(r() * 2) }, () => ({ at: r() * TAU, w: 0.06 + r() * 0.1, h: 0.012 + r() * 0.02 }));
  for (let i = 0; i < N; i++) {
    let w = w0 + ((out[i] - lo) / (hi - lo || 1)) * (w1 - w0);
    for (const n of nubs) w += n.h * Math.max(0, 1 - Math.abs(dAng(angOf(i), n.at)) / n.w);
    out[i] = w;
  }
  return out;
}

/** Tear the edge: fibre wiggle + a few small bites, with some stretches left scissor-cut. */
function tear(edge: Float32Array, r: () => number, amp: number): void {
  let v = 0;
  let cut = r() < 0.5 ? 1 : 0;
  for (let i = 0; i < N; i++) {
    if (r() < 0.012) cut = 1 - cut;
    v += (r() - 0.5) * amp - v * 0.25;
    edge[i] += cut ? v * 0.15 : v + (r() - 0.5) * amp * 0.35;
  }
  for (let b = 0; b < 3; b++) {
    const at = Math.floor(r() * N), len = 4 + Math.floor(r() * 14), depth = -(0.015 + r() * 0.04);
    for (let k = 0; k < len; k++) edge[(at + k) % N] += depth * Math.sin((k / len) * Math.PI);
  }
}

/** White torn core: wide on one to three stretches of the edge, a hairline elsewhere. */
function rimProfile(r: () => number): Float32Array {
  const w = new Float32Array(N).fill(0.007);
  const arcs = 1 + Math.floor(r() * 3);
  for (let a = 0; a < arcs; a++) {
    const at = Math.floor(r() * N), len = 30 + Math.floor(r() * 120), peak = 0.03 + r() * 0.1;
    let jag = 0;
    for (let k = 0; k < len; k++) {
      jag += (r() - 0.5) * 0.02 - jag * 0.2;
      const env = Math.pow(Math.sin((k / len) * Math.PI), 0.7);
      const i = (at + k) % N;
      w[i] = Math.max(w[i], Math.max(0.004, peak * env + jag));
    }
  }
  for (let i = 0; i < N; i++) w[i] += r() * 0.008;
  return w;
}

const cache = new Map<string, THREE.DataTexture>();

/** The angular paper stack of one body (cached). */
export function tearTexture(id: string): THREE.DataTexture {
  const hit = cache.get(id);
  if (hit) return hit;
  const keys = ['c', 'b', 'a'] as const;
  const edges = keys.map((k, n) => {
    const r = rng(seedOf(id, 11 + n * 7));
    const e = organicProfile(r, FRAME.sheets[k]);
    tear(e, r, FRAME.tear);
    for (let i = 0; i < N; i++) e[i] = Math.max(e[i], 1.07); // always peeks out past the sticker
    return e;
  });
  const sticker = stickerProfile(rng(seedOf(id, 77)));
  const rims = keys.map((_, n) => rimProfile(rng(seedOf(id, 41 + n * 5))));
  const data = new Uint8Array(N * 2 * 4);
  const enc = (v: number, lo: number, hi: number) => Math.round(255 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))));
  for (let i = 0; i < N; i++) {
    for (let n = 0; n < 3; n++) {
      data[i * 4 + 1 + n] = enc(edges[n][i], LO, HI);
      data[(N + i) * 4 + 1 + n] = enc(rims[n][i], 0, RIM);
    }
    data[i * 4] = enc(sticker[i], 0, RIM);
  }
  const tex = new THREE.DataTexture(data, N, 2, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cache.set(id, tex);
  return tex;
}

export interface FrameInks {
  c: THREE.Color;
  b: THREE.Color;
  a: THREE.Color;
}
const inkCache = new Map<string, FrameInks>();

/** The three paper inks behind a body (stable per body; the three always differ). */
export function inksFor(id: string): FrameInks {
  const hit = inkCache.get(id);
  if (hit) return hit;
  const pick = (list: string[], salt: number, not: string[]) => {
    const start = seedOf(id, salt) % list.length;
    for (let i = 0; i < list.length; i++) {
      const v = list[(start + i) % list.length];
      if (!not.includes(v)) return v;
    }
    return list[start];
  };
  const b = pick(FRAME.inks.b, 9, []);
  const a = pick(FRAME.inks.a, 13, [b]);
  const c = pick(FRAME.inks.c, 17, [a, b]);
  const out = { c: new THREE.Color(c), b: new THREE.Color(b), a: new THREE.Color(a) };
  inkCache.set(id, out);
  return out;
}

/** Decode ranges the shader needs (kept beside the encoder so they never drift apart). */
export const TEAR_RANGE = { lo: LO, hi: HI, rim: RIM };
