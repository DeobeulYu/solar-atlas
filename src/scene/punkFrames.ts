import * as THREE from 'three';

/**
 * LAYER 2 of the punk universe — each body is mounted on a stack of ANGULAR torn-paper
 * cut-outs (torn squares, off-kilter rectangles, chopped polygons).
 *
 * The planet itself stays a perfect sphere: only the paper behind it is cut. Because the
 * planet is rendered in WebGL, a DOM clip-path can't reach it, so every paper sheet is a
 * polygon stored as a polar profile (its edge distance from the planet centre for each of
 * 512 angles) in a tiny texture — the shader-side equivalent of an SVG clipPath. The polygon
 * is built in planet-radius units around the planet centre, so its offset is baked in, then
 * torn: a small random walk along the edge, a few bites, and some stretches left scissor-cut.
 *
 * Texture: 512 × 2, RGBA8.
 *   row 0  G sheet C edge · B sheet B edge · A sheet A edge   (radius, LO..HI)
 *   row 1  G sheet C white tear core · B … B · A … A          (width, 0..RIM)
 * Sheet C is the back-most and largest, A the front-most, closest to the planet.
 */

/** Tuning knobs for the paper stack behind each planet (sizes are × the planet radius). */
export const FRAME = {
  /** half-size of each sheet before jitter, how far its centre drifts off the planet, corner count */
  sheets: {
    c: { size: [1.6, 2.0], drift: 0.3, corners: [4, 6] },
    b: { size: [1.36, 1.62], drift: 0.22, corners: [4, 6] },
    a: { size: [1.16, 1.34], drift: 0.12, corners: [4, 7] },
  },
  /** how ragged the torn edges are (radius units) */
  tear: 0.022,
  /** paper inks (sRGB): back sheet C, middle sheet B, front sheet A */
  inks: {
    c: ['#0b0a0c', '#6b2bd9', '#2346ff', '#0b0a0c', '#ff2fa8'],
    b: ['#ff2fa8', '#ffe21a', '#2ee6ff', '#46e6b4', '#d6ff1f', '#ff2fa8'],
    a: ['#f2ecdc', '#dcd5c2', '#f2ecdc', '#ffe21a', '#2ee6ff'],
  },
  /** background collage brightness (0..1) and how much it calms around the planet */
  collageGain: 0.64,
  calm: 0.38,
};

const N = 512;
const LO = 0.6, HI = 3.4, RIM = 0.3;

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

type Pt = [number, number];
interface SheetKnob {
  size: number[];
  drift: number;
  corners: number[];
}

/** An irregular angular sheet: a jittered, rotated rectangle with ripped-off corners and a kink. */
function sheetPolygon(r: () => number, knob: SheetKnob): Pt[] {
  const [s0, s1] = knob.size;
  const hw = s0 + r() * (s1 - s0);
  const hh = hw * (0.82 + r() * 0.34); // torn squares and off-kilter rectangles
  const rot = (r() - 0.5) * 0.9;
  const ox = (r() - 0.5) * 2 * knob.drift, oy = (r() - 0.5) * 2 * knob.drift;
  const j = () => 0.88 + r() * 0.24;
  // counter-clockwise corners, each pushed around so nothing is square-on
  let pts: Pt[] = [
    [hw * j(), hh * j()],
    [-hw * j(), hh * j()],
    [-hw * j(), -hh * j()],
    [hw * j(), -hh * j()],
  ];
  const want = knob.corners[0] + Math.floor(r() * (knob.corners[1] - knob.corners[0] + 1));
  // rip one or two corners off into a short diagonal
  const chops = Math.min(2, Math.max(0, want - 4));
  for (let c = 0; c < chops; c++) {
    const i = Math.floor(r() * pts.length);
    const p = pts[i], prev = pts[(i + pts.length - 1) % pts.length], next = pts[(i + 1) % pts.length];
    const t1 = 0.12 + r() * 0.22, t2 = 0.12 + r() * 0.22;
    const a: Pt = [p[0] + (prev[0] - p[0]) * t1, p[1] + (prev[1] - p[1]) * t1];
    const b: Pt = [p[0] + (next[0] - p[0]) * t2, p[1] + (next[1] - p[1]) * t2];
    pts.splice(i, 1, a, b);
  }
  // a shallow mid-edge kink (the tear changed direction) on most sheets
  if (r() < 0.75) {
    const i = Math.floor(r() * pts.length);
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const t = 0.3 + r() * 0.4, k = (r() - 0.35) * 0.18;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len; // outward normal of a CCW loop
    pts.splice(i + 1, 0, [p[0] + (q[0] - p[0]) * t + nx * k, p[1] + (q[1] - p[1]) * t + ny * k]);
  }
  const cr = Math.cos(rot), sr = Math.sin(rot);
  pts = pts.map(([x, y]) => [x * cr - y * sr + ox, x * sr + y * cr + oy]);
  return pts;
}

/** Edge distance of a polygon (containing the origin) along each of N angles. */
function polarOf(poly: Pt[]): Float32Array {
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2 - Math.PI; // shader reads u = atan(y, x) / 2π + 0.5
    const dx = Math.cos(th), dy = Math.sin(th);
    let best = Infinity;
    for (let k = 0; k < poly.length; k++) {
      const [ax, ay] = poly[k], [bx, by] = poly[(k + 1) % poly.length];
      const ex = bx - ax, ey = by - ay;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (ax * ey - ay * ex) / den; // distance along the ray
      const s = (ax * dy - ay * dx) / den; // position along the edge
      if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.min(best, t);
    }
    out[i] = Number.isFinite(best) ? best : 1.5;
  }
  return out;
}

/** Tear the straight edges: fibre wiggle + a few bites, with some stretches left scissor-cut. */
function tear(edge: Float32Array, r: () => number, amp: number): void {
  let v = 0;
  let cut = r() < 0.5 ? 1 : 0;
  for (let i = 0; i < N; i++) {
    if (r() < 0.012) cut = 1 - cut;
    v += (r() - 0.5) * amp - v * 0.25;
    edge[i] += cut ? v * 0.15 : v + (r() - 0.5) * amp * 0.35;
  }
  for (let b = 0; b < 3; b++) {
    const at = Math.floor(r() * N), len = 4 + Math.floor(r() * 14), depth = -(0.02 + r() * 0.06);
    for (let k = 0; k < len; k++) edge[(at + k) % N] += depth * Math.sin((k / len) * Math.PI);
  }
}

/** White torn core: wide on one to three stretches of the edge, a hairline elsewhere. */
function rimProfile(r: () => number): Float32Array {
  const w = new Float32Array(N).fill(0.006);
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
    const e = polarOf(sheetPolygon(r, FRAME.sheets[k]));
    tear(e, r, FRAME.tear);
    return e;
  });
  const rims = keys.map((_, n) => rimProfile(rng(seedOf(id, 41 + n * 5))));
  const data = new Uint8Array(N * 2 * 4);
  const enc = (v: number, lo: number, hi: number) => Math.round(255 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))));
  for (let i = 0; i < N; i++) {
    for (let n = 0; n < 3; n++) {
      data[i * 4 + 1 + n] = enc(edges[n][i], LO, HI);
      data[(N + i) * 4 + 1 + n] = enc(rims[n][i], 0, RIM);
    }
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

/** The three paper inks behind a body (stable per body; the front sheet never repeats the neon). */
export function inksFor(id: string): FrameInks {
  const hit = inkCache.get(id);
  if (hit) return hit;
  const pick = (list: string[], salt: number) => list[seedOf(id, salt) % list.length];
  const b = pick(FRAME.inks.b, 9);
  let a = pick(FRAME.inks.a, 13);
  if (a === b) a = '#f2ecdc';
  let c = pick(FRAME.inks.c, 17);
  if (c === b) c = '#0b0a0c';
  const out = { c: new THREE.Color(c), b: new THREE.Color(b), a: new THREE.Color(a) };
  inkCache.set(id, out);
  return out;
}

/** Decode ranges the shader needs (kept beside the encoder so they never drift apart). */
export const TEAR_RANGE = { lo: LO, hi: HI, rim: RIM };
