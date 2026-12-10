import * as THREE from 'three';
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import { gsap } from 'gsap';
import { ComicEffect } from './ComicEffect';

export type TickFn = (dt: number, elapsed: number) => void;

/**
 * One shared WebGL canvas fixed behind the page. Owns renderer, camera, post chain and
 * the frame loop (driven by gsap.ticker so it shares a clock with ScrollTrigger + Lenis).
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly composer: EffectComposer;
  readonly bloom: BloomEffect;
  readonly comic: ComicEffect;
  /** When true, only every other frame is rendered (animation "on twos"). */
  holdOnTwos = false;
  private frameNo = 0;
  /** Screen-space framing: shifts the projection so the subject can sit beside the text. */
  readonly framing = { x: 0, y: 0 };

  private ticks = new Set<TickFn>();
  private elapsed = 0;
  private dprCap: number;
  private dpr: number;
  private frameTimes: number[] = [];
  private lastQualityCheck = 0;
  private qualityListeners = new Set<(level: number) => void>();
  /** 0 = full, 1 = reduced, 2 = low */
  qualityLevel = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.setClearColor(0x02030a, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    const lowEnd = Stage.isLowEnd();
    this.dprCap = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 2);
    this.dpr = this.dprCap;
    if (lowEnd) this.qualityLevel = 1;

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 5000);
    this.camera.position.set(0, 0, 12);

    this.composer = new EffectComposer(this.renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: lowEnd ? 0 : 4,
    });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.9,
      luminanceSmoothing: 0.25,
      intensity: 0.7,
      radius: 0.75,
    });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    this.composer.addPass(new EffectPass(this.camera, this.bloom, tone));
    this.comic = new ComicEffect();
    this.composer.addPass(new EffectPass(this.camera, this.comic));

    this.resize();
    window.addEventListener('resize', () => this.resize());
    gsap.ticker.add(this.frame);
  }

  static isLowEnd(): boolean {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency ?? 8;
    const mem = nav.deviceMemory ?? 8;
    const small = Math.min(screen.width, screen.height) < 500;
    return cores <= 4 || mem <= 4 || (small && cores <= 6);
  }

  get pixelRatio(): number {
    return this.dpr;
  }

  onTick(fn: TickFn): () => void {
    this.ticks.add(fn);
    return () => this.ticks.delete(fn);
  }

  onQualityChange(fn: (level: number) => void): void {
    this.qualityListeners.add(fn);
  }

  setFraming(x: number, y: number): void {
    this.framing.x = x;
    this.framing.y = y;
    this.applyFraming();
  }

  private applyFraming(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, -this.framing.x * w, -this.framing.y * h, w, h);
    this.camera.updateProjectionMatrix();
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h, false);
    this.applyFraming();
  }

  private frame = (_time: number, deltaMs: number): void => {
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    this.elapsed += dt;
    for (const fn of this.ticks) fn(dt, this.elapsed);
    this.frameNo++;
    // "on twos": hold every other frame during glitch bursts (the canvas keeps the last image)
    if (this.holdOnTwos && this.frameNo % 2 === 1) return;
    this.comic.u('uPx').value = this.dpr;
    this.composer.render(dt);
    this.monitor(deltaMs);
  };

  /** Simple adaptive quality: step pixel ratio down when frames are consistently slow. */
  private monitor(deltaMs: number): void {
    if (document.hidden) return;
    this.frameTimes.push(deltaMs);
    if (this.frameTimes.length > 90) this.frameTimes.shift();
    if (this.elapsed - this.lastQualityCheck < 2.5 || this.frameTimes.length < 90) return;
    this.lastQualityCheck = this.elapsed;
    const sorted = [...this.frameTimes].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    if (median > 24 && this.dpr > 0.75) {
      this.dpr = Math.max(0.75, this.dpr - 0.25);
      if (this.dpr <= 1 && this.qualityLevel < 2) {
        this.qualityLevel++;
        this.bloom.blendMode.opacity.value = this.qualityLevel >= 2 ? 0 : 1;
        this.qualityListeners.forEach((fn) => fn(this.qualityLevel));
      }
      this.resize();
    } else if (median < 13 && this.dpr < this.dprCap) {
      this.dpr = Math.min(this.dprCap, this.dpr + 0.25);
      this.resize();
    }
  }
}
