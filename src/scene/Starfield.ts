import * as THREE from 'three';
import { starFragment, starVertex, skyFragment, skyVertex } from '../shaders/stars';

interface LayerSpec {
  count: number;
  radius: number;
  size: [number, number];
  /** Rotation (radians) applied across the full page scroll — the parallax amount. */
  parallax: number;
  twinkle: number;
}

/** Rough stellar colour distribution (most stars look white / pale blue / pale yellow). */
const STAR_TINTS: [THREE.Color, number][] = [
  [new THREE.Color('#9db4ff'), 0.12],
  [new THREE.Color('#cad7ff'), 0.2],
  [new THREE.Color('#f8f7ff'), 0.36],
  [new THREE.Color('#fff4ea'), 0.18],
  [new THREE.Color('#ffd2a1'), 0.1],
  [new THREE.Color('#ffb56c'), 0.04],
];

function pickTint(r: number): THREE.Color {
  let acc = 0;
  for (const [c, w] of STAR_TINTS) {
    acc += w;
    if (r <= acc) return c;
  }
  return STAR_TINTS[2][0];
}

/**
 * Three parallax star shells plus a very faint galactic band. The group follows the camera,
 * so stars read as infinitely far; parallax comes from per-layer rotation driven by scroll.
 */
export class Starfield {
  readonly group = new THREE.Group();
  private layers: { points: THREE.Points; spec: LayerSpec; mat: THREE.ShaderMaterial }[] = [];
  private sky: THREE.Mesh;
  private progress = 0;
  private smoothed = 0;

  constructor(pixelRatio: number, quality: number, reducedMotion: boolean) {
    const k = quality === 0 ? 1 : quality === 1 ? 0.6 : 0.35;
    const specs: LayerSpec[] = [
      { count: Math.round(5200 * k), radius: 1500, size: [0.9, 1.7], parallax: 0.05, twinkle: 0.35 },
      { count: Math.round(1900 * k), radius: 1100, size: [1.5, 2.6], parallax: 0.12, twinkle: 0.7 },
      { count: Math.round(420 * k), radius: 800, size: [2.4, 3.8], parallax: 0.22, twinkle: 1.0 },
    ];
    const rand = mulberry32(20260);
    for (const spec of specs) {
      const pos = new Float32Array(spec.count * 3);
      const col = new Float32Array(spec.count * 3);
      const size = new Float32Array(spec.count);
      const phase = new Float32Array(spec.count);
      for (let i = 0; i < spec.count; i++) {
        // uniform on sphere, slightly concentrated toward the galactic band
        let v = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
        while (v.lengthSq() > 1 || v.lengthSq() < 1e-4) v.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
        v.normalize();
        if (rand() < 0.35) {
          const gN = new THREE.Vector3(0, 0.87, 0.5).normalize();
          v.addScaledVector(gN, -v.dot(gN) * 0.85).normalize();
        }
        v.multiplyScalar(spec.radius * (0.92 + rand() * 0.16));
        pos.set([v.x, v.y, v.z], i * 3);
        const tint = pickTint(rand());
        const b = 0.45 + Math.pow(rand(), 2.2) * 0.9;
        col.set([tint.r * b, tint.g * b, tint.b * b], i * 3);
        size[i] = spec.size[0] + Math.pow(rand(), 3) * (spec.size[1] - spec.size[0]);
        phase[i] = rand();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
      const mat = new THREE.ShaderMaterial({
        vertexShader: starVertex,
        fragmentShader: starFragment,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: pixelRatio },
          uTwinkle: { value: reducedMotion ? 0 : spec.twinkle },
          uOpacity: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.renderOrder = -10;
      this.group.add(points);
      this.layers.push({ points, spec, mat });
    }

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1800, 48, 32),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { uIntensity: { value: 1 }, uStyle: { value: 1 } },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    this.sky.renderOrder = -20;
    this.group.add(this.sky);
  }

  setStyle(v: number): void {
    (this.sky.material as THREE.ShaderMaterial).uniforms.uStyle.value = v;
  }

  /** 0..1 page scroll progress */
  setProgress(p: number): void {
    this.progress = p;
  }

  setPixelRatio(pr: number): void {
    for (const l of this.layers) l.mat.uniforms.uPixelRatio.value = pr;
  }

  update(dt: number, elapsed: number, camera: THREE.Camera): void {
    this.group.position.copy(camera.position);
    this.smoothed += (this.progress - this.smoothed) * Math.min(1, dt * 4);
    const p = this.smoothed;
    for (const { points, spec, mat } of this.layers) {
      mat.uniforms.uTime.value = elapsed;
      points.rotation.set(p * spec.parallax * 1.6, p * spec.parallax * -3.2 + elapsed * 0.0015, 0);
    }
    this.sky.rotation.y = p * 0.03 * -3.2;
  }
}

/** Small deterministic PRNG so the sky is identical every visit. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
