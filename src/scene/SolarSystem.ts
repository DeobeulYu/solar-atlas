import * as THREE from 'three';
import { Body, type BodyConfig } from '../bodies/Body';
import { Sun } from '../bodies/Sun';
import { mulberry32 } from './Starfield';

/** Distances are dramatic, not to scale. 1 unit ≈ Earth radius on screen. */
export const SUN_RADIUS = 5;

export const LAYOUT: BodyConfig[] = [
  { id: 'mercury', radius: 0.5, orbit: 16, period: 70, phase: 2.2, incl: 7, tilt: 0.03, spin: 0.05 },
  { id: 'venus', radius: 0.95, orbit: 23, period: 110, phase: 4.1, incl: 3.4, tilt: 177.4, spin: -0.03, clouds: 'venusClouds', atmo: { color: '#ffd38a', strength: 0.9, size: 1.06 } },
  { id: 'earth', radius: 1, orbit: 31, period: 170, phase: 0.6, tilt: 23.4, spin: 0.09, clouds: 'earthClouds', atmo: { color: '#62b6ff', strength: 1.1, size: 1.045 }, texSize: 4096 },
  { id: 'moon', parent: 'earth', radius: 0.27, orbit: 2.7, period: 26, phase: 1.2, incl: 5.1, spin: 0, tidal: true },
  { id: 'mars', radius: 0.62, orbit: 40, period: 250, phase: 3.3, incl: 1.9, tilt: 25.2, spin: 0.088, atmo: { color: '#ff9a6a', strength: 0.45, size: 1.03 } },
  { id: 'phobos', parent: 'mars', radius: 0.07, orbit: 1.15, period: 7, phase: 0.4, spin: 0, tidal: true, shape: [1, 0.8, 0.72] },
  { id: 'deimos', parent: 'mars', radius: 0.05, orbit: 1.7, period: 16, phase: 2.6, spin: 0, tidal: true, shape: [1, 0.85, 0.75] },
  { id: 'ceres', radius: 0.22, orbit: 51, period: 420, phase: 5.2, incl: 10.6, tilt: 4, spin: 0.2 },
  { id: 'jupiter', radius: 3.2, orbit: 70, period: 620, phase: 1.7, incl: 1.3, tilt: 3.1, spin: 0.14, shape: [1, 0.935, 1], atmo: { color: '#ffd9a8', strength: 0.5, size: 1.02 } },
  { id: 'io', parent: 'jupiter', radius: 0.2, orbit: 4.9, period: 9, phase: 0.2, spin: 0, tidal: true },
  { id: 'europa', parent: 'jupiter', radius: 0.17, orbit: 6, period: 14, phase: 2.1, spin: 0, tidal: true },
  { id: 'ganymede', parent: 'jupiter', radius: 0.27, orbit: 7.4, period: 22, phase: 4.0, spin: 0, tidal: true },
  { id: 'callisto', parent: 'jupiter', radius: 0.25, orbit: 9.2, period: 38, phase: 5.4, spin: 0, tidal: true },
  { id: 'saturn', radius: 2.7, orbit: 94, period: 900, phase: 3.9, incl: 2.5, tilt: 26.7, spin: 0.13, shape: [1, 0.9, 1], rings: { inner: 1.24, outer: 2.27, a: '#a8916a', b: '#f0e1bb', style: 0 }, atmo: { color: '#ffe8b8', strength: 0.4, size: 1.02 } },
  { id: 'enceladus', parent: 'saturn', radius: 0.08, orbit: 7.0, period: 12, phase: 1.0, spin: 0, tidal: true, equatorial: true },
  { id: 'titan', parent: 'saturn', radius: 0.27, orbit: 9.4, period: 30, phase: 3.6, spin: 0, tidal: true, equatorial: true, atmo: { color: '#ffb35c', strength: 0.9, size: 1.08 } },
  { id: 'uranus', radius: 1.6, orbit: 115, period: 1300, phase: 0.9, incl: 0.8, tilt: 97.8, spin: -0.1, rings: { inner: 1.6, outer: 2.05, a: '#9ab6bc', b: '#c9e0e3', style: 1 }, atmo: { color: '#bff6ff', strength: 0.7, size: 1.035 } },
  { id: 'miranda', parent: 'uranus', radius: 0.08, orbit: 3.0, period: 10, phase: 0.6, spin: 0, tidal: true, equatorial: true },
  { id: 'titania', parent: 'uranus', radius: 0.14, orbit: 4.2, period: 21, phase: 3.0, spin: 0, tidal: true, equatorial: true },
  { id: 'neptune', radius: 1.55, orbit: 134, period: 1700, phase: 5.0, incl: 1.8, tilt: 28.3, spin: 0.11, atmo: { color: '#6f8dff', strength: 0.8, size: 1.035 } },
  { id: 'triton', parent: 'neptune', radius: 0.14, orbit: 3.6, period: 16, phase: 1.4, incl: 157, spin: 0, tidal: true },
  { id: 'pluto', radius: 0.21, orbit: 160, period: 2400, phase: 2.5, incl: 17.2, tilt: 119.6, spin: -0.04 },
  { id: 'charon', parent: 'pluto', radius: 0.11, orbit: 0.95, period: 16, phase: 0, spin: 0, tidal: true, equatorial: true },
  { id: 'haumea', radius: 0.18, orbit: 168, period: 2700, phase: 3.4, incl: 28, spin: 0.8, shape: [1, 0.51, 0.8] },
  { id: 'makemake', radius: 0.15, orbit: 174, period: 2900, phase: 4.1, incl: 29, spin: 0.1 },
  { id: 'eris', radius: 0.2, orbit: 186, period: 3400, phase: 2.0, incl: 44, spin: 0.1 },
];

const TAU = Math.PI * 2;

/** Orbit path that fades from the planet backwards: a comic "motion trail". */
const orbitVertex = /* glsl */ `
attribute float aT;
varying float vT;
void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const orbitFragment = /* glsl */ `
uniform float uHead;
uniform vec3 uColor;
uniform float uOpacity;
varying float vT;
void main(){
  float d = fract(uHead - vT);
  float trail = pow(1.0 - d, 6.0);
  float dash = step(0.45, fract(vT * 160.0));
  float a = (0.12 + 0.88 * trail) * mix(1.0, dash, 0.55 * (1.0 - trail)) * uOpacity;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`;

export interface OrbitLine {
  body: Body;
  line: THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial>;
}

export class SolarSystem {
  readonly group = new THREE.Group();
  readonly sun: Sun;
  readonly bodies: Body[] = [];
  readonly byId = new Map<string, Body>();
  readonly orbits: OrbitLine[] = [];
  private orbitGroup = new THREE.Group();
  readonly asteroids: THREE.InstancedMesh;
  readonly kuiper: THREE.InstancedMesh;
  /** close-up swarms around Ceres / Pluto so belt rocks are big enough to tap and zoom into */
  readonly asteroidsNear: THREE.InstancedMesh;
  readonly kuiperNear: THREE.InstancedMesh;
  readonly comet: Comet;

  constructor(pixelRatio: number, quality: number, reduced: boolean) {
    this.sun = new Sun(SUN_RADIUS, reduced);
    this.group.add(this.sun.group);

    for (const cfg of LAYOUT) {
      const b = new Body(cfg, pixelRatio);
      this.bodies.push(b);
      this.byId.set(cfg.id, b);
      this.group.add(b.root);
    }

    // orbit trails for planets and dwarf planets
    for (const b of this.bodies) {
      const cfg = b.cfg;
      const isMoon = !!cfg.parent;
      const n = isMoon ? 128 : 512;
      const pos = new Float32Array((n + 1) * 3);
      const tt = new Float32Array(n + 1);
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        pos.set([Math.cos(a) * cfg.orbit, 0, -Math.sin(a) * cfg.orbit], i * 3);
        tt[i] = i / n;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
      const m = new THREE.ShaderMaterial({
        vertexShader: orbitVertex,
        fragmentShader: orbitFragment,
        uniforms: { uHead: { value: 0 }, uColor: { value: b.accent.clone() }, uOpacity: { value: isMoon ? 0.5 : 0.85 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(g, m);
      line.rotation.x = THREE.MathUtils.degToRad(cfg.incl ?? 0);
      line.frustumCulled = false;
      if (isMoon) {
        const parent = this.byId.get(cfg.parent!)!;
        const holder = new THREE.Group();
        holder.add(line);
        if (cfg.equatorial) holder.rotation.z = THREE.MathUtils.degToRad(parent.cfg.tilt ?? 0);
        line.userData.follow = parent;
        holder.userData.follow = parent;
        this.orbitGroup.add(holder);
      } else {
        this.orbitGroup.add(line);
      }
      this.orbits.push({ body: b, line });
    }
    this.group.add(this.orbitGroup);

    // instanced belts
    const k = quality === 0 ? 1 : quality === 1 ? 0.55 : 0.3;
    this.asteroids = makeBelt(Math.round(3200 * k), 46, 56, 1.6, 0.05, 0.16, ['#6b625a', '#857a70', '#4f4943', '#9a8d7f'], 7);
    this.kuiper = makeBelt(Math.round(3600 * k), 150, 196, 7, 0.08, 0.26, ['#9fb4c4', '#c4d3dc', '#7f8fa0', '#d9c7b8'], 9);
    this.asteroidsNear = makeBelt(70, 0.75, 2.1, 0.7, 0.018, 0.075, ['#6b625a', '#857a70', '#4f4943', '#9a8d7f'], 17);
    this.kuiperNear = makeBelt(60, 0.7, 1.9, 0.8, 0.02, 0.08, ['#9fb4c4', '#c4d3dc', '#7f8fa0', '#d9c7b8'], 19);
    this.group.add(this.asteroids, this.kuiper, this.asteroidsNear, this.kuiperNear);

    this.comet = new Comet(quality);
    this.group.add(this.comet.group);
  }

  /** Position every body for animation time t. */
  update(t: number): void {
    for (const b of this.bodies) {
      const cfg = b.cfg;
      b.angle = cfg.phase + (t / cfg.period) * TAU;
      const p = b.root.position;
      p.set(Math.cos(b.angle) * cfg.orbit, 0, -Math.sin(b.angle) * cfg.orbit);
      p.applyAxisAngle(AX, THREE.MathUtils.degToRad(cfg.incl ?? 0));
      if (cfg.parent) {
        const parent = this.byId.get(cfg.parent)!;
        if (cfg.equatorial) p.applyAxisAngle(AZ, THREE.MathUtils.degToRad(parent.cfg.tilt ?? 0));
        p.add(parent.root.position);
      }
      if (cfg.tidal) {
        const parent = cfg.parent ? this.byId.get(cfg.parent)! : null;
        const dir = parent ? _d.copy(parent.root.position).sub(p) : _d.copy(p).negate();
        b.tiltGroup.rotation.y = Math.atan2(-dir.z, dir.x);
      }
    }
    for (const o of this.orbits) {
      o.line.material.uniforms.uHead.value = ((o.body.angle / TAU) % 1 + 1) % 1;
      const follow = o.line.userData.follow as Body | undefined;
      if (follow) o.line.parent!.position.copy(follow.root.position);
    }
    this.asteroids.rotation.y = t * 0.004;
    this.kuiper.rotation.y = t * 0.0012;
    this.asteroidsNear.position.copy(this.byId.get('ceres')!.root.position);
    this.asteroidsNear.rotation.y = t * 0.02;
    this.kuiperNear.position.copy(this.byId.get('pluto')!.root.position);
    this.kuiperNear.rotation.y = t * 0.012;
    this.comet.update(t);
  }

  setOrbitOpacity(v: number): void {
    this.orbitGroup.visible = v > 0.01;
    for (const o of this.orbits) {
      o.line.material.uniforms.uOpacity.value = v * (o.body.cfg.parent ? 0.5 : 0.85);
    }
  }
}

const AX = new THREE.Vector3(1, 0, 0);
const AZ = new THREE.Vector3(0, 0, 1);
const _d = new THREE.Vector3();

function makeBelt(count: number, rMin: number, rMax: number, thickness: number, sMin: number, sMax: number, palette: string[], seed: number): THREE.InstancedMesh {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const mat = new THREE.MeshLambertMaterial({ flatShading: true, color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const rand = mulberry32(seed);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = rand() * TAU;
    // denser toward the middle of the belt
    const u = (rand() + rand() + rand()) / 3;
    const r = rMin + u * (rMax - rMin);
    p.set(Math.cos(a) * r, (rand() - 0.5) * thickness * (1 - Math.abs(u - 0.5)), -Math.sin(a) * r);
    e.set(rand() * TAU, rand() * TAU, rand() * TAU);
    q.setFromEuler(e);
    const sc = sMin + Math.pow(rand(), 3) * (sMax - sMin);
    s.set(sc * (0.7 + rand() * 0.6), sc * (0.6 + rand() * 0.5), sc);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    c.set(palette[Math.floor(rand() * palette.length)]);
    mesh.setColorAt(i, c);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  return mesh;
}

/* ------------------------------------------------------------------ comet */
const tailVertex = /* glsl */ `
attribute float aT;
attribute vec3 aJitter;
uniform vec3 uHead;
uniform vec3 uAway;   // unit vector away from the Sun (ion tail)
uniform vec3 uBack;   // opposite to velocity (dust tail curvature)
uniform float uLen;
uniform float uCurve;
uniform float uTime;
uniform float uPx;
uniform float uSize;
varying float vA;
void main(){
  float t = fract(aT + uTime * 0.06);
  vec3 dir = normalize(uAway + uBack * uCurve * t);
  vec3 p = uHead + dir * t * uLen + aJitter * (0.05 + t * uLen * 0.07);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPx * (1.0 - t * 0.6) * (40.0 / -mv.z);
  vA = (1.0 - t) * (1.0 - t);
}
`;
const tailFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.15, d) * vA * uIntensity;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`;

export class Comet {
  readonly group = new THREE.Group();
  readonly nucleus: Body;
  readonly ion: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly dust: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly coma: THREE.Sprite;
  /** semi-major axis, eccentricity (Halley: e = 0.967) */
  readonly a = 92;
  readonly e = 0.967;
  readonly period = 520;
  readonly pos = new THREE.Vector3();
  private orbitFrame = new THREE.Group();

  constructor(quality: number) {
    this.nucleus = new Body({ id: 'halley', radius: 0.12, orbit: 0, period: 1, phase: 0, spin: 0.3, shape: [1, 0.6, 0.55] }, 1);
    this.orbitFrame.rotation.set(THREE.MathUtils.degToRad(162), 0, THREE.MathUtils.degToRad(20));
    this.group.add(this.orbitFrame);

    // elliptical orbit line
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 512; i++) pts.push(this.posAtEccentric((i / 512) * TAU, new THREE.Vector3()));
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color: 0x9fe7ff, dashSize: 1.2, gapSize: 1.6, transparent: true, opacity: 0.35 }),
    );
    line.computeLineDistances();
    this.orbitFrame.add(line);

    const n = quality === 0 ? 2600 : 1200;
    const mk = (color: string, size: number) => {
      const g = new THREE.BufferGeometry();
      const t = new Float32Array(n);
      const j = new Float32Array(n * 3);
      const rand = mulberry32(size * 100);
      for (let i = 0; i < n; i++) {
        t[i] = rand();
        j.set([rand() - 0.5, rand() - 0.5, rand() - 0.5], i * 3);
      }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aT', new THREE.BufferAttribute(t, 1));
      g.setAttribute('aJitter', new THREE.BufferAttribute(j, 3));
      const p = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          vertexShader: tailVertex,
          fragmentShader: tailFragment,
          uniforms: {
            uHead: { value: this.pos },
            uAway: { value: new THREE.Vector3(1, 0, 0) },
            uBack: { value: new THREE.Vector3(0, 0, 1) },
            uLen: { value: 10 },
            uCurve: { value: 0 },
            uTime: { value: 0 },
            uPx: { value: 1 },
            uSize: { value: size },
            uColor: { value: new THREE.Color(color) },
            uIntensity: { value: 1 },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      p.frustumCulled = false;
      return p;
    };
    this.ion = mk('#7fd8ff', 3.2);
    this.dust = mk('#ffe2a8', 4.2);
    this.dust.material.uniforms.uCurve.value = 1.4;
    this.coma = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: comaTexture(), color: 0xcff6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.group.add(this.ion, this.dust, this.coma, this.nucleus.root);
  }

  private posAtEccentric(E: number, out: THREE.Vector3): THREE.Vector3 {
    const b = this.a * Math.sqrt(1 - this.e * this.e);
    // focus (the Sun) at origin
    return out.set(this.a * (Math.cos(E) - this.e), 0, -b * Math.sin(E));
  }

  update(t: number): void {
    // Kepler's equation: M = E − e sin E
    const M = ((t / this.period) * TAU + 2.7) % TAU;
    let E = M;
    for (let i = 0; i < 8; i++) E = E - (E - this.e * Math.sin(E) - M) / (1 - this.e * Math.cos(E));
    const local = this.posAtEccentric(E, new THREE.Vector3());
    const next = this.posAtEccentric(E + 0.002, new THREE.Vector3());
    this.orbitFrame.updateMatrixWorld();
    this.pos.copy(local).applyMatrix4(this.orbitFrame.matrixWorld);
    next.applyMatrix4(this.orbitFrame.matrixWorld);
    this.nucleus.root.position.copy(this.pos);
    this.coma.position.copy(this.pos);

    const r = this.pos.length();
    const activity = THREE.MathUtils.clamp(28 / r, 0, 1); // tails grow near the Sun
    const away = this.pos.clone().normalize();
    const back = this.pos.clone().sub(next).normalize();
    const len = 3 + activity * 26;
    for (const p of [this.ion, this.dust]) {
      const u = p.material.uniforms;
      u.uAway.value.copy(away);
      u.uBack.value.copy(back);
      u.uLen.value = p === this.ion ? len : len * 0.7;
      u.uTime.value = t;
      u.uIntensity.value = 0.15 + activity * 0.85;
    }
    this.coma.scale.setScalar(0.6 + activity * 3.2);
  }

  setPixelRatio(pr: number): void {
    this.ion.material.uniforms.uPx.value = pr;
    this.dust.material.uniforms.uPx.value = pr;
  }
}

function comaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(200,240,255,0.7)');
  grad.addColorStop(0.5, 'rgba(120,200,255,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
