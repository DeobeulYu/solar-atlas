import * as THREE from 'three';
import { CHAPTERS } from '../data/bodies';
import type { SolarSystem } from './SolarSystem';
import type { Stage } from './Stage';

interface Shot {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fx: number;
  fy: number;
}

/** Which body each chapter frames, and how far away (× body radius). */
const FOCUS: Record<string, { body: string; k: number; fixed?: number }> = {
  mercury: { body: 'mercury', k: 3.4 },
  venus: { body: 'venus', k: 3.3 },
  earth: { body: 'earth', k: 3.2 },
  moon: { body: 'moon', k: 3.8 },
  mars: { body: 'mars', k: 3.6 },
  belt: { body: 'ceres', k: 0, fixed: 2.6 },
  jupiter: { body: 'jupiter', k: 3.7 },
  saturn: { body: 'saturn', k: 5.6 },
  uranus: { body: 'uranus', k: 4.4 },
  neptune: { body: 'neptune', k: 3.5 },
  kuiper: { body: 'pluto', k: 0, fixed: 2.2 },
  comet: { body: 'halley', k: 0, fixed: 22 },
};

export const CHAPTER_FOCUS = Object.fromEntries(Object.entries(FOCUS).map(([c, f]) => [c, f.body]));

const UP = new THREE.Vector3(0, 1, 0);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // power3.inOut
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function catmull(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, t: number, out: THREE.Vector3) {
  const t2 = t * t, t3 = t2 * t;
  for (const k of ['x', 'y', 'z'] as const) {
    out[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
  }
  return out;
}

/**
 * Scroll → camera. Each chapter is a "shot" (position + look-at + screen framing) computed
 * from the live positions of the bodies; the camera dwells on a shot for the first ~60% of
 * its section (slowly orbiting) then flies to the next along a Catmull-Rom arc.
 */
export class CameraRig {
  private tops: number[] = [];
  private ids = CHAPTERS.map((c) => c.id);
  private sides: number[] = [];
  f = 0;
  private fSmooth = 0;
  private lastHandover = 0;
  zoom = 1;
  exploring = false;
  /** explore: extra pan added to camera + target (zoom-to-cursor, drag-to-pan) */
  readonly offset = new THREE.Vector3();
  /** explore: a world (moon…) the view follows while zoomed toward it */
  follow: { position: THREE.Vector3; radius: number } | null = null;
  private followLast = new THREE.Vector3();
  private followFresh = false;
  /** last look-at point (before the offset) */
  readonly lookAt = new THREE.Vector3();
  /** 0..1 dwell progress inside the current chapter */
  dwell = 0;
  /** 0..1 how far the info card of the current chapter is in (planet slides aside) */
  info = 0;
  /** 0..1 side drawer open (planet slides left / up) — set by main */
  panel = 0;
  private ends: number[] = [];
  /** chapter index that `info` belongs to */
  infoIndex = 0;
  onHandover: (from: number, to: number) => void = () => {};
  private mobile = false;
  private reduced: boolean;
  private tmp = { a: new THREE.Vector3(), b: new THREE.Vector3() };

  constructor(private stage: Stage, private sys: SolarSystem, reduced: boolean) {
    this.reduced = reduced;
    this.measure();
    window.addEventListener('resize', () => this.measure());
  }

  measure(): void {
    this.mobile = window.innerWidth < 900;
    this.tops = this.ids.map((id) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + window.scrollY : 0;
    });
    this.sides = this.ids.map((id) => (document.getElementById(id)?.classList.contains('chapter--right') ? -1 : 1));
    const footer = document.querySelector('.site-footer');
    const endAll = footer ? footer.getBoundingClientRect().top + window.scrollY : document.body.scrollHeight;
    this.ends = this.tops.map((_, i) => (i < this.tops.length - 1 ? this.tops[i + 1] : endAll - window.innerHeight * 0.4));
  }

  /** Warp: put the camera straight onto chapter `i` (the page has already jumped there). */
  jumpTo(i: number): void {
    this.fSmooth = i;
    this.f = i;
    this.dwell = 0;
  }

  indexOf(id: string): number {
    return this.ids.indexOf(id);
  }

  get activeId(): string {
    return this.ids[Math.round(this.f)] ?? this.ids[0];
  }

  /** Weight (0..1) of a chapter — e.g. how much the overview is on screen. */
  weight(id: string): number {
    const i = this.indexOf(id);
    return 1 - Math.min(1, Math.abs(this.f - i) * 1.6);
  }

  private shot(i: number, dwell: number, info: number, out: Shot): Shot {
    const id = this.ids[Math.max(0, Math.min(this.ids.length - 1, i))];
    const m = this.mobile;
    const side = this.sides[i] ?? 1;
    // planet first (centred, big); the info card pushes it aside; the drawer pushes it left/up
    const p = this.panel;
    out.fx = m ? 0 : 0.25 * side * info;
    out.fx += (-0.24 - out.fx) * (m ? 0 : p);
    out.fy = m ? -0.06 - 0.22 * Math.max(info, p) : -0.03;
    const back = 1 + (m ? 0.35 : 0.25) * Math.max(info, p);
    const orbitAng = this.reduced || this.exploring ? 0 : (dwell - 0.5) * 0.55;

    if (id === 'sun') {
      // a planet-first chapter like the others: centred, then pushed aside by the card / drawer
      out.target.set(0, 0, 0);
      out.pos.set(0.35, 0.16, 1).normalize().multiplyScalar((m ? 44 : 31) * this.zoom * back).applyAxisAngle(UP, orbitAng);
      return out;
    }
    if (id === 'overview') {
      // the opening shot: the whole orbit map, nudged clear of the title block
      out.target.set(0, 0, 8);
      out.pos.set(0, m ? 330 : 235, m ? 300 : 245).multiplyScalar(this.zoom).applyAxisAngle(UP, orbitAng * 0.6);
      out.fx = m ? 0 : 0.12;
      out.fy = m ? -0.12 : 0;
      return out;
    }
    if (id === 'sizes') {
      out.target.set(0, 0, 0);
      out.pos.set(-40, 60, m ? 560 : 420);
      out.fx = 0;
      out.fy = -0.22 * info;
      return out;
    }
    const f = FOCUS[id];
    const body = f.body === 'halley' ? this.sys.comet.nucleus : this.sys.byId.get(f.body)!;
    const P = body.root.position;
    out.target.copy(P);
    const toSun = this.tmp.a.copy(P).negate().normalize();
    const sideV = this.tmp.b.crossVectors(UP, toSun).normalize();
    const dir = new THREE.Vector3().addScaledVector(toSun, 0.55).addScaledVector(sideV, 0.82).addScaledVector(UP, 0.3).normalize();
    dir.applyAxisAngle(UP, orbitAng);
    let dist = f.fixed ?? body.radius * f.k * 1.3;
    // portrait screens: back off until the planet fits the narrow width
    if (m) dist *= Math.max(1.3, 1.05 / this.stage.camera.aspect);
    dist *= this.zoom * back;
    out.pos.copy(P).addScaledVector(dir, dist);
    if (id === 'comet') {
      // frame the tail, not just the nucleus
      out.target.addScaledVector(P.clone().normalize(), 6);
    }
    return out;
  }

  private shots = [0, 1, 2, 3].map(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), fx: 0, fy: 0 }));

  setFollow(f: { position: THREE.Vector3; radius: number } | null): void {
    if (f && this.follow?.position === f.position) return;
    this.follow = f;
    this.followFresh = true;
  }

  update(dt: number): void {
    const s = window.scrollY;
    const n = this.ids.length;
    let i = 0;
    while (i < n - 1 && s >= this.tops[i + 1]) i++;
    const start = this.tops[i];
    const end = this.ends[i] ?? start + window.innerHeight;
    const u = Math.min(1, Math.max(0, (s - start) / Math.max(1, end - start)));
    const last = i === n - 1;
    let tr = 0;
    let info = 0;
    if (i === 0) {
      tr = smooth(0.6, 1, u);
      this.dwell = Math.min(1, u / 0.6);
    } else {
      tr = last ? 0 : smooth(0.8, 1, u);
      info = last ? smooth(0.1, 0.25, u) * (1 - smooth(0.92, 1, u)) : smooth(0.16, 0.32, u) * (1 - smooth(0.7, 0.8, u));
      this.dwell = Math.min(1, u / 0.8);
    }
    this.info = this.exploring ? 0 : info;
    this.infoIndex = i;
    const raw = i + tr;
    // light damping on top of Lenis so fast flicks never snap
    this.fSmooth += (raw - this.fSmooth) * Math.min(1, dt * 7);
    this.f = this.exploring ? Math.round(this.fSmooth) : this.fSmooth;

    const fi = Math.floor(this.f);
    const t = ease(this.f - fi);
    const [s0, s1, s2, s3] = this.shots;
    const infoAt = (k: number) => (k === this.infoIndex ? this.info : 0);
    this.shot(fi - 1, 1, infoAt(fi - 1), s0);
    this.shot(fi, this.dwell, infoAt(fi), s1);
    this.shot(fi + 1, 0, infoAt(fi + 1), s2);
    this.shot(fi + 2, 0, 0, s3);

    const cam = this.stage.camera;
    catmull(s0.pos, s1.pos, s2.pos, s3.pos, t, cam.position);
    // arc over the system between distant shots
    const hop = s1.pos.distanceTo(s2.pos);
    cam.position.y += Math.sin(Math.PI * t) * Math.min(hop * 0.22, 60);
    const target = this.tmp.a.copy(s1.target).lerp(s2.target, t);
    this.lookAt.copy(target);
    if (this.follow) {
      // keep the followed moon still on screen while it orbits (motion relative to the framed planet)
      const rel = this.tmp.b.copy(this.follow.position).sub(target);
      if (this.followFresh) this.followFresh = false;
      else this.offset.add(rel).sub(this.followLast);
      this.followLast.copy(rel);
    }
    cam.position.add(this.offset);
    target.add(this.offset);
    // never fly inside a world
    for (const b of [...this.sys.bodies, { root: this.sys.sun.group, radius: this.sys.sun.radius * 1.1 }]) {
      const P = b.root.position;
      const min = b.radius * 1.25 + 0.06;
      const d = cam.position.distanceTo(P);
      if (d < min) cam.position.sub(P).multiplyScalar(min / Math.max(1e-4, d)).add(P);
    }
    cam.lookAt(target);
    this.stage.setFraming(s1.fx + (s2.fx - s1.fx) * t, s1.fy + (s2.fy - s1.fy) * t);

    // the hand-over moment between chapters (for the glitch burst)
    const nearest = Math.round(this.f);
    if (nearest !== this.lastHandover) {
      this.onHandover(this.lastHandover, nearest);
      this.lastHandover = nearest;
    }
  }
}
