import * as THREE from 'three';
import type { SolarSystem } from './SolarSystem';

/**
 * Punk orbits: the planets' paths redrawn every frame as bold poster graphics — neon strokes
 * with a black keyline, dashes, double lines, hand-drawn wobble, dot markers, direction
 * chevrons and little glyphs — on a 2-D canvas in screen space, composited by the comic
 * shader on top of the background collage and BEHIND the framed planet.
 *
 * The 3-D orbit geometry (SolarSystem.orbits) is projected through the real camera, so the
 * ellipses stay exactly where the orbits are. A point is dropped where a body sits in front
 * of it (projected disc + depth test), so a path visibly passes behind planets and the Sun.
 */

type Glyph = 'x' | 'star' | 'ring';
interface OrbitStyle {
  color: string;
  /** stroke width in CSS px */
  width: number;
  dash?: number[];
  /** a second, thinner parallel line */
  double?: string;
  /** hand-drawn wobble amplitude in CSS px */
  wobble?: number;
  /** draw the stroke twice with different wobble (a sketched line) */
  sketch?: boolean;
  /** evenly spaced dot markers riding the orbit */
  markers?: number;
  /** chevrons just ahead of the planet, pointing the way it moves */
  arrows?: number;
  /** small tick marks across the path */
  ticks?: number;
  glyph?: Glyph;
}

const PINK = '#ff2fa8', YELLOW = '#ffe21a', CYAN = '#2ee6ff', BLUE = '#3a6bff', WHITE = '#f4f1e8', INK = '#0b0a0c';

/** One style per orbit — tweak freely; anything not listed falls back to `moon` or `minor`. */
export const ORBIT_STYLES: Record<string, OrbitStyle> = {
  mercury: { color: CYAN, width: 2.4, markers: 6, glyph: 'x' },
  venus: { color: YELLOW, width: 2.6, dash: [16, 9], double: WHITE },
  earth: { color: CYAN, width: 3, double: WHITE, arrows: 3 },
  mars: { color: PINK, width: 2.8, wobble: 2.6, sketch: true, arrows: 2 },
  ceres: { color: WHITE, width: 2.2, dash: [2, 8], glyph: 'star' },
  jupiter: { color: YELLOW, width: 3.6, ticks: 36, arrows: 3 },
  saturn: { color: PINK, width: 3, dash: [24, 10], double: YELLOW, glyph: 'ring' },
  uranus: { color: CYAN, width: 2.8, dash: [20, 6, 3, 6], markers: 4 },
  neptune: { color: BLUE, width: 3.4, markers: 8, double: WHITE, arrows: 2 },
  pluto: { color: WHITE, width: 2, dash: [10, 8], glyph: 'x', wobble: 1.5 },
  haumea: { color: PINK, width: 1.8, dash: [3, 7] },
  makemake: { color: YELLOW, width: 1.8, dash: [3, 7] },
  eris: { color: CYAN, width: 1.8, dash: [3, 7], glyph: 'star' },
  moon: { color: WHITE, width: 1.5, dash: [6, 6] },
  minor: { color: WHITE, width: 1.8, dash: [4, 7] },
};

/** Knobs: canvas size cap, overall opacity floor, and the black keyline. */
export const ORBIT_INK = { maxSide: 1400, keyline: 3, keylineAlpha: 0.9, moonMinParentPx: 26 };

interface Occluder {
  x: number;
  y: number;
  r2: number;
  depth: number;
  rad: number;
}

const _v = new THREE.Vector3();
const _w = new THREE.Vector3();

export class PunkOrbits {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private sig = '';
  private scale = 1; // canvas px per CSS px

  constructor(private sys: SolarSystem) {
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
    this.resize();
  }

  private resize(): boolean {
    const w = window.innerWidth, h = window.innerHeight;
    const s = Math.min(Math.min(window.devicePixelRatio || 1, 1.5), ORBIT_INK.maxSide / Math.max(w, h));
    const cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
    if (cw === this.canvas.width && ch === this.canvas.height) return false;
    this.canvas.width = cw;
    this.canvas.height = ch;
    this.scale = s;
    this.texture.dispose(); // the GPU texture must be re-allocated at the new size
    return true;
  }

  /**
   * Redraw for this frame. `alpha` 0..1 is the overall strength, `boil` changes the hand-drawn
   * wobble a few times a second (the punk stutter). Skips the work when nothing moved.
   */
  draw(camera: THREE.PerspectiveCamera, alpha: number, boil: number): void {
    const resized = this.resize();
    camera.updateMatrixWorld();
    const me = camera.matrixWorld.elements;
    let sig = `${alpha.toFixed(3)}|${boil}|${this.canvas.width}`;
    for (let i = 0; i < 16; i += 1) sig += '|' + me[i].toFixed(4);
    for (const o of this.sys.orbits) sig += '|' + o.body.angle.toFixed(4);
    if (!resized && sig === this.sig) return;
    this.sig = sig;

    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height, s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (alpha <= 0.01) {
      this.texture.needsUpdate = true;
      return;
    }
    const cssH = H / s;
    const k = s * THREE.MathUtils.clamp(cssH / 850, 0.85, 1.35); // stroke scale: never hairline on phones
    const view = camera.matrixWorldInverse;
    const toScreen = (world: THREE.Vector3, out: { x: number; y: number; z: number }) => {
      _w.copy(world).applyMatrix4(view);
      out.z = -_w.z; // distance in front of the camera
      _w.applyMatrix4(camera.projectionMatrix);
      out.x = (_w.x * 0.5 + 0.5) * W;
      out.y = (0.5 - _w.y * 0.5) * H;
    };

    // occluders: every body + the Sun, as projected discs with a depth
    const occ: Occluder[] = [];
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const p = { x: 0, y: 0, z: 0 };
    const addOcc = (pos: THREE.Vector3, rad: number) => {
      toScreen(pos, p);
      if (p.z <= rad) return;
      const rpx = (rad / Math.sqrt(Math.max(1e-6, p.z * p.z - rad * rad)) / tanH) * 0.5 * H;
      if (rpx < 1.5) return;
      occ.push({ x: p.x, y: p.y, r2: (rpx * 1.1 + 2 * k) ** 2, depth: p.z, rad });
    };
    for (const b of this.sys.bodies) addOcc(b.root.getWorldPosition(_v), b.radius * (b.cfg.rings ? 1.05 : 1));
    addOcc(this.sys.sun.group.getWorldPosition(_v), this.sys.sun.radius * 1.05);

    const near = camera.near * 1.5;
    const lim = 8 * Math.max(W, H);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    for (const o of this.sys.orbits) {
      const cfg = o.body.cfg;
      const isMoon = !!cfg.parent;
      if (isMoon) {
        // moon paths only once their planet is big on screen
        const parent = this.sys.byId.get(cfg.parent!)!;
        toScreen(parent.root.getWorldPosition(_v), p);
        if (p.z <= 0) continue;
        const rpx = (parent.radius / p.z / tanH) * 0.5 * H;
        if (rpx < ORBIT_INK.moonMinParentPx * s) continue;
      }
      const st = ORBIT_STYLES[cfg.id] ?? (isMoon ? ORBIT_STYLES.moon : ORBIT_STYLES.minor);
      const line = o.line;
      line.updateWorldMatrix(true, false);
      const pos = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      const n = pos.count - 1; // last point repeats the first
      const step = n > 200 ? 2 : 1;
      const xs: number[] = [], ys: number[] = [], vis: boolean[] = [];
      for (let i = 0; i <= n; i += step) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(line.matrixWorld);
        toScreen(_v, p);
        let ok = p.z > near && Math.abs(p.x) < lim && Math.abs(p.y) < lim;
        if (ok) {
          for (const c of occ) {
            const dx = p.x - c.x, dy = p.y - c.y;
            if (dx * dx + dy * dy < c.r2 && p.z > c.depth - c.rad) {
              ok = false;
              break;
            }
          }
        }
        xs.push(p.x);
        ys.push(p.y);
        vis.push(ok);
      }
      const m = xs.length;
      if (!vis.some(Boolean)) continue;
      const a = alpha * (isMoon ? 0.85 : 1);
      const seed = cfg.orbit * 1.37;

      // a polyline offset sideways by a hand-drawn wobble (and optionally a parallel offset)
      const trace = (wob: number, phase: number, side: number) => {
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i < m; i++) {
          if (!vis[i]) {
            pen = false;
            continue;
          }
          const j = Math.min(m - 1, i + 1), h = Math.max(0, i - 1);
          let tx = xs[j] - xs[h], ty = ys[j] - ys[h];
          const tl = Math.hypot(tx, ty) || 1;
          tx /= tl;
          ty /= tl;
          const w = wob ? wob * (Math.sin(i * 0.23 + seed + phase) * 0.6 + Math.sin(i * 0.061 + seed * 2.1 + phase * 1.7) * 0.4) : 0;
          const off = (w + side) * k;
          const x = xs[i] - ty * off, y = ys[i] + tx * off;
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        }
      };
      const stroke = (color: string, width: number, dash: number[] | undefined, wob: number, phase: number, side: number) => {
        ctx.setLineDash(dash ? dash.map((d) => d * k) : []);
        trace(wob, phase, side);
        ctx.globalAlpha = a * ORBIT_INK.keylineAlpha;
        ctx.strokeStyle = INK;
        ctx.lineWidth = (width + ORBIT_INK.keyline) * k;
        ctx.stroke();
        ctx.globalAlpha = a;
        ctx.strokeStyle = color;
        ctx.lineWidth = width * k;
        ctx.stroke();
      };

      const wob = st.wobble ?? 0;
      stroke(st.color, st.width, st.dash, wob, boil * 0.9, 0);
      if (st.sketch) stroke(st.color, st.width * 0.55, undefined, wob * 1.4, boil * 0.9 + 2.3, 1.2);
      if (st.double) stroke(st.double, Math.max(1.2, st.width * 0.45), st.dash, wob, boil * 0.9, st.width + 3.2);
      ctx.setLineDash([]);

      // decorations ride the orbit
      const at = (f: number) => {
        const i = ((Math.round(f * (m - 1)) % (m - 1)) + (m - 1)) % (m - 1);
        return vis[i] ? i : -1;
      };
      const dot = (x: number, y: number, r: number, fill: string) => {
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(x, y, r * k, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2 * k;
        ctx.strokeStyle = INK;
        ctx.stroke();
      };
      if (st.markers) {
        for (let q = 0; q < st.markers; q++) {
          const i = at((q + 0.5) / st.markers + seed * 0.01);
          if (i >= 0) dot(xs[i], ys[i], q % 2 ? 3.2 : 4.6, q % 2 ? WHITE : st.color);
        }
      }
      if (st.ticks) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = 1.6 * k;
        for (let q = 0; q < st.ticks; q++) {
          const i = at(q / st.ticks);
          if (i < 0) continue;
          const j = Math.min(m - 1, i + 1);
          const tx = xs[j] - xs[i], ty = ys[j] - ys[i], tl = Math.hypot(tx, ty) || 1;
          const nx = (-ty / tl) * 6 * k, ny = (tx / tl) * 6 * k;
          ctx.beginPath();
          ctx.moveTo(xs[i] - nx, ys[i] - ny);
          ctx.lineTo(xs[i] + nx, ys[i] + ny);
          ctx.stroke();
        }
      }
      if (st.arrows) {
        // the head of the orbit = where the body is now; chevrons sit just ahead of it
        const head = ((o.body.angle / (Math.PI * 2)) % 1 + 1) % 1;
        for (let q = 0; q < st.arrows; q++) {
          const i = at(head + 0.012 + q * 0.01);
          if (i < 0) continue;
          const j = Math.min(m - 1, i + 1), h = Math.max(0, i - 1);
          const ang = Math.atan2(ys[j] - ys[h], xs[j] - xs[h]);
          const L = 9 * k;
          ctx.save();
          ctx.translate(xs[i], ys[i]);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-L * 0.6, -L * 0.7);
          ctx.lineTo(L * 0.4, 0);
          ctx.lineTo(-L * 0.6, L * 0.7);
          ctx.globalAlpha = a;
          ctx.lineWidth = 5.5 * k;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.lineWidth = 2.6 * k;
          ctx.strokeStyle = q === 0 ? WHITE : st.color;
          ctx.stroke();
          ctx.restore();
        }
      }
      if (st.glyph) {
        const i = at(0.37 + seed * 0.003);
        if (i >= 0) {
          const x = xs[i], y = ys[i], R = 8 * k;
          ctx.save();
          ctx.translate(x, y);
          ctx.globalAlpha = a;
          ctx.beginPath();
          if (st.glyph === 'x') {
            ctx.moveTo(-R, -R);
            ctx.lineTo(R, R);
            ctx.moveTo(R, -R);
            ctx.lineTo(-R, R);
          } else if (st.glyph === 'star') {
            for (let q = 0; q < 10; q++) {
              const rr = q % 2 ? R * 0.45 : R * 1.2, an = (q / 10) * Math.PI * 2 - Math.PI / 2;
              ctx[q ? 'lineTo' : 'moveTo'](Math.cos(an) * rr, Math.sin(an) * rr);
            }
            ctx.closePath();
          } else {
            ctx.ellipse(0, 0, R * 1.3, R * 0.55, -0.4, 0, Math.PI * 2);
          }
          ctx.lineWidth = 5.5 * k;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.lineWidth = 2.6 * k;
          ctx.strokeStyle = st.glyph === 'x' ? PINK : YELLOW;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.globalAlpha = 1;
    this.texture.needsUpdate = true;
  }

  /** Empty the canvas once when punk is switched off. */
  clear(): void {
    if (!this.sig) return;
    this.sig = '';
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.texture.needsUpdate = true;
  }
}
