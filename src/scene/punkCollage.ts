import * as THREE from 'three';

/**
 * LAYER 1 of the punk universe — the background collage.
 *
 * Drawn once (and again on resize) into a 2-D canvas, then handed to the post pass as a
 * texture that sits behind everything. Nothing here knows about planets: the planet
 * cut-outs (layer 2) are a separate system in ComicEffect + punkFrames.ts.
 *
 * Mixed media, all generated (no images, no existing artwork): torn paper sheets with
 * fibrous white tear edges and drop shadows, black torn strips, newspaper columns with
 * headlines, magazine ransom words, halftone screens at different sizes / angles, marker
 * scribbles, stars, X marks, arrows, safety pins, starbursts and photocopy grain.
 */

/** Tuning knobs — change these to restyle the background without touching the drawing. */
export const COLLAGE = {
  /** neon inks, sRGB */
  pink: '#ff2fa8',
  mint: '#46e6b4',
  acid: '#d6ff1f',
  yellow: '#ffe21a',
  purple: '#6b2bd9',
  red: '#e8233c',
  blue: '#2346ff',
  paper: '#efe8d6',
  news: '#dcd5c2',
  ink: '#0b0a0c',
  /** how many sheets / strips / words / marks */
  sheets: 34,
  strips: 5,
  words: 7,
  marks: 26,
  pins: 5,
  bursts: 3,
};

type Ctx = CanvasRenderingContext2D;

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * A torn edge between two points: a random walk across the line, so every tear is
 * different — lopsided, with occasional bites, never a regular zigzag.
 */
function tornEdge(r: () => number, ax: number, ay: number, bx: number, by: number, rough: number): [number, number][] {
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const pts: [number, number][] = [];
  let off = 0;
  let t = 0;
  while (t < len) {
    const f = t / len;
    // walk, pulled back toward the line so the sheet keeps its size
    off += (r() - 0.5) * rough * 1.4 - off * 0.18;
    if (r() < 0.035) off += (r() - 0.3) * rough * 3.5; // a bite or a flap
    pts.push([ax + dx * f + nx * off, ay + dy * f + ny * off]);
    t += 3 + r() * 9;
  }
  return pts;
}

/** Outline of a torn rectangle (each side torn with its own roughness — some sides cut clean). */
function tornRect(r: () => number, w: number, h: number): [number, number][] {
  const corners: [number, number][] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const out: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    const cut = r() < 0.28; // scissor-cut side: almost straight
    out.push(...tornEdge(r, a[0], a[1], b[0], b[1], cut ? 0.8 : 4 + r() * 7));
  }
  return out;
}

function path(ctx: Ctx, pts: [number, number][], grow = 0): void {
  ctx.beginPath();
  // grow outward a little (for the white fibre underlay) by scaling from the centroid
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; }
  cx /= pts.length; cy /= pts.length;
  pts.forEach(([x, y], i) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    const k = (d + grow) / d;
    const px = cx + (x - cx) * k, py = cy + (y - cy) * k;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  });
  ctx.closePath();
}

/** Halftone screen clipped to the current path. */
function halftone(ctx: Ctx, r: () => number, w: number, h: number, colour: string, size: number, angle: number, fade: boolean): void {
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  const ext = Math.max(w, h);
  for (let y = -ext; y < ext; y += size) {
    for (let x = -ext; x < ext; x += size) {
      let k = 0.42;
      if (fade) k = 0.08 + 0.5 * Math.max(0, Math.min(1, (x / ext + 1) / 2 + (r() - 0.5) * 0.08));
      ctx.beginPath();
      ctx.arc(x, y, size * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const WORDS = ['ORBIT', 'COSMIC', 'NO GRAVITY', 'SOLAR NOISE', 'LOUD', 'DIY SPACE', 'ALL AGES', 'TONIGHT', 'STATIC', 'COMET', 'RINGS', 'NEBULA', 'SIGNAL', 'VOID'];
const NEWS = ['the probe reached the outer belt late last night', 'astronomers count more moons', 'a storm larger than earth', 'tickets at the door', 'second show 9:30 pm', 'all ages welcome', 'ice found in shadowed craters', 'the comet returns in 2061', 'radio static from the planet', 'no refunds'];

function newspaper(ctx: Ctx, r: () => number, w: number, h: number): void {
  ctx.fillStyle = COLLAGE.news;
  ctx.fillRect(-w, -h, w * 2, h * 2);
  ctx.fillStyle = 'rgba(20,18,16,0.82)';
  const col = 120 + r() * 60;
  let y = -h / 2 + 10;
  // a headline
  ctx.font = `900 ${16 + r() * 18}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(WORDS[Math.floor(r() * WORDS.length)], -w / 2 + 8, y + 22);
  y += 34;
  ctx.font = `10px Georgia, 'Times New Roman', serif`;
  while (y < h / 2) {
    for (let x = -w / 2 + 8; x < w / 2; x += col + 10) {
      ctx.fillText(NEWS[Math.floor(r() * NEWS.length)], x, y, col);
    }
    y += 11;
  }
}

function ransomWord(ctx: Ctx, r: () => number, word: string, x: number, y: number, size: number): void {
  const fonts = ["900 {s}px Georgia, serif", "{s}px Anton, Impact, sans-serif", "{s}px Bangers, Impact, sans-serif", "700 {s}px 'Courier New', monospace", "italic 700 {s}px 'Times New Roman', serif", "700 {s}px 'Space Grotesk', sans-serif"];
  const looks: [string, string][] = [
    [COLLAGE.paper, COLLAGE.ink], [COLLAGE.ink, COLLAGE.paper], [COLLAGE.pink, COLLAGE.ink],
    [COLLAGE.acid, COLLAGE.ink], [COLLAGE.mint, COLLAGE.ink], [COLLAGE.news, COLLAGE.ink], [COLLAGE.red, '#fff'],
  ];
  let cx = x;
  for (const ch of word) {
    if (ch === ' ') { cx += size * 0.45; continue; }
    const s = size * (0.8 + r() * 0.45);
    ctx.save();
    ctx.translate(cx, y + (r() - 0.5) * size * 0.2);
    ctx.rotate((r() - 0.5) * 0.35);
    ctx.font = fonts[Math.floor(r() * fonts.length)].replace('{s}', String(Math.round(s)));
    const m = ctx.measureText(ch).width;
    const [bg, fg] = looks[Math.floor(r() * looks.length)];
    const pts = tornRect(r, m + s * 0.3, s * 1.1);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    path(ctx, pts);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, s * 0.04);
    ctx.restore();
    cx += m + s * 0.38;
  }
}

/** Marker marks: X, star, arrow, squiggle, underline. */
function marker(ctx: Ctx, r: () => number, x: number, y: number, s: number, colour: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r() * Math.PI * 2);
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = s * (0.08 + r() * 0.06);
  const kind = Math.floor(r() * 5);
  const j = () => (r() - 0.5) * s * 0.12;
  ctx.beginPath();
  if (kind === 0) {
    ctx.moveTo(-s / 2 + j(), -s / 2 + j()); ctx.lineTo(s / 2 + j(), s / 2 + j());
    ctx.moveTo(s / 2 + j(), -s / 2 + j()); ctx.lineTo(-s / 2 + j(), s / 2 + j());
  } else if (kind === 1) {
    for (let i = 0; i <= 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * s / 2 + j(), py = Math.sin(a) * s / 2 + j();
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
  } else if (kind === 2) {
    ctx.moveTo(-s / 2, 0);
    ctx.quadraticCurveTo(0, -s * 0.3 + j(), s / 2, 0);
    ctx.moveTo(s / 2 - s * 0.2, -s * 0.18); ctx.lineTo(s / 2, 0); ctx.lineTo(s / 2 - s * 0.22, s * 0.16);
  } else if (kind === 3) {
    ctx.moveTo(-s / 2, 0);
    for (let i = 0; i < 7; i++) ctx.quadraticCurveTo(-s / 2 + (i + 0.5) * s / 7, (i % 2 ? 1 : -1) * s * 0.35 + j(), -s / 2 + (i + 1) * s / 7, j());
  } else {
    // scribbled loop
    ctx.moveTo(0, 0);
    for (let i = 0; i < 9; i++) ctx.lineTo((r() - 0.5) * s, (r() - 0.5) * s * 0.6);
  }
  ctx.stroke();
  ctx.restore();
}

function safetyPin(ctx: Ctx, r: () => number, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r() * Math.PI);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(0, -s * 0.12, 0, s * 0.12);
  g.addColorStop(0, '#f4f4f4');
  g.addColorStop(0.5, '#9a9a9a');
  g.addColorStop(1, '#d0d0d0');
  ctx.strokeStyle = g;
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s * 0.06);
  ctx.lineTo(s * 0.42, -s * 0.06);
  ctx.arc(s * 0.42, 0, s * 0.06, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(-s / 2 + s * 0.1, s * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#b9b9b9';
  ctx.fillRect(-s / 2 - s * 0.05, -s * 0.1, s * 0.16, s * 0.2);
  ctx.restore();
}

function starburst(ctx: Ctx, r: () => number, x: number, y: number, s: number, fill: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r() * Math.PI);
  const n = 9 + Math.floor(r() * 6);
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rad = i % 2 ? s * (0.32 + r() * 0.15) : s * (0.7 + r() * 0.45);
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  ctx.lineJoin = 'miter';
  path(ctx, pts);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(3, s * 0.04);
  ctx.strokeStyle = COLLAGE.ink;
  ctx.stroke();
  ctx.restore();
}

/** One torn sheet with a fibrous white tear edge and a drop shadow. */
function sheet(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number): void {
  const pts = tornRect(r, w, h);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((r() - 0.5) * 0.3);
  // shadow + white paper core showing where it was torn
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  path(ctx, pts, 2 + r() * 4);
  ctx.fillStyle = r() < 0.5 ? '#f7f4ec' : '#e9e4d6';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  path(ctx, pts);
  ctx.save();
  ctx.clip();
  const kind = r();
  if (kind < 0.24) newspaper(ctx, r, w, h);
  else {
    const fills = [COLLAGE.ink, COLLAGE.pink, COLLAGE.mint, COLLAGE.mint, COLLAGE.acid, COLLAGE.paper, COLLAGE.purple, COLLAGE.yellow, COLLAGE.red, COLLAGE.blue, '#8d8a85'];
    const base = fills[Math.floor(r() * fills.length)];
    ctx.fillStyle = base;
    ctx.fillRect(-w, -h, w * 2, h * 2);
    // print on it: halftone at its own size/angle, sometimes a photo-like fading screen
    const dark = base === COLLAGE.ink || base === COLLAGE.purple || base === COLLAGE.blue;
    if (r() < 0.75) halftone(ctx, r, w, h, dark ? 'rgba(255,255,255,0.75)' : 'rgba(10,10,12,0.55)', 4 + r() * 9, r() * Math.PI, r() < 0.4);
    if (r() < 0.25) {
      ctx.fillStyle = dark ? COLLAGE.paper : COLLAGE.ink;
      ctx.font = `900 ${Math.round(h * 0.5)}px Georgia, serif`;
      ctx.fillText(WORDS[Math.floor(r() * WORDS.length)].slice(0, 3), -w / 2 + 6, h * 0.2);
    }
  }
  ctx.restore();
  ctx.restore();
}

/** Wide black torn strip with ragged fibrous edges and scratches (the "ripped poster" layer). */
function blackStrip(ctx: Ctx, r: () => number, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((r() - 0.5) * 0.25);
  const top = tornEdge(r, -w / 2, -h / 2, w / 2, -h / 2, 10 + r() * 10);
  const bot = tornEdge(r, w / 2, h / 2, -w / 2, h / 2, 10 + r() * 10);
  const left = tornEdge(r, -w / 2, h / 2, -w / 2, -h / 2, 14);
  const pts = [...top, ...tornEdge(r, w / 2, -h / 2, w / 2, h / 2, 14), ...bot, ...left];
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 6;
  path(ctx, pts, 3);
  ctx.fillStyle = '#f3f0e8';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  path(ctx, pts);
  ctx.fillStyle = '#0d0c0e';
  ctx.fill();
  // scratches
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    const sx = (r() - 0.5) * w, sy = (r() - 0.5) * h;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 20 + r() * 80, sy + (r() - 0.5) * 8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCollage(width: number, height: number, seed = 7): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext('2d')!;
  const r = rng(seed);
  const W = width, H = height;
  const S = Math.min(W, H);

  // base: a grey newsprint wall, half-buried under black
  ctx.fillStyle = '#26242a';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  newspaper(ctx, r, W, H);
  ctx.restore();
  ctx.fillStyle = 'rgba(10,9,12,0.55)';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < COLLAGE.strips; i++) blackStrip(ctx, r, r() * W, (i + 0.5) / COLLAGE.strips * H, W * (0.6 + r() * 0.6), S * (0.12 + r() * 0.12));
  for (let i = 0; i < COLLAGE.bursts; i++) starburst(ctx, r, r() * W, r() * H, S * (0.16 + r() * 0.14), [COLLAGE.yellow, COLLAGE.pink, COLLAGE.mint][i % 3]);
  for (let i = 0; i < COLLAGE.sheets; i++) {
    const w = S * (0.12 + r() * 0.32), h = S * (0.08 + r() * 0.24);
    sheet(ctx, r, r() * W, r() * H, w, h);
  }
  for (let i = 0; i < COLLAGE.words; i++) {
    const word = WORDS[Math.floor(r() * WORDS.length)];
    ransomWord(ctx, r, word, r() * W * 0.8, r() * H, S * (0.045 + r() * 0.04));
  }
  const inks = [COLLAGE.acid, COLLAGE.acid, COLLAGE.pink, COLLAGE.mint, COLLAGE.ink, '#ffffff'];
  for (let i = 0; i < COLLAGE.marks; i++) marker(ctx, r, r() * W, r() * H, S * (0.05 + r() * 0.08), inks[Math.floor(r() * inks.length)]);
  for (let i = 0; i < COLLAGE.pins; i++) safetyPin(ctx, r, r() * W, r() * H, S * (0.09 + r() * 0.05));

  // photocopy: grain, toner streaks, a little blown-out contrast
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 34;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#000';
  for (let i = 0; i < 6; i++) ctx.fillRect(r() * W, 0, 1 + r() * 3, H);
  ctx.globalAlpha = 1;
  return cv;
}

/** Texture wrapper: lazily drawn, redrawn on resize (debounced). */
export class CollageTexture {
  readonly texture: THREE.CanvasTexture;
  private timer = 0;
  private drawn = '';

  constructor() {
    const blank = document.createElement('canvas');
    blank.width = blank.height = 2;
    this.texture = new THREE.CanvasTexture(blank);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
    window.addEventListener('resize', () => {
      if (!this.drawn) return;
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.ensure(true), 350);
    });
  }

  /** Draw (once) at roughly screen size, capped so phones stay cheap. */
  ensure(force = false): void {
    const scale = Math.min(1, 1600 / Math.max(window.innerWidth, window.innerHeight));
    const w = Math.round(window.innerWidth * scale), h = Math.round(window.innerHeight * scale);
    const key = `${w}x${h}`;
    if (!force && key === this.drawn) return;
    this.drawn = key;
    // the GPU copy was allocated at the old size (the 2×2 placeholder until punk is first
    // switched on): free it, or the bigger upload fails (GL_INVALID_VALUE) and the wall stays black
    this.texture.dispose();
    this.texture.image = drawCollage(w, h, 7);
    this.texture.needsUpdate = true;
  }
}
