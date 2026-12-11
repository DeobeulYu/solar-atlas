import * as THREE from 'three';

/**
 * LAYER 2 of the punk universe — each body's paper cut-out frame.
 *
 * The planet is rendered in WebGL, so a DOM clip-path can't reach it; instead every body
 * gets its own torn outline stored as a polar profile (radius and tear-edge width for each
 * of 512 angles) in a tiny texture — the shader-side equivalent of an SVG clipPath. The
 * profile is a closed random walk seeded by the body id, so each world tears differently,
 * lopsided, with bites and flaps, never a regular zigzag or scallop.
 *
 * Channels: R planet outline · G white torn-core width · B back paper A outline ·
 * A back paper B outline.
 */

/** Tuning knobs for the paper stack behind each planet (radii are × the planet radius). */
export const FRAME = {
  /** accent-tinted paper, peeking out down-right */
  a: { dx: 0.05, dy: -0.06, scale: 1.08 },
  /** neon paper, peeking out up-left */
  b: { dx: -0.07, dy: 0.055, scale: 1.15 },
  /** neon inks the back paper B picks from (sRGB) */
  neon: ['#46e6b4', '#ff2fa8', '#d6ff1f', '#46e6b4', '#ffe21a', '#6b2bd9'],
  /** background collage brightness (0..1) and how much it calms around the planet */
  collageGain: 0.64,
  calm: 0.38,
};

const N = 512;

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

/** A closed, smoothed random walk around the circle (values around 0). */
function closedWalk(r: () => number, step: number, smooth: number, bites: number): Float32Array {
  const w = new Float32Array(N);
  let v = 0;
  for (let i = 0; i < N; i++) {
    v += (r() - 0.5) * step - v * 0.02;
    w[i] = v;
  }
  // close the loop: remove the drift so the end meets the start
  const drift = w[N - 1] - w[0];
  for (let i = 0; i < N; i++) w[i] -= (drift * i) / (N - 1);
  // a few sudden bites / flaps (a tear that changed direction)
  for (let b = 0; b < bites; b++) {
    const at = Math.floor(r() * N), len = 6 + Math.floor(r() * 26), depth = (r() - 0.65) * step * 9;
    for (let k = 0; k < len; k++) w[(at + k) % N] += depth * Math.sin((k / len) * Math.PI);
  }
  // soften (circular box blur), keeping the small fibre wiggle from a second pass
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let k = -smooth; k <= smooth; k++) s += w[(i + k + N) % N];
    out[i] = s / (smooth * 2 + 1);
  }
  const mean = out.reduce((a, b) => a + b, 0) / N;
  for (let i = 0; i < N; i++) out[i] -= mean;
  return out;
}

/** Torn-core width: a few arcs where the tear pulled away a wide white strip, thin elsewhere. */
function rimProfile(r: () => number): Float32Array {
  const w = new Float32Array(N).fill(0.004);
  const arcs = 2 + Math.floor(r() * 3);
  for (let a = 0; a < arcs; a++) {
    const at = Math.floor(r() * N), len = 40 + Math.floor(r() * 150), peak = 0.03 + r() * 0.13;
    let jag = 0;
    for (let k = 0; k < len; k++) {
      jag += (r() - 0.5) * 0.02 - jag * 0.15;
      const env = Math.pow(Math.sin((k / len) * Math.PI), 0.6 + r() * 0.2);
      const i = (at + k) % N;
      w[i] = Math.max(w[i], Math.max(0.003, peak * env + jag));
    }
  }
  for (let i = 0; i < N; i++) w[i] += r() * 0.006; // fibres
  return w;
}

const cache = new Map<string, THREE.DataTexture>();
const neonCache = new Map<string, THREE.Color>();

/** The tear profile of one body (cached). */
export function tearTexture(id: string): THREE.DataTexture {
  const hit = cache.get(id);
  if (hit) return hit;
  const outline = closedWalk(rng(seedOf(id, 1)), 0.016, 3, 3);
  const rim = rimProfile(rng(seedOf(id, 2)));
  const pa = closedWalk(rng(seedOf(id, 3)), 0.03, 4, 4);
  const pb = closedWalk(rng(seedOf(id, 4)), 0.04, 5, 5);
  const data = new Uint8Array(N * 4);
  const enc = (v: number, lo: number, hi: number) => Math.round(255 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))));
  for (let i = 0; i < N; i++) {
    // keep the planet's own outline close to its true edge (0.96..1.06) — its look is preserved
    data[i * 4] = enc(1.01 + outline[i] * 1.6, 0.88, 1.08);
    data[i * 4 + 1] = enc(rim[i], 0, 0.18);
    data[i * 4 + 2] = enc(1 + pa[i] * 1.8, 0.9, 1.1);
    data[i * 4 + 3] = enc(1 + pb[i] * 2.0, 0.9, 1.1);
  }
  const tex = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cache.set(id, tex);
  return tex;
}

/** The neon paper colour behind a body (stable per body). */
export function neonFor(id: string): THREE.Color {
  const hit = neonCache.get(id);
  if (hit) return hit;
  const c = new THREE.Color(FRAME.neon[seedOf(id, 9) % FRAME.neon.length]);
  neonCache.set(id, c);
  return c;
}
