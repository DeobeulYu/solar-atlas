import * as THREE from 'three';
import { gsap } from 'gsap';
import { coronaFragment, coronaVertex, sunFragment, sunVertex } from '../shaders/sun';

/** The Sun: animated photosphere + camera-facing corona + the scene's single key light. */
export class Sun {
  readonly group = new THREE.Group();
  readonly light: THREE.PointLight;
  readonly surface: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private corona: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(readonly radius = 2, reducedMotion = false) {
    this.surface = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 128, 96),
      new THREE.ShaderMaterial({
        vertexShader: sunVertex,
        fragmentShader: sunFragment,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 1.2 } },
      }),
    );
    this.surface.rotation.z = THREE.MathUtils.degToRad(7.25);
    this.group.add(this.surface);

    const coronaScale = 2.6;
    this.corona = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2 * coronaScale, radius * 2 * coronaScale),
      new THREE.ShaderMaterial({
        vertexShader: coronaVertex,
        fragmentShader: coronaFragment,
        uniforms: {
          uTime: { value: 0 },
          uSunRatio: { value: 1 / coronaScale },
          uIntensity: { value: 0.55 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.group.add(this.corona);

    this.light = new THREE.PointLight(0xfff2e0, 3.2, 0, 0);
    this.group.add(this.light);

    if (reducedMotion) this.timeScale = 0.25;
  }

  /** Tap feedback: a quick swell. */
  bounce(): void {
    gsap.killTweensOf(this.group.scale);
    gsap.timeline()
      .to(this.group.scale, { x: 1.04, y: 1.04, z: 1.04, duration: 0.12, ease: 'power2.out' })
      .to(this.group.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'elastic.out(1.1, 0.4)' });
  }

  timeScale = 1;
  private t = 0;

  update(dt: number, camera: THREE.Camera): void {
    this.t += dt * this.timeScale;
    this.surface.material.uniforms.uTime.value = this.t;
    this.corona.material.uniforms.uTime.value = this.t;
    this.surface.rotation.y += dt * 0.02 * this.timeScale;
    // billboard the corona toward the camera
    this.corona.quaternion.copy(camera.quaternion);
  }
}
