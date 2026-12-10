import * as THREE from 'three';
import { gsap } from 'gsap';
import { atmoFragment, cloudFragment, cutFragment, cutVertex, planetFragment, planetVertex, ringFragment, ringVertex } from '../shaders/planet';
import { paintBody, paintClouds, paintEarth } from './textures';
import { compositionFor } from '../data/composition';
import { BODY_BY_ID } from '../data/bodies';
import { loadEarthGeo } from '../picking/geo';

export interface BodyConfig {
  id: string;
  radius: number;
  parent?: string;
  /** distance from parent centre (scene units) */
  orbit: number;
  /** seconds of animation time per orbit (negative = retrograde) */
  period: number;
  phase: number;
  /** orbital inclination (deg) */
  incl?: number;
  /** axial tilt (deg) */
  tilt?: number;
  /** spin, radians per animation second (negative = retrograde) */
  spin: number;
  /** non-spherical shape multipliers */
  shape?: [number, number, number];
  atmo?: { color: string; strength: number; size?: number };
  rings?: { inner: number; outer: number; a: string; b: string; style: 0 | 1 };
  clouds?: 'earthClouds' | 'venusClouds';
  /** moons: orbit in the parent's tilted equator (Uranus) instead of the ecliptic */
  equatorial?: boolean;
  tidal?: boolean;
  texSize?: number;
}

const SHADOW_TINT = new THREE.Color('#2a2250');
const ZERO = new THREE.Vector3();
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _q = new THREE.Quaternion();

let placeholder: THREE.DataTexture | null = null;
function placeholderTex(hex: string): THREE.DataTexture {
  const c = new THREE.Color(hex);
  const data = new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]);
  const t = new THREE.DataTexture(data, 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function blackTex(): THREE.DataTexture {
  if (!placeholder) {
    placeholder = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    placeholder.needsUpdate = true;
  }
  return placeholder;
}

/**
 * One body: root (world position) → user (free 360° trackball turn) → tilt → spin → [surface, ink hull, cutaway faces].
 * Everything below `shapeGroup` is in units of the body radius.
 */
export class Body {
  readonly root = new THREE.Group();
  /** the visitor's own rotation — any direction, unlimited (trackball) */
  readonly userGroup = new THREE.Group();
  readonly tiltGroup = new THREE.Group();
  readonly spinGroup = new THREE.Group();
  readonly shapeGroup = new THREE.Group();
  readonly surface: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  readonly hull: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  readonly mat: THREE.ShaderMaterial;
  private atmo?: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private clouds?: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  /** ring disc (Saturn, Uranus) — picked by the Picker against its plane */
  rings?: THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial>;
  private cutFaces: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
  private cutMat?: THREE.ShaderMaterial;

  /** orbital angle (rad) */
  angle: number;
  /** yaw about the spin axis (used to turn the cutaway wedge toward the camera) */
  dragYaw = 0;
  /** trackball fling velocity: radians per frame about the camera's up / right axes */
  private vel = new THREE.Vector2();
  private holding = false;
  private turn: gsap.core.Tween | null = null;
  private spinAngle = 0;
  private loaded = false;
  private loading: Promise<void> | null = null;
  private hoverT = 0;
  private hoverTarget = 0;
  cutOpen = 0;
  readonly accent: THREE.Color;

  constructor(readonly cfg: BodyConfig, private pixelRatio: number) {
    const body = BODY_BY_ID[cfg.id];
    this.accent = new THREE.Color(body?.accent ?? '#ffffff');
    this.angle = cfg.phase;
    this.root.name = cfg.id;
    this.tiltGroup.rotation.z = THREE.MathUtils.degToRad(cfg.tilt ?? 0);
    this.root.add(this.userGroup);
    this.userGroup.add(this.tiltGroup);
    this.tiltGroup.add(this.spinGroup);
    this.spinGroup.add(this.shapeGroup);
    const [sx, sy, sz] = cfg.shape ?? [1, 1, 1];
    this.shapeGroup.scale.set(cfg.radius * sx, cfg.radius * sy, cfg.radius * sz);

    const segs = cfg.radius > 0.8 ? 96 : 48;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: planetVertex,
      fragmentShader: planetFragment,
      uniforms: {
        uMap: { value: placeholderTex(body?.accent ?? '#888') },
        uMask: { value: blackTex() },
        uHasMask: { value: 0 },
        uSunPos: { value: ZERO },
        uToon: { value: 1 },
        uRim: { value: this.accent.clone().lerp(new THREE.Color('#ffffff'), 0.25) },
        uRimStrength: { value: 0.35 },
        uHover: { value: 0 },
        uShadowTint: { value: SHADOW_TINT },
        uCut: { value: 0 },
        uPx: { value: pixelRatio },
        uBodyRadius: { value: cfg.radius },
        uSelfLit: { value: 0 },
      },
    });
    this.surface = new THREE.Mesh(new THREE.SphereGeometry(1, segs, segs / 2), this.mat);
    this.surface.userData.body = this;
    this.shapeGroup.add(this.surface);

    // inverted-hull ink outline (comic line art)
    this.hull = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 24),
      new THREE.MeshBasicMaterial({ color: 0x050410, side: THREE.BackSide }),
    );
    this.hull.raycast = () => {};
    this.shapeGroup.add(this.hull);

    if (cfg.atmo) {
      this.atmo = new THREE.Mesh(
        new THREE.SphereGeometry(cfg.atmo.size ?? 1.035, 64, 32),
        new THREE.ShaderMaterial({
          vertexShader: planetVertex,
          fragmentShader: atmoFragment,
          uniforms: {
            uColor: { value: new THREE.Color(cfg.atmo.color) },
            uSunPos: { value: ZERO },
            uStrength: { value: cfg.atmo.strength },
            uToon: { value: 1 },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      this.atmo.raycast = () => {};
      this.atmo.scale.set(cfg.radius * (cfg.shape?.[0] ?? 1), cfg.radius * (cfg.shape?.[1] ?? 1), cfg.radius * (cfg.shape?.[2] ?? 1));
      this.tiltGroup.add(this.atmo);
    }

    if (cfg.rings) {
      const { inner, outer, a, b, style } = cfg.rings;
      const g = new THREE.RingGeometry(inner * cfg.radius, outer * cfg.radius, 192, 1);
      this.rings = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          vertexShader: ringVertex,
          fragmentShader: ringFragment,
          uniforms: {
            uSunPos: { value: ZERO },
            uPlanetPos: { value: this.root.position },
            uPlanetR: { value: cfg.radius },
            uInner: { value: inner * cfg.radius },
            uOuter: { value: outer * cfg.radius },
            uColorA: { value: new THREE.Color(a) },
            uColorB: { value: new THREE.Color(b) },
            uToon: { value: 1 },
            uStyle: { value: style },
          },
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
        }),
      );
      this.rings.rotation.x = -Math.PI / 2;
      this.rings.raycast = () => {};
      this.tiltGroup.add(this.rings);
    }
  }

  get id(): string {
    return this.cfg.id;
  }
  get radius(): number {
    return this.cfg.radius;
  }

  /** Paint the textures (once). Called when the chapter is getting close. */
  load(width: number): Promise<void> {
    if (this.loaded) return Promise.resolve();
    if (this.loading) return this.loading;
    const id = this.cfg.id;
    this.loading = (async () => {
      if (id === 'earth') {
        const geo = await loadEarthGeo();
        const { map, mask } = paintEarth(geo, width);
        this.mat.uniforms.uMap.value = map;
        this.mat.uniforms.uMask.value = mask;
        this.mat.uniforms.uHasMask.value = 1;
      } else {
        this.mat.uniforms.uMap.value = await paintBody(id, width);
      }
      if (this.cfg.clouds) {
        const tex = await paintClouds(this.cfg.clouds, Math.min(width, 1024));
        this.clouds = new THREE.Mesh(
          new THREE.SphereGeometry(this.cfg.clouds === 'venusClouds' ? 1.012 : 1.008, 64, 32),
          new THREE.ShaderMaterial({
            vertexShader: planetVertex,
            fragmentShader: cloudFragment,
            uniforms: {
              uMap: { value: tex },
              uSunPos: { value: ZERO },
              uToon: { value: this.mat.uniforms.uToon.value },
              uOpacity: { value: this.cfg.clouds === 'venusClouds' ? 0.92 : 0.9 },
              uCut: { value: 0 },
              uShadowTint: { value: SHADOW_TINT },
            },
            transparent: true,
            depthWrite: false,
          }),
        );
        this.clouds.raycast = () => {};
        this.shapeGroup.add(this.clouds);
      }
      this.loaded = true;
    })();
    return this.loading;
  }

  setToon(v: number): void {
    this.mat.uniforms.uToon.value = v;
    this.hull.visible = v > 0.05;
    if (this.atmo) this.atmo.material.uniforms.uToon.value = v;
    if (this.clouds) this.clouds.material.uniforms.uToon.value = v;
    if (this.rings) this.rings.material.uniforms.uToon.value = v;
    if (this.cutMat) this.cutMat.uniforms.uToon.value = v;
  }

  setPixelRatio(pr: number): void {
    this.pixelRatio = pr;
    this.mat.uniforms.uPx.value = pr;
    if (this.cutMat) this.cutMat.uniforms.uPx.value = pr;
  }

  setHover(on: boolean): void {
    this.hoverTarget = on ? 1 : 0;
  }

  /** Squash-and-bounce on tap: scale 1 → 1.04 → 1. */
  bounce(): void {
    gsap.killTweensOf(this.root.scale);
    this.root.scale.setScalar(1);
    gsap
      .timeline()
      .to(this.root.scale, { x: 1.05, y: 0.96, z: 1.05, duration: 0.12, ease: 'power2.out' })
      .to(this.root.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.4)' });
  }

  /** Trackball turn from the picker: dx spins about the screen's vertical axis, dy about its horizontal one. */
  drag(dx: number, dy: number, camera: THREE.Camera): void {
    this.turn?.kill();
    this.rotateScreen(dx, dy, camera);
    this.vel.set(dx, dy);
  }
  grab(): void {
    this.holding = true;
    this.turn?.kill();
    this.vel.set(0, 0);
  }
  release(): void {
    this.holding = false; // the fling continues from `vel`
  }

  private rotateScreen(dx: number, dy: number, camera: THREE.Camera): void {
    _axis.set(0, 1, 0).applyQuaternion(camera.quaternion);
    this.userGroup.quaternion.premultiply(_q.setFromAxisAngle(_axis, dx));
    _axis.set(1, 0, 0).applyQuaternion(camera.quaternion);
    this.userGroup.quaternion.premultiply(_q.setFromAxisAngle(_axis, dy)).normalize();
  }

  /** Turn (shortest way) so that a local surface direction faces the camera. */
  faceToward(localDir: THREE.Vector3, camera: THREE.Camera): void {
    this.root.updateMatrixWorld(true);
    const now = this.surface.localToWorld(_v.copy(localDir)).sub(this.root.position).normalize();
    const want = _w.copy(camera.position).sub(this.root.position).normalize();
    const from = this.userGroup.quaternion.clone();
    const to = new THREE.Quaternion().setFromUnitVectors(now, want).multiply(from);
    this.slerpUser(from, to, 1.1);
  }

  private slerpUser(from: THREE.Quaternion, to: THREE.Quaternion, duration: number): void {
    this.vel.set(0, 0);
    this.turn?.kill();
    const p = { t: 0 };
    this.turn = gsap.to(p, {
      t: 1,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => this.userGroup.quaternion.slerpQuaternions(from, to, p.t),
    });
  }

  /** Upright again, then yaw about the spin axis until a local direction faces the camera. */
  private faceUpright(localDir: THREE.Vector3, camera: THREE.Camera): void {
    this.slerpUser(this.userGroup.quaternion.clone(), new THREE.Quaternion(), 1.1);
    // camera direction in tilt space as it will be once the user turn is undone
    const camLocal = _w.copy(camera.position).sub(this.root.position).applyQuaternion(_q.copy(this.tiltGroup.quaternion).invert()).normalize();
    const want = Math.atan2(camLocal.z, camLocal.x);
    const have = Math.atan2(localDir.z, localDir.x);
    // spin rotation.y = s maps texture-frame angle a → a - s, so we need s = have - want
    const cur = this.spinAngle + this.dragYaw;
    const target = cur + Math.atan2(Math.sin(have - want - cur), Math.cos(have - want - cur));
    gsap.to(this, { dragYaw: this.dragYaw + (target - cur), duration: 1.1, ease: 'power3.inOut' });
  }

  /** Open / close the cutaway wedge that reveals the interior layers. */
  setCutaway(open: boolean, camera: THREE.Camera): void {
    if (!this.cutFaces.length) this.buildCut();
    const angle = 1.75;
    if (open) {
      // turn the wedge's bisector toward the camera first
      const bis = new THREE.Vector3(Math.cos(angle / 2), 0, Math.sin(angle / 2));
      this.faceUpright(bis, camera);
    }
    gsap.to(this, {
      cutOpen: open ? 1 : 0,
      duration: open ? 1.3 : 0.7,
      delay: open ? 0.45 : 0,
      ease: open ? 'power3.inOut' : 'power2.in',
      onUpdate: () => {
        const c = this.cutOpen * angle;
        this.mat.uniforms.uCut.value = c;
        this.cutFaces[1].rotation.y = -c;
        this.cutFaces.forEach((m) => (m.visible = this.cutOpen > 0.001));
        this.cutMat!.uniforms.uReveal.value = Math.min(1, this.cutOpen * 1.4);
        if (this.clouds) this.clouds.material.uniforms.uOpacity.value = (this.cfg.clouds === 'venusClouds' ? 0.92 : 0.9) * (1 - this.cutOpen);
        if (this.atmo) this.atmo.visible = this.cutOpen < 0.5;
        this.hull.visible = this.mat.uniforms.uToon.value > 0.05 && this.cutOpen < 0.02;
      },
    });
  }

  highlightLayer(i: number): void {
    if (this.cutMat) this.cutMat.uniforms.uHighlight.value = i;
  }

  private buildCut(): void {
    const comp = compositionFor(this.cfg.id);
    const to = new Array(6).fill(1);
    const col = new Array(6).fill(0).map(() => new THREE.Color('#888'));
    comp.layers.slice(0, 6).forEach((l, i) => {
      to[i] = l.to;
      col[i] = new THREE.Color(l.color);
    });
    this.cutMat = new THREE.ShaderMaterial({
      vertexShader: cutVertex,
      fragmentShader: cutFragment,
      uniforms: {
        uTo: { value: to },
        uCol: { value: col },
        uCount: { value: Math.min(6, comp.layers.length) },
        uSunPos: { value: ZERO },
        uToon: { value: this.mat.uniforms.uToon.value },
        uPx: { value: this.pixelRatio },
        uHighlight: { value: -1 },
        uReveal: { value: 0 },
      },
      side: THREE.DoubleSide,
    });
    // half-planes from the axis outward: x ∈ [0,1], y ∈ [-1,1]
    for (let i = 0; i < 2; i++) {
      const g = new THREE.PlaneGeometry(1, 2, 1, 1);
      g.translate(0.5, 0, 0);
      const m = new THREE.Mesh(g, this.cutMat);
      m.visible = false;
      m.raycast = () => {};
      this.shapeGroup.add(m);
      this.cutFaces.push(m);
    }
  }

  /** Per-frame update. `t` is the (possibly stepped) animation clock. */
  update(dt: number, t: number, camera: THREE.PerspectiveCamera, viewportH: number, toon: number): void {
    this.spinAngle = (t * this.cfg.spin) % (Math.PI * 2);
    if (this.holding) {
      // holding still before letting go → no fling
      this.vel.multiplyScalar(Math.pow(0.0005, dt));
    } else if (this.vel.lengthSq() > 1e-10) {
      this.rotateScreen(this.vel.x, this.vel.y, camera);
      this.vel.multiplyScalar(Math.pow(0.04, dt));
    }
    this.spinGroup.rotation.y = this.spinAngle + this.dragYaw;
    if (this.clouds) this.clouds.rotation.y = t * 0.012 * (this.cfg.clouds === 'venusClouds' ? 6 : 1);

    this.hoverT += (this.hoverTarget - this.hoverT) * Math.min(1, dt * 10);
    this.mat.uniforms.uHover.value = this.hoverT;

    // keep the ink outline ~2.2 CSS px wide at any distance
    if (toon > 0.05 && this.hull.visible) {
      const dist = Math.max(0.01, camera.position.distanceTo(this.root.position) - this.cfg.radius);
      const worldPerPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / viewportH;
      const w = (2.2 * toon * worldPerPx) / this.cfg.radius;
      this.hull.scale.setScalar(1 + Math.min(w, 0.08));
    }
  }

  /** Convert a world-space hit point into lat/lon (deg) and the local unit direction. */
  toLatLon(world: THREE.Vector3): { lat: number; lon: number; local: THREE.Vector3 } {
    const local = this.surface.worldToLocal(world.clone()).normalize();
    const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(local.y, -1, 1)));
    const lon = THREE.MathUtils.radToDeg(Math.atan2(-local.z, local.x));
    return { lat, lon, local };
  }

  /** The painted equirect map (canvas), once the texture is ready. */
  paintCanvas(): HTMLCanvasElement | null {
    if (!this.loaded) return null;
    const img = (this.mat.uniforms.uMap.value as THREE.Texture).image as HTMLCanvasElement | undefined;
    return img && typeof img.getContext === 'function' ? img : null;
  }

  /** Painted colour under (lat, lon): the most common colour in a small patch, ink lines ignored. */
  sampleColour(lat: number, lon: number): [number, number, number][] | null {
    if (!this.loaded) return null;
    const img = (this.mat.uniforms.uMap.value as THREE.Texture).image as HTMLCanvasElement | undefined;
    if (!img || typeof (img as HTMLCanvasElement).getContext !== 'function') return null;
    const ctx = img.getContext('2d');
    if (!ctx) return null;
    const W = img.width, H = img.height;
    const n = Math.max(3, Math.round(W / 512));
    const x = Math.floor(((lon + 180) / 360) * W) - n, y = Math.floor(((90 - lat) / 180) * H) - n;
    const data = ctx.getImageData(Math.max(0, Math.min(W - 2 * n - 1, x)), Math.max(0, Math.min(H - 2 * n - 1, y)), 2 * n + 1, 2 * n + 1).data;
    const px: [number, number, number][] = [];
    for (let i = 0; i < data.length; i += 4) px.push([data[i], data[i + 1], data[i + 2]]);
    return px;
  }

  /** Local unit direction → current world position on the surface (slightly lifted). */
  localToWorld(local: THREE.Vector3, lift = 1.0): THREE.Vector3 {
    return this.surface.localToWorld(local.clone().multiplyScalar(lift));
  }
}
