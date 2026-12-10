import * as THREE from 'three';
import { geoEquirectangular, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { RECIPES, type Recipe } from './recipes';
import { FEATURES, type SurfaceFeature } from '../data/features';
import type { EarthGeo } from '../picking/geo';
import { mulberry32 } from '../scene/Starfield';

/* ------------------------------------------------------------------ worker pool */
let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (d: Uint8ClampedArray) => void>();

function bakeBase(recipe: Recipe, width: number, height: number): Promise<Uint8ClampedArray> {
  if (!worker) {
    worker = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; data: Uint8ClampedArray }>) => {
      pending.get(e.data.id)?.(e.data.data);
      pending.delete(e.data.id);
    };
  }
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    worker!.postMessage({ id, recipe, width, height });
  });
}

/* ------------------------------------------------------------------ helpers */
const INK = 'rgba(8, 6, 18, 0.62)';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: false })!];
}

export function toTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Draw `fn` at x, and again wrapped across the date line when near an edge. */
function wrapped(W: number, x: number, rx: number, fn: (dx: number) => void) {
  fn(0);
  if (x - rx < 0) fn(W);
  if (x + rx > W) fn(-W);
}

function proj(W: number, H: number, lat: number, lon: number) {
  return { x: ((lon + 180) / 360) * W, y: ((90 - lat) / 180) * H };
}

/** Irregular painted blob (maria, seas, regions). */
function blob(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, rand: () => number, wobble = 0.22) {
  const n = 28;
  const phase = rand() * 10;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + Math.sin(a * 3 + phase) * wobble * 0.6 + (rand() - 0.5) * wobble;
    const x = cx + Math.cos(a) * rx * k;
    const y = cy + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

const RAYED = new Set(['tycho', 'copernicus', 'hokusai', 'pwyll', 'aristarchus']);

function paintFeature(ctx: CanvasRenderingContext2D, W: number, H: number, f: SurfaceFeature, r: Recipe, rand: () => number) {
  const { x, y } = proj(W, H, f.lat, f.lon);
  const cosLat = Math.max(0.12, Math.cos((f.lat * Math.PI) / 180));
  const ry = (f.r / 180) * H;
  const rx = ((f.rx ?? f.r) / 360) * W / cosLat;
  const dark = r.featureDark ?? '#222';
  const light = r.featureLight ?? '#eee';
  const lw = Math.max(1, W / 1024);

  if (f.kind === 'cap') {
    // polar cap: band beyond (90 - r) with a wavy edge
    const north = f.lat > 0;
    const edgeLat = north ? 90 - f.r : -90 + f.r;
    ctx.beginPath();
    const ey = (y0: number) => ((90 - y0) / 180) * H;
    ctx.moveTo(0, north ? 0 : H);
    for (let i = 0; i <= 72; i++) {
      const lon = -180 + i * 5;
      const wob = Math.sin(lon * 0.09 + f.r) * f.r * 0.18 + (rand() - 0.5) * f.r * 0.12;
      ctx.lineTo(((lon + 180) / 360) * W, ey(edgeLat + (north ? -wob : wob)));
    }
    ctx.lineTo(W, north ? 0 : H);
    ctx.closePath();
    ctx.fillStyle = f.id === 'mordor' ? dark : f.id === 'triton-scap' ? light : '#f3efe8';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 1.4;
    ctx.stroke();
    return;
  }
  if (f.id === 'hexagon') {
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const lon = -180 + i * 3;
      const lat = 77 + Math.cos((lon * 6 * Math.PI) / 180) * 1.6;
      const p = proj(W, H, lat, lon);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(W, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = '#8d8f86';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 2;
    ctx.stroke();
    return;
  }

  wrapped(W, x, rx * 1.4, (dx) => {
    const cx = x + dx;
    switch (f.kind) {
      case 'mare':
      case 'sea':
      case 'dunes':
      case 'chaos': {
        blob(ctx, cx, y, rx, ry, rand, f.kind === 'chaos' ? 0.4 : 0.25);
        ctx.fillStyle = f.kind === 'chaos' ? '#9a5a3c' : dark;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw * 1.3;
        ctx.stroke();
        break;
      }
      case 'highland':
      case 'plain':
      case 'region': {
        blob(ctx, cx, y, rx, ry, rand, 0.3);
        const lightish = ['sputnik', 'tombaugh', 'ishtar', 'aphrodite', 'lakshmi', 'galileo'].includes(f.id) ? light : dark;
        ctx.globalAlpha = f.id === 'galileo' ? 0.55 : 0.85;
        ctx.fillStyle = f.id === 'galileo' ? '#3f352d' : lightish;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw;
        ctx.stroke();
        break;
      }
      case 'storm': {
        ctx.beginPath();
        ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw * 2;
        ctx.stroke();
        // swirl rings
        ctx.strokeStyle = light;
        ctx.lineWidth = lw * 1.5;
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath();
          ctx.ellipse(cx + rx * 0.06 * k, y, rx * (1 - k * 0.24), ry * (1 - k * 0.24), 0, 0.3 * k, Math.PI * 1.4 + k);
          ctx.stroke();
        }
        if (f.id === 'gds') {
          ctx.fillStyle = '#f4f7ff';
          blob(ctx, cx + rx * 0.2, y + ry * 1.25, rx * 0.5, ry * 0.25, rand, 0.4);
          ctx.fill();
        }
        break;
      }
      case 'volcano': {
        const io = r === RECIPES.io;
        if (io) {
          // dark caldera + sulfur plume halo
          ctx.beginPath();
          ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = light;
          ctx.lineWidth = Math.max(lw * 2, ry * 0.22);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cx, y, rx * 0.32, ry * 0.32, 0, 0, Math.PI * 2);
          ctx.fillStyle = dark;
          ctx.fill();
          break;
        }
        for (let k = 3; k >= 1; k--) {
          ctx.beginPath();
          ctx.ellipse(cx, y, (rx * k) / 3, (ry * k) / 3, 0, 0, Math.PI * 2);
          ctx.fillStyle = k === 3 ? light : k === 2 ? 'rgba(255,255,255,0.12)' : dark;
          ctx.globalAlpha = k === 3 ? 0.55 : 1;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = INK;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
        break;
      }
      case 'canyon': {
        ctx.strokeStyle = dark;
        ctx.lineCap = 'round';
        for (let k = 0; k < (f.id === 'tiger' ? 4 : 3); k++) {
          ctx.beginPath();
          const off = (k - 1) * ry * 0.55;
          for (let i = 0; i <= 24; i++) {
            const t = i / 24;
            const px = cx - rx + t * rx * 2;
            const py = y + off + Math.sin(t * 9 + k) * ry * 0.18 + (rand() - 0.5) * ry * 0.15;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.lineWidth = Math.max(lw * 1.5, ry * (k === 1 ? 0.45 : 0.22));
          ctx.stroke();
        }
        break;
      }
      case 'basin':
      case 'crater': {
        if (RAYED.has(f.id)) {
          ctx.strokeStyle = light;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = lw * 1.2;
          for (let k = 0; k < 22; k++) {
            const a = rand() * Math.PI * 2;
            const len = (4 + rand() * 9) * Math.max(rx, ry);
            ctx.beginPath();
            ctx.moveTo(cx, y);
            ctx.lineTo(cx + Math.cos(a) * len * 1.0, y + Math.sin(a) * len * cosLat);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = f.kind === 'basin' ? 'rgba(0,0,0,0.18)' : dark;
        ctx.fill();
        ctx.lineWidth = Math.max(lw * 1.5, ry * 0.18);
        ctx.strokeStyle = light;
        ctx.stroke();
        ctx.lineWidth = lw;
        ctx.strokeStyle = INK;
        ctx.stroke();
        if (f.kind === 'basin') {
          ctx.beginPath();
          ctx.ellipse(cx, y, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (f.id === 'occator') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx, y, Math.max(2, ry * 0.22), 0, Math.PI * 2);
          ctx.arc(cx + rx * 0.4, y + ry * 0.2, Math.max(1.5, ry * 0.12), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      default:
        break;
    }
  });
}

function paintCraters(ctx: CanvasRenderingContext2D, W: number, H: number, r: Recipe, rand: () => number) {
  const n = r.craters ?? 0;
  const lw = Math.max(1, W / 1024);
  for (let i = 0; i < n; i++) {
    const lat = (Math.asin(rand() * 2 - 1) * 180) / Math.PI;
    const lon = rand() * 360 - 180;
    const size = 0.35 + Math.pow(rand(), 3.2) * 5;
    const { x, y } = proj(W, H, lat, lon);
    const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
    const ry = (size / 180) * H;
    const rx = (size / 360) * W / cosLat;
    wrapped(W, x, rx, (dx) => {
      ctx.beginPath();
      ctx.ellipse(x + dx, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = r.featureDark ?? '#000';
      ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = Math.max(lw, ry * 0.2);
      ctx.strokeStyle = r.featureLight ?? '#fff';
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (ry > 2.5) {
        ctx.lineWidth = lw * 0.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    });
  }
}

function paintCracks(ctx: CanvasRenderingContext2D, W: number, H: number, color: string, rand: () => number) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const lat0 = rand() * 140 - 70;
    const lon0 = rand() * 360 - 180;
    const len = 30 + rand() * 120;
    const dir = rand() * Math.PI * 2;
    ctx.beginPath();
    let prevX = -1;
    for (let s = 0; s <= 30; s++) {
      const t = (s / 30) * len;
      const lat = lat0 + Math.sin(dir) * t * 0.5 + Math.sin(t * 0.08 + i) * 4;
      const lon = (((lon0 + Math.cos(dir) * t + 180) % 360) + 360) % 360 - 180;
      const p = proj(W, H, Math.max(-85, Math.min(85, lat)), lon);
      if (s === 0 || Math.abs(p.x - prevX) > W / 2) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
      prevX = p.x;
    }
    ctx.globalAlpha = 0.5 + rand() * 0.4;
    ctx.lineWidth = Math.max(1, (W / 1024) * (0.8 + rand() * 2.2));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ public */
export async function paintBody(id: string, width: number): Promise<THREE.CanvasTexture> {
  const recipe = RECIPES[id];
  const W = width, H = width / 2;
  const base = await bakeBase(recipe, W, H);
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(base.buffer as ArrayBuffer), W, H), 0, 0);
  const rand = mulberry32(recipe.seed * 7 + 3);
  if (recipe.cracks) paintCracks(ctx, W, H, recipe.cracks, rand);
  paintCraters(ctx, W, H, recipe, rand);
  for (const f of FEATURES[id] ?? []) paintFeature(ctx, W, H, f, recipe, rand);
  return toTexture(canvas);
}

export async function paintClouds(id: 'earthClouds' | 'venusClouds', width: number): Promise<THREE.CanvasTexture> {
  const recipe = RECIPES[id];
  const W = width, H = width / 2;
  const base = await bakeBase(recipe, W, H);
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(base.buffer as ArrayBuffer), W, H), 0, 0);
  if (id === 'earthClouds') {
    // a few cyclone swirls (comic spirals)
    const rand = mulberry32(99);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const lat = (rand() < 0.5 ? 1 : -1) * (12 + rand() * 28);
      const lon = rand() * 360 - 180;
      const { x, y } = proj(W, H, lat, lon);
      const R = W * (0.012 + rand() * 0.012);
      const dirn = lat > 0 ? 1 : -1; // Coriolis: CCW north, CW south
      ctx.lineWidth = Math.max(2, W / 700);
      ctx.beginPath();
      for (let s = 0; s < 60; s++) {
        const a = s * 0.32 * dirn;
        const rr = R * (s / 60);
        const px = x + Math.cos(a) * rr * 1.3;
        const py = y + Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  return toTexture(canvas);
}

/** A comic-cartography Earth painted straight from the Natural Earth layers used for picking. */
export function paintEarth(geo: EarthGeo, width: number): { map: THREE.CanvasTexture; mask: THREE.CanvasTexture } {
  const W = width, H = width / 2;
  const [canvas, ctx] = makeCanvas(W, H);
  const [mcanvas, mctx] = makeCanvas(W / 2, H / 2);
  const projection = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]).precision(0.2);
  const path = geoPath(projection, ctx);
  const mproj = geoEquirectangular().scale(W / 2 / (2 * Math.PI)).translate([W / 4, H / 4]).precision(0.3);
  const mpath = geoPath(mproj, mctx);
  const lw = W / 2048;

  // ocean: posterized depth bands by latitude
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#163b63');
  grad.addColorStop(0.3, '#0f4f86');
  grad.addColorStop(0.5, '#0c5b95');
  grad.addColorStop(0.7, '#0f4f86');
  grad.addColorStop(1, '#163b63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const all = { type: 'FeatureCollection', features: geo.countries } as unknown as GeoPermissibleObjects;
  // shallow-water halos (layered, flat — no blur)
  for (const [col, width] of [['#1a6fa8', 14], ['#2b8fc0', 7]] as const) {
    ctx.beginPath();
    path(all);
    ctx.strokeStyle = col;
    ctx.lineWidth = width * lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // land
  ctx.beginPath();
  path(all);
  ctx.fillStyle = '#4f8a3a';
  ctx.fill();
  // high-latitude tundra tint + polar ice
  ctx.save();
  ctx.beginPath();
  path(all);
  ctx.clip();
  const lat = (d: number) => ((90 - d) / 180) * H;
  ctx.fillStyle = '#8f9f6a';
  ctx.fillRect(0, 0, W, lat(58));
  ctx.fillRect(0, lat(-48), W, H);
  ctx.fillStyle = '#c9bf7c';
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, lat(34), W, lat(16) - lat(34));
  ctx.fillRect(0, lat(-18), W, lat(-32) - lat(-18));
  ctx.globalAlpha = 1;
  ctx.restore();

  const fillKinds: Record<string, string> = {
    desert: '#e0bd70',
    plateau: '#a08c5a',
    tundra: '#b6c3a6',
    basin: '#3f7c35',
    wetland: '#3e7f5a',
    delta: '#5a9a4a',
    plain: '#6a9a45',
    valley: '#6f8f40',
  };
  for (const r of geo.regions) {
    const k = r.properties.k;
    if (k === 'mountain') continue;
    const color = k ? fillKinds[k] : undefined;
    if (!color) continue;
    ctx.beginPath();
    path(r as unknown as GeoPermissibleObjects);
    ctx.globalAlpha = k === 'plain' || k === 'basin' ? 0.55 : 0.95;
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // mountains: brown with ink hatching
  const hatch = (() => {
    const [p, pc] = makeCanvas(8, 8);
    pc.fillStyle = '#7a5636';
    pc.fillRect(0, 0, 8, 8);
    pc.strokeStyle = 'rgba(30,18,10,0.6)';
    pc.lineWidth = 1.2;
    pc.beginPath();
    pc.moveTo(0, 8);
    pc.lineTo(8, 0);
    pc.stroke();
    return ctx.createPattern(p, 'repeat')!;
  })();
  for (const r of geo.regions) {
    if (r.properties.k !== 'mountain') continue;
    ctx.beginPath();
    path(r as unknown as GeoPermissibleObjects);
    ctx.fillStyle = hatch;
    ctx.fill();
  }
  // polar ice: Antarctica + Greenland
  for (const c of geo.countries) {
    if (c.properties.n === 'Antarctica' || c.properties.n === 'Greenland') {
      ctx.beginPath();
      path(c as unknown as GeoPermissibleObjects);
      ctx.fillStyle = '#eef4f7';
      ctx.fill();
    }
  }
  // borders + coastline ink
  ctx.beginPath();
  for (const c of geo.countries) path(c as unknown as GeoPermissibleObjects);
  ctx.strokeStyle = 'rgba(25, 18, 10, 0.4)';
  ctx.lineWidth = lw * 1.4;
  ctx.stroke();
  ctx.beginPath();
  path(all);
  ctx.strokeStyle = 'rgba(6, 8, 20, 0.85)';
  ctx.lineWidth = lw * 2.2;
  ctx.stroke();
  // lakes + rivers
  ctx.beginPath();
  for (const l of geo.lakes) path(l as unknown as GeoPermissibleObjects);
  ctx.fillStyle = '#2b8fc0';
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 8, 20, 0.7)';
  ctx.lineWidth = lw * 1.2;
  ctx.stroke();
  ctx.beginPath();
  for (const r of geo.rivers) path(r as unknown as GeoPermissibleObjects);
  ctx.strokeStyle = '#2b8fc0';
  ctx.lineWidth = lw * 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();

  // specular mask: water = white
  mctx.fillStyle = '#fff';
  mctx.fillRect(0, 0, W / 2, H / 2);
  mctx.beginPath();
  mpath(all);
  mctx.fillStyle = '#000';
  mctx.fill();
  mctx.beginPath();
  for (const l of geo.lakes) mpath(l as unknown as GeoPermissibleObjects);
  mctx.fillStyle = '#fff';
  mctx.fill();

  return { map: toTexture(canvas), mask: toTexture(mcanvas, false) };
}
