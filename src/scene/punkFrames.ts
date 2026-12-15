import * as THREE from 'three';

/**
 * LAYER 2 of the punk universe — the frame around the planet in focus.
 *
 * A hand-made punk-zine "hit" behind the world, drawn per body with Canvas2D and handed to
 * the post pass as one texture centred on the planet (ComicEffect samples it in planet-radius
 * units). General techniques only — starburst, halftone, lightning bolts, marker scribbles,
 * a fat hand-inked outline — no characters, logos or copied artwork.
 *
 * Colour rule (the user's): each frame is ONE colour family (light / main / dark / deep of one
 * hue) plus yellow accents and black ink. No white sticker, no mixed paper stocks.
 */

/** Tuning knobs (sizes in planet radii; 1 = the focus radius, ≈ 1.04 × the true disc). */
export const FRAME = {
  /** half-width of the square the frame is drawn in — keep in step with uFrameExt */
  extent: 1.9,
  /** canvas size in px (square) */
  px: 1024,
  /** default starburst: spike count, valley radius, tip radius range */
  burst: { spikes: [10, 14], inner: [1.16, 1.3], tip: [1.55, 2.3] },
  /** lightning bolt length range (only the 'crack' motif keeps one) */
  boltLen: [0.4, 0.6],
  /** how far the paper reaches past the world: ρ → 1 + (ρ − 1)·reach (keeps the collage modest) */
  reach: { main: 0.42, back: 0.5 },
  /** how ragged the torn paper edges are (radius units) */
  tear: 0.035,
  /** hand-inked outline around the sphere: outer radius range */
  outline: [1.045, 1.06],
  /**
   * Colour family per world (sRGB), picked to sit with the planet's own colours:
   * light / main / dark / deep shades of one hue, plus the bolt and outline inks.
   * Worlds not listed derive a family from their accent colour.
   */
  palettes: {
    sun: { light: '#ffd66b', main: '#ff8a1f', dark: '#b8360f', deep: '#4a1204', bolt: '#fff3a8', rim: '#e0222b' },
    mercury: { light: '#dcd8e4', main: '#9b94ab', dark: '#4b4658', deep: '#1f1c26', bolt: '#ffe21a', rim: '#ffb11f' },
    venus: { light: '#ffe3a3', main: '#f0ad45', dark: '#8a5a14', deep: '#3a2405', bolt: '#fff3a8', rim: '#ff5a36' },
    earth: { light: '#8fe3ff', main: '#1e8fe0', dark: '#0d4a8a', deep: '#06213f', bolt: '#ffe21a', rim: '#ffb11f' },
    moon: { light: '#f0f0f0', main: '#b4b4b8', dark: '#5a5a60', deep: '#222226', bolt: '#ffe21a', rim: '#ffb11f' },
    mars: { light: '#ff9a6b', main: '#d9481f', dark: '#7a1e0a', deep: '#2e0a03', bolt: '#ffe21a', rim: '#ffd21a' },
    jupiter: { light: '#ffd8a8', main: '#e0894a', dark: '#8a4a1f', deep: '#3a1c0a', bolt: '#ffe21a', rim: '#ffe21a' },
    saturn: { light: '#fff0b8', main: '#e8c15a', dark: '#8f6a1c', deep: '#3b2a08', bolt: '#fff7d1', rim: '#ff8a1f' },
    uranus: { light: '#c4fbff', main: '#4fd8e6', dark: '#0f7b8a', deep: '#063239', bolt: '#ffe21a', rim: '#ffb11f' },
    neptune: { light: '#8fa8ff', main: '#3050f0', dark: '#142a8a', deep: '#070f3a', bolt: '#ffe21a', rim: '#ffb11f' },
    pluto: { light: '#ffe0cc', main: '#e8a58a', dark: '#8a4f3c', deep: '#3a1d14', bolt: '#ffe21a', rim: '#ff6f91' },
    halley: { light: '#d8f4ff', main: '#7cc8f0', dark: '#24608a', deep: '#0a2a40', bolt: '#ffe21a', rim: '#ffb11f' },
  } as Record<string, Palette>,
  /** each world's own frame shape (see MOTIFS); unlisted worlds get a starburst variant */
  motif: {
    sun: 'flames', mercury: 'shards', venus: 'cloud', earth: 'splat', moon: 'crescent', mars: 'crack',
    jupiter: 'bands', saturn: 'ellipse', uranus: 'crystal', neptune: 'waves', pluto: 'heart', halley: 'comet',
  } as Record<string, Motif>,
  ink: '#0b0a0c',
  /** background collage brightness (0..1) and how much it calms around the planet */
  collageGain: 0.64,
  calm: 0.38,
};

type Ctx = CanvasRenderingContext2D;
interface Palette { light: string; main: string; dark: string; deep: string; bolt: string; rim: string }
type Motif = 'burst' | 'flames' | 'shards' | 'cloud' | 'splat' | 'crescent' | 'crack' | 'bands' | 'ellipse' | 'crystal' | 'waves' | 'heart' | 'comet';
type Pts = [number, number][];
/** a frame shape: one or more polygons, filled with the nonzero or even-odd rule */
interface Shape { polys: Pts[]; evenodd?: boolean }
const TAU = Math.PI * 2;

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

const span = (r: () => number, [a, b]: number[]) => a + (b - a) * r();

/** Irregular starburst: spikes of uneven length and width, tips a little off-axis. */
function burstPath(r: () => number, spikes: number, inner: number[], tip: number[]): [number, number][] {
  const pts: [number, number][] = [];
  const rot = r() * TAU;
  // uneven spacing so it never looks like a gear
  const w: number[] = [];
  for (let i = 0; i < spikes; i++) w.push(0.6 + r() * 0.9);
  const sum = w.reduce((a, b) => a + b, 0);
  let a = rot;
  for (let i = 0; i < spikes; i++) {
    const step = (w[i] / sum) * TAU;
    const v = span(r, inner);
    pts.push([Math.cos(a) * v, Math.sin(a) * v]);
    const long = r() < 0.35 ? 1 : 0.72 + r() * 0.2; // a few spikes shoot out much further
    const t = inner[1] + (span(r, tip) - inner[1]) * long;
    const ta = a + step * (0.35 + r() * 0.3);
    pts.push([Math.cos(ta) * t, Math.sin(ta) * t]);
    a += step;
  }
  return pts;
}

function poly(ctx: Ctx, pts: [number, number][]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Halftone dots clipped to the current path; dot size grows with distance from the centre. */
function halftone(ctx: Ctx, colour: string, pitch: number, angle: number, from: number, to: number, maxR: number): void {
  ctx.save();
  ctx.clip();
  ctx.fillStyle = colour;
  const c = Math.cos(angle), s = Math.sin(angle);
  const E = FRAME.extent * 1.5;
  ctx.beginPath();
  for (let v = -E; v < E; v += pitch) {
    for (let u = -E; u < E; u += pitch) {
      const x = u * c - v * s, y = u * s + v * c;
      const d = Math.hypot(x, y);
      const k = Math.min(1, Math.max(0, (d - from) / (to - from)));
      const rr = maxR * pitch * k;
      if (rr < pitch * 0.06) continue;
      ctx.moveTo(x + rr, y);
      ctx.arc(x, y, rr, 0, TAU);
    }
  }
  ctx.fill();
  ctx.restore();
}

/** A jagged lightning bolt from radius r0 outward along angle a. */
function bolt(ctx: Ctx, r: () => number, a: number, r0: number, len: number, width: number, fill: string, ink: string): void {
  const kinks = 3 + Math.floor(r() * 2);
  const ax = Math.cos(a), ay = Math.sin(a);
  const nx = -ay, ny = ax;
  const left: [number, number][] = [], right: [number, number][] = [];
  let side = r() < 0.5 ? 1 : -1;
  for (let i = 0; i <= kinks; i++) {
    const t = i / kinks;
    const along = r0 + len * t;
    const off = i === 0 || i === kinks ? 0 : side * (0.07 + r() * 0.08);
    side = -side;
    const half = width * (1 - t) * (0.75 + r() * 0.5) * 0.5;
    const cx = ax * along + nx * off, cy = ay * along + ny * off;
    // the classic bolt step: the two edges are shifted along the axis, so each kink is a sharp notch
    const sh = (r() - 0.5) * 0.05;
    left.push([cx + nx * half + ax * sh, cy + ny * half + ay * sh]);
    right.push([cx - nx * half - ax * sh, cy - ny * half - ay * sh]);
  }
  const pts = left.concat(right.reverse());
  ctx.lineJoin = 'miter';
  poly(ctx, pts);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.05;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Marker scribble: a fast zigzag, a couple of passes, slightly different each time. */
function scribble(ctx: Ctx, r: () => number, x: number, y: number, size: number, ink: string): void {
  const ang = r() * TAU;
  const c = Math.cos(ang), s = Math.sin(ang);
  ctx.strokeStyle = ink;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = 0.022 + r() * 0.014;
    ctx.beginPath();
    const n = 5 + Math.floor(r() * 5);
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * size * 1.6 + (r() - 0.5) * 0.03;
      const v = (i % 2 ? 1 : -1) * size * (0.3 + r() * 0.25) + pass * 0.04;
      const px = x + u * c - v * s, py = y + u * s + v * c;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
}

function star(ctx: Ctx, x: number, y: number, R: number, rot: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? R * 0.42 : R;
    const a = rot + (i / 10) * TAU;
    i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** Wobbly ring between radii a and b (hand-inked, never a perfect circle). */
function ring(ctx: Ctx, r: () => number, a: number, b: number): void {
  const n = 160;
  const ph = [r() * TAU, r() * TAU, r() * TAU];
  const wob = (i: number, k: number) =>
    1 + 0.012 * Math.sin((i / n) * TAU * 3 + ph[0] + k) + 0.008 * Math.sin((i / n) * TAU * 7 + ph[1]) + 0.006 * Math.sin((i / n) * TAU * 13 + ph[2] + k);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * TAU, rr = b * wob(i, 0);
    i ? ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : ctx.moveTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  for (let i = n; i >= 0; i--) {
    const t = (i / n) * TAU, rr = a * wob(i, 1.3);
    ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  ctx.closePath();
}

// ---------- shape generators (planet radii; the planet covers r < ~1.05) ----------

/** sample a polar outline r(θ); `curl` bends tips sideways the further out they reach */
function polar(f: (t: number) => number, curl = 0, n = 900): Pts {
  const pts: Pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    const rr = f(t);
    const a = t + curl * (rr - 1.2);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return pts;
}

/** n tongues of uneven length around a core — flames (sharp, curled) or waves (broad, curled more) */
function tongues(r: () => number, n: number, inner: number, len: number[], sharp: number, curl: number): Pts {
  const L = Array.from({ length: n }, () => span(r, len));
  const ph = r();
  return polar((t) => {
    const u = (t / TAU) * n + ph;
    const i = ((Math.floor(u) % n) + n) % n;
    const f = u - Math.floor(u);
    return inner + L[i] * Math.pow(1 - Math.abs(2 * f - 1), sharp) + 0.015 * Math.sin(t * 37);
  }, curl);
}

function circle(x: number, y: number, R: number, n = 64, reverse = false): Pts {
  const pts: Pts = [];
  for (let i = 0; i < n; i++) {
    const a = ((reverse ? -i : i) / n) * TAU;
    pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]);
  }
  return pts;
}

function transform(pts: Pts, rot: number, sx: number, sy = sx, dx = 0, dy = 0): Pts {
  const c = Math.cos(rot), s = Math.sin(rot);
  return pts.map(([x, y]) => [(x * sx) * c - (y * sy) * s + dx, (x * sx) * s + (y * sy) * c + dy]);
}

/** a straight edge from a to b with a ragged tear across it */
function tornLine(r: () => number, a: [number, number], b: [number, number], amp: number, steps = 8): Pts {
  const pts: Pts = [];
  const nx = -(b[1] - a[1]), ny = b[0] - a[0];
  const l = Math.hypot(nx, ny) || 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const o = i === 0 || i === steps ? 0 : (r() - 0.5) * 2 * amp;
    pts.push([a[0] + (b[0] - a[0]) * t + (nx / l) * o, a[1] + (b[1] - a[1]) * t + (ny / l) * o]);
  }
  return pts;
}

function makeShape(m: Motif, r: () => number, back: boolean): Shape {
  const k = back ? 1.1 : 1; // the back layer sits a little further out
  switch (m) {
    case 'flames':
      return { polys: [tongues(r, back ? 13 : 17, 1.2 * k, [0.45, 1.15], 2.2, 0.55)] };
    case 'waves':
      return { polys: [tongues(r, back ? 6 : 8, 1.22 * k, [0.45, 0.95], 1.3, 1.1)] };
    case 'shards': {
      // a smashed pane: separate glass shards flying out, some with a second smaller shard
      const polys: Pts[] = [];
      const n = back ? 9 : 12;
      const a0 = r() * TAU;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU + (r() - 0.5) * 0.35;
        const w = 0.12 + r() * 0.2, d0 = 0.95, d1 = (1.55 + r() * 0.85) * k;
        const ta = a + (r() - 0.5) * 0.25;
        polys.push([[Math.cos(a - w) * d0, Math.sin(a - w) * d0], [Math.cos(ta) * d1, Math.sin(ta) * d1], [Math.cos(a + w * 0.6) * d0 * 1.08, Math.sin(a + w * 0.6) * d0 * 1.08], [Math.cos(a + w) * d0, Math.sin(a + w) * d0]]);
        if (r() < 0.5) {
          const b = a + w * 1.3, dd = d1 * (0.75 + r() * 0.15);
          polys.push([[Math.cos(b) * (dd - 0.3), Math.sin(b) * (dd - 0.3)], [Math.cos(b + 0.08) * (dd + 0.12), Math.sin(b + 0.08) * (dd + 0.12)], [Math.cos(b + 0.16) * (dd - 0.25), Math.sin(b + 0.16) * (dd - 0.25)]]);
        }
      }
      return { polys };
    }
    case 'cloud': {
      // a thick cloud of round puffs of uneven size
      const n = back ? 8 : 10;
      const H = Array.from({ length: n }, () => 0.22 + r() * 0.38);
      const ph = r();
      return { polys: [polar((t) => {
        const u = (t / TAU) * n + ph;
        const i = ((Math.floor(u) % n) + n) % n;
        const f = u - Math.floor(u);
        return 1.3 * k + H[i] * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
      })] };
    }
    case 'splat': {
      // a paint splat: a lumpy blob with long drips and flung droplets
      const drips = Array.from({ length: back ? 4 : 7 }, () => ({ a: r() * TAU, l: 0.35 + r() * 0.7, w: 0.04 + r() * 0.05 }));
      const ph = [r() * TAU, r() * TAU, r() * TAU];
      const body = polar((t) => {
        let v = 1.45 * k + 0.12 * Math.sin(2 * t + ph[0]) + 0.08 * Math.sin(3 * t + ph[1]) + 0.05 * Math.sin(5 * t + ph[2]);
        for (const d of drips) {
          const da = Math.atan2(Math.sin(t - d.a), Math.cos(t - d.a));
          v += d.l * Math.exp(-((da / d.w) ** 2));
        }
        return v;
      });
      const polys = [body];
      for (const d of drips) {
        const tip = 1.45 * k + d.l;
        polys.push(circle(Math.cos(d.a) * tip, Math.sin(d.a) * tip, d.w * 1.6));
      }
      for (let i = 0; i < (back ? 0 : 6); i++) {
        const a = r() * TAU, dd = 1.9 + r() * 0.45;
        polys.push(circle(Math.cos(a) * dd, Math.sin(a) * dd, 0.04 + r() * 0.06));
      }
      return { polys };
    }
    case 'crescent': {
      // a big moon crescent hugging the world (outer disc minus an offset disc)
      const a = r() * TAU;
      const R = 1.95 * k;
      return { polys: [circle(0, 0, R, 96), circle(Math.cos(a) * 0.55, Math.sin(a) * 0.55, R * 0.82, 96)], evenodd: true };
    }
    case 'crack':
      return { polys: [burstPath(r, back ? 18 : 26, [1.12 * k, 1.24 * k], [1.5 * k, 2.4])] };
    case 'bands': {
      // torn paper strips across the world, like a band poster
      const polys: Pts[] = [];
      const n = back ? 4 : 5;
      const tilt = -0.14 + (r() - 0.5) * 0.1 + (back ? 0.12 : 0);
      for (let i = 0; i < n; i++) {
        const y = -1.7 + (3.4 * (i + 0.5)) / n + (r() - 0.5) * 0.15;
        const h = 0.22 + r() * 0.22;
        const x0 = -(1.5 + r() * 0.9), x1 = 1.5 + r() * 0.9;
        const top = tornLine(r, [x0, y - h / 2], [x1, y - h / 2], 0.012, 10);
        const right = tornLine(r, [x1, y - h / 2], [x1 + (r() - 0.5) * 0.2, y + h / 2], 0.05, 5).slice(1);
        const bottom = tornLine(r, [x1 + 0.02, y + h / 2], [x0, y + h / 2], 0.012, 10).slice(1);
        const left = tornLine(r, [x0, y + h / 2], [x0 + (r() - 0.5) * 0.2, y - h / 2], 0.05, 5).slice(1);
        polys.push(transform([...top, ...right, ...bottom, ...left], tilt, k));
      }
      return { polys };
    }
    case 'ellipse':
      // a starburst squashed into a tilted ring plane
      return { polys: [transform(burstPath(r, back ? 14 : 18, [1.25, 1.35], [1.6, 2.2]), -0.38 + (back ? 0.15 : 0), 1.45 * k, 0.78 * k)] };
    case 'crystal': {
      // a cut crystal: a diamond with stepped facets
      const R = 2.05 * k, rot = Math.PI / 4 + (r() - 0.5) * 0.4 + (back ? 0.3 : 0);
      const corners: Pts = [];
      for (let i = 0; i < 4; i++) {
        const a = rot + (i / 4) * TAU;
        const rr = R * (i % 2 ? 0.86 : 1.08);
        corners.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      const pts: Pts = [];
      for (let i = 0; i < 4; i++) {
        const A = corners[i], B = corners[(i + 1) % 4];
        pts.push(A);
        for (const t of [0.33, 0.66]) {
          const mx = A[0] + (B[0] - A[0]) * t, my = A[1] + (B[1] - A[1]) * t;
          const notch = 0.9 + r() * 0.08;
          pts.push([mx * notch, my * notch]);
        }
      }
      return { polys: [pts] };
    }
    case 'heart': {
      const pts: Pts = [];
      for (let i = 0; i < 160; i++) {
        const t = (i / 160) * TAU;
        const x = 16 * Math.sin(t) ** 3;
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        pts.push([(x / 16) * 2.15 * k, (y / 16) * 2.15 * k + 0.25]);
      }
      return { polys: [transform(pts, (r() - 0.5) * 0.3 + (back ? 0.2 : 0), 1)] };
    }
    case 'comet': {
      // a streak blasting off to one side, jagged along its edges
      const a = Math.PI * 0.85 + (r() - 0.5) * 0.4 + (back ? 0.15 : 0);
      const ax = Math.cos(a), ay = Math.sin(a);
      const A: [number, number] = [-ay * 1.25, ax * 1.25], B: [number, number] = [ay * 1.25, -ax * 1.25];
      const T: [number, number] = [ax * 3.2, ay * 3.2];
      return { polys: [[...tornLine(r, A, T, 0.08, 12), ...tornLine(r, T, B, 0.08, 12).slice(1)], circle(0, 0, 1.3 * k, 48)] };
    }
    default:
      return { polys: [burstPath(r, Math.round(span(r, FRAME.burst.spikes)) + (back ? 3 : 0), FRAME.burst.inner.map((v) => v * k), FRAME.burst.tip.map((v) => v * k))] };
  }
}

/**
 * Keep the collage modest: pull everything outside the world in toward it (radius ρ → 1 + (ρ − 1)·f),
 * then tear every edge — a short random walk across it — so each piece reads as ripped paper.
 */
function paperize(sh: Shape, r: () => number, f: number, tear: number): Shape {
  const polys = sh.polys.map((p) => {
    const out: Pts = [];
    let walk = 0;
    for (let i = 0; i < p.length; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.025));
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        let x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        const rho = Math.hypot(x, y) || 1;
        const rho2 = rho <= 1 ? rho : 1 + (rho - 1) * f;
        x *= rho2 / rho;
        y *= rho2 / rho;
        walk = walk * 0.7 + (r() - 0.5) * tear;
        out.push([x + (x / rho2) * walk, y + (y / rho2) * walk]);
      }
    }
    return out;
  });
  return { polys, evenodd: sh.evenodd };
}

function shapePath(ctx: Ctx, sh: Shape): void {
  ctx.beginPath();
  for (const p of sh.polys) {
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
}

/** per-motif extras: how many bolts / scribbles and which little marks */
const EXTRAS: Record<Motif, { bolts: number; scribbles: number; marks: 'stars' | 'bubbles' | 'craters' | 'hearts' | 'curls' | 'zigzag' | 'orbit' | 'speed' }> = {
  burst: { bolts: 0, scribbles: 1, marks: 'stars' },
  flames: { bolts: 0, scribbles: 1, marks: 'stars' },
  shards: { bolts: 0, scribbles: 1, marks: 'stars' },
  cloud: { bolts: 0, scribbles: 0, marks: 'curls' },
  splat: { bolts: 0, scribbles: 1, marks: 'bubbles' },
  crescent: { bolts: 0, scribbles: 1, marks: 'craters' },
  crack: { bolts: 1, scribbles: 1, marks: 'stars' },
  bands: { bolts: 0, scribbles: 1, marks: 'zigzag' },
  ellipse: { bolts: 0, scribbles: 0, marks: 'orbit' },
  crystal: { bolts: 0, scribbles: 1, marks: 'stars' },
  waves: { bolts: 0, scribbles: 0, marks: 'bubbles' },
  heart: { bolts: 0, scribbles: 1, marks: 'hearts' },
  comet: { bolts: 0, scribbles: 0, marks: 'speed' },
};

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%)`;

/** a colour family for a world without its own palette, from its accent colour */
function paletteFor(id: string, accent?: string): Palette {
  const own = FRAME.palettes[id];
  if (own) return own;
  const [h, s0] = hexToHsl(accent ?? '#b23fd3');
  const s = Math.max(0.55, s0);
  return { light: hsl(h, s, 0.8), main: hsl(h, s, 0.55), dark: hsl(h, s, 0.28), deep: hsl(h, s, 0.12), bolt: '#ffe21a', rim: '#ffb11f' };
}

/** Draw the frame artwork for one world. */
export function drawFrame(id: string, accent?: string): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = FRAME.px;
  const ctx = cv.getContext('2d')!;
  const U = FRAME.px / (2 * FRAME.extent);
  ctx.setTransform(U, 0, 0, U, FRAME.px / 2, FRAME.px / 2);
  const r = rng(seedOf(id, 41));
  const pal = paletteFor(id, accent);
  const motif: Motif = FRAME.motif[id] ?? 'burst';
  const ex = EXTRAS[motif];
  const ink = FRAME.ink;
  const rule = (sh: Shape): CanvasFillRule => (sh.evenodd ? 'evenodd' : 'nonzero');

  // back layer: the same shape again, bigger and turned, in the dark shade with coarse dots
  const back = paperize(makeShape(motif, r, true), r, FRAME.reach.back, FRAME.tear);
  ctx.save();
  ctx.translate(0.03, 0.045);
  shapePath(ctx, back);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill(rule(back));
  ctx.restore();
  shapePath(ctx, back);
  ctx.fillStyle = pal.dark;
  ctx.fill(rule(back));
  ctx.save();
  shapePath(ctx, back);
  ctx.clip(rule(back));
  ctx.beginPath();
  ctx.rect(-9, -9, 18, 18);
  halftone(ctx, pal.deep, 0.05, 0.6, 1.05, 1.7, 0.4);
  ctx.restore();

  // main layer: drop shadow, main shade, halftone heavier toward the outside, light scratches, ink line
  const main = paperize(makeShape(motif, r, false), r, FRAME.reach.main, FRAME.tear);
  ctx.save();
  ctx.translate(0.035, 0.05);
  shapePath(ctx, main);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fill(rule(main));
  ctx.restore();
  shapePath(ctx, main);
  ctx.fillStyle = pal.main;
  ctx.fill(rule(main));
  ctx.save();
  shapePath(ctx, main);
  ctx.clip(rule(main));
  ctx.beginPath();
  ctx.rect(-9, -9, 18, 18);
  halftone(ctx, pal.dark, 0.035, 0.785, 1.05, 1.6, 0.42);
  ctx.strokeStyle = pal.light;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU, d = 1.1 + r() * 0.45;
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    ctx.lineWidth = 0.008 + r() * 0.012;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a + 0.4) * (0.04 + r() * 0.08), y + Math.sin(a + 0.4) * (0.04 + r() * 0.08));
    ctx.stroke();
  }
  ctx.restore();
  // the ripped edge: a pale fibre line in the light shade (never white), a hairline of ink outside it
  ctx.save();
  shapePath(ctx, main);
  ctx.clip(rule(main));
  shapePath(ctx, main);
  ctx.strokeStyle = pal.light;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.05;
  ctx.stroke();
  ctx.restore();
  shapePath(ctx, main);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.012;
  ctx.stroke();

  // marker scribbles in black
  for (let i = 0; i < ex.scribbles; i++) {
    const a = r() * TAU, d = 1.22 + r() * 0.2;
    scribble(ctx, r, Math.cos(a) * d, Math.sin(a) * d, 0.12 + r() * 0.06, ink);
  }

  // the motif's own little marks
  const twoTone = (w: number) => {
    ctx.lineWidth = w * 2;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.lineWidth = w;
    ctx.strokeStyle = pal.light;
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const spot = (lo: number, hi: number) => {
    const a = r() * TAU, d = lo + r() * (hi - lo);
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  if (ex.marks === 'stars') {
    for (let i = 0; i < 1; i++) {
      const [x, y] = spot(1.25, 1.45);
      star(ctx, x, y, 0.06 + r() * 0.03, r() * TAU);
      twoTone(0.011);
    }
  } else if (ex.marks === 'bubbles') {
    for (let i = 0; i < 3; i++) {
      const [x, y] = spot(1.2, 1.45);
      ctx.beginPath();
      ctx.arc(x, y, 0.025 + r() * 0.035, 0, TAU);
      twoTone(0.012);
    }
  } else if (ex.marks === 'craters') {
    for (let i = 0; i < 3; i++) {
      const [x, y] = spot(1.2, 1.45);
      const R = 0.03 + r() * 0.04;
      ctx.beginPath();
      ctx.arc(x, y, R, 0, TAU);
      ctx.fillStyle = pal.dark;
      ctx.fill();
      ctx.lineWidth = 0.016;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
  } else if (ex.marks === 'hearts') {
    for (let i = 0; i < 2; i++) {
      const [x, y] = spot(1.2, 1.4);
      const s = 0.045 + r() * 0.03;
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const t = (j / 40) * TAU;
        const hx = x + (16 * Math.sin(t) ** 3 / 16) * s, hy = y - ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * s;
        j ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy);
      }
      twoTone(0.012);
    }
  } else if (ex.marks === 'curls') {
    for (let i = 0; i < 2; i++) {
      const [x, y] = spot(1.22, 1.42);
      const s = 0.06 + r() * 0.04, dir = r() < 0.5 ? 1 : -1, a0 = r() * TAU;
      ctx.beginPath();
      for (let j = 0; j <= 60; j++) {
        const t = (j / 60) * TAU * 1.6;
        const rr = s * (1 - j / 75);
        const px = x + Math.cos(a0 + dir * t) * rr, py = y + Math.sin(a0 + dir * t) * rr;
        j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      twoTone(0.013);
    }
  } else if (ex.marks === 'zigzag') {
    for (let i = 0; i < 2; i++) {
      const y = -1.0 + r() * 2.0, x0 = -1.55 + r() * 0.2;
      ctx.beginPath();
      for (let j = 0; j <= 14; j++) {
        const px = x0 + j * 0.06, py = y + (j % 2 ? 0.05 : -0.05);
        j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      twoTone(0.012);
    }
  } else if (ex.marks === 'orbit') {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.5 - i * 0.08, 0.72 - i * 0.05, -0.38 + (r() - 0.5) * 0.1, 0.2 + r() * 0.5, Math.PI * (1.1 + r() * 0.4));
      twoTone(0.012);
    }
  } else if (ex.marks === 'speed') {
    for (let i = 0; i < 4; i++) {
      const y = (r() - 0.5) * 1.6, x0 = 1.2 + r() * 0.2;
      ctx.beginPath();
      ctx.moveTo(-x0, y);
      ctx.lineTo(-x0 - 0.2 - r() * 0.25, y + (r() - 0.5) * 0.06);
      twoTone(0.012);
    }
  }

  // lightning bolts shooting out from behind the world
  const a0 = r() * TAU;
  for (let i = 0; i < ex.bolts; i++) {
    const a = a0 + (i / Math.max(1, ex.bolts)) * TAU + (r() - 0.5) * 0.9;
    bolt(ctx, r, a, 0.95, span(r, FRAME.boltLen), 0.14 + r() * 0.05, pal.bolt, ink);
  }

  // the world's own hand-inked outline (thin), black edge, a dark misregistered copy behind
  const out = span(r, FRAME.outline);
  ctx.save();
  ctx.translate(0.02, -0.018);
  ring(ctx, r, 0.9, out);
  ctx.fillStyle = pal.dark;
  ctx.fill('evenodd');
  ctx.restore();
  ring(ctx, r, 0.9, out + 0.012);
  ctx.fillStyle = ink;
  ctx.fill('evenodd');
  ring(ctx, r, 0.9, out);
  ctx.fillStyle = pal.rim;
  ctx.fill('evenodd');
  return cv;
}

/** One texture, re-drawn when the framed world changes (a few recent ones are cached). */
export class FrameArt {
  readonly texture: THREE.CanvasTexture;
  private cache = new Map<string, HTMLCanvasElement>();
  private id = '';

  constructor() {
    const blank = document.createElement('canvas');
    blank.width = blank.height = 2;
    this.texture = new THREE.CanvasTexture(blank);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
  }

  set(id: string, accent?: string): void {
    if (id === this.id) return;
    this.id = id;
    let cv = this.cache.get(id);
    if (!cv) {
      cv = drawFrame(id, accent);
      this.cache.set(id, cv);
      if (this.cache.size > 4) this.cache.delete(this.cache.keys().next().value!);
    }
    // the first swap grows the 2×2 placeholder: the GPU copy must be re-allocated
    this.texture.dispose();
    this.texture.image = cv;
    this.texture.needsUpdate = true;
  }
}
