/// <reference lib="webworker" />
/**
 * Paints the base layer of a body's equirectangular texture off the main thread:
 * 3-D value-noise fbm sampled on the sphere (no seam), posterized into flat comic tones,
 * with a fine anisotropic "brush" grain so flat areas read as painted.
 */
import type { Recipe } from './recipes';

interface BakeRequest {
  id: number;
  recipe: Recipe;
  width: number;
  height: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function makeNoise(seed: number) {
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = seed * 9301 + 49297;
  for (let i = 255; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = new Float32Array(256);
  for (let i = 0; i < 256; i++) grad[i] = (p[i] / 255) * 2 - 1;
  const fade = (t: number) => t * t * (3 - 2 * t);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const h = (x: number, y: number, z: number) => grad[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
  const noise = (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
    const x00 = lerp(h(xi, yi, zi), h(xi + 1, yi, zi), xf);
    const x10 = lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf);
    const x01 = lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf);
    const x11 = lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf);
    return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
  };
  const fbm = (x: number, y: number, z: number, oct = 5) => {
    let a = 0.5, f = 0;
    for (let i = 0; i < oct; i++) {
      f += a * noise(x, y, z);
      x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.3;
      a *= 0.5;
    }
    return f;
  };
  return { noise, fbm };
}

function bake({ recipe: r, width: W, height: H }: BakeRequest): Uint8ClampedArray {
  const out = new Uint8ClampedArray(W * H * 4);
  const { noise, fbm } = makeNoise(r.seed);
  const pal = r.palette.map(hexToRgb);
  const steps = Math.max(2, r.steps);
  const sc = r.scale;
  const turb = r.turbulence ?? 0.3;
  const bands = r.bands ?? 0;

  for (let y = 0; y < H; y++) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let x = 0; x < W; x++) {
      const lon = ((x + 0.5) / W) * Math.PI * 2 - Math.PI;
      const px = cl * Math.cos(lon), py = sl, pz = -cl * Math.sin(lon);
      let v: number;
      let alpha = 255;

      switch (r.type) {
        case 'gas': {
          // latitude bands warped by turbulence; noise stretched along longitude
          const w = fbm(px * sc, py * sc * 5, pz * sc, 4) * turb;
          const swirl = fbm(px * sc * 2.5 + 7, py * sc * 9, pz * sc * 2.5, 4) * 0.35;
          const b = Math.sin((lat + w * 0.35) * bands + swirl * 2) * 0.5 + 0.5;
          const polar = Math.max(0, Math.abs(sl) - 0.75) * 2.2;
          v = b * 0.85 + swirl * 0.4 + 0.1 - polar * 0.6;
          break;
        }
        case 'ice': {
          const w = fbm(px * sc, py * sc * 3, pz * sc, 4);
          v = bands > 0 ? Math.sin(lat * bands + w * turb * 6) * 0.25 + 0.5 + w * 0.3 : 0.55 + fbm(px * sc, py * sc, pz * sc) * 0.9;
          break;
        }
        case 'venus': {
          // thick swirling cloud deck: chevron-shaped super-rotation flow
          const w = fbm(px * sc, py * sc * 2, pz * sc, 5);
          const chevron = Math.abs(sl) * 2.2;
          v = Math.sin(lon * 2 + chevron * 3 + w * 4) * 0.25 + 0.5 + w * 0.5;
          break;
        }
        case 'clouds': {
          const w = fbm(px * sc + 3, py * sc * 1.6, pz * sc, 6);
          const storms = fbm(px * sc * 0.6, py * sc * 0.6 + 4, pz * sc * 0.6, 3);
          const lat3 = Math.cos(lat * 3); // ITCZ + mid-latitude storm tracks
          const dens = w * 1.25 + storms * 0.6 + lat3 * 0.12 + 0.02;
          const c = dens < 0.08 ? 0 : dens < 0.2 ? 0.55 : 0.95; // posterized coverage
          alpha = Math.round(c * 255);
          v = 1;
          break;
        }
        default: {
          v = 0.5 + fbm(px * sc, py * sc, pz * sc) * 1.1;
          // large-scale albedo variation
          v += fbm(px * sc * 0.35 + 5, py * sc * 0.35, pz * sc * 0.35, 3) * 0.6;
        }
      }

      // painted brush grain: fine noise stretched east-west
      const grain = noise(px * 90, py * 320, pz * 90) * 0.05;
      v = Math.min(0.999, Math.max(0, v + grain));
      // posterize → flat tones
      const q = Math.floor(v * steps) / (steps - 1);
      const t = Math.min(1, q) * (pal.length - 1);
      const i0 = Math.floor(t), i1 = Math.min(pal.length - 1, i0 + 1), k = t - i0;
      const c0 = pal[i0], c1 = pal[i1];
      const o = (y * W + x) * 4;
      out[o] = c0[0] + (c1[0] - c0[0]) * k;
      out[o + 1] = c0[1] + (c1[1] - c0[1]) * k;
      out[o + 2] = c0[2] + (c1[2] - c0[2]) * k;
      out[o + 3] = alpha;
    }
  }
  return out;
}

self.onmessage = (e: MessageEvent<BakeRequest>) => {
  const data = bake(e.data);
  (self as DedicatedWorkerGlobalScope).postMessage({ id: e.data.id, data }, [data.buffer]);
};
