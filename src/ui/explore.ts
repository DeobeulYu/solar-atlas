import { setScrollLocked } from './scroll';
import { t, onLangChange } from '../i18n';
import type { CameraRig } from '../scene/CameraRig';
import * as THREE from 'three';
import { gsap } from 'gsap';

type Probe = (x: number, y: number) => { point: THREE.Vector3; body?: { root: THREE.Object3D; radius: number } } | null;
const _ndc = new THREE.Vector2();
const _ray = new THREE.Raycaster();
const _fw = new THREE.Vector3();
const _p = new THREE.Vector3();

/**
 * Explore mode: page scroll pauses, the camera holds the current planet and
 * the wheel / pinch zooms instead (two-finger slide + pinch also work in scroll mode). Esc or "Back to scroll" leaves.
 */
export function initExplore(
  rig: CameraRig,
  camera: THREE.PerspectiveCamera,
  probe: Probe,
  onPanChange: (pan: ((dx: number, dy: number) => void) | null) => void,
  onChange: (on: boolean) => void,
  /** a second finger landed on the stage: the picker drops its one-finger spin / tap */
  onTwoFinger: () => void = () => {},
): (on: boolean) => void {
  const exit = document.getElementById('explore-exit') as HTMLButtonElement;
  let on = false;
  const clamp = (z: number) => Math.min(2.2, Math.max(0.01, z));
  /**
   * Zoom toward the point under the pointer: scale the camera distance by f and move the
   * look-at point so the 3-D point under the cursor stays under the cursor
   * (offset += (P − T)·(1 − f)). Zooming onto a moon makes the view follow it.
   */
  const zoomAt = (x: number, y: number, want: number) => {
    const z1 = clamp(want);
    const f = z1 / rig.zoom;
    if (Math.abs(f - 1) < 1e-4) return;
    const T = _p.copy(rig.lookAt).add(rig.offset);
    const hit = probe(x, y);
    let P: THREE.Vector3 | null = hit?.point ?? null;
    if (!P) {
      _ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
      _ray.setFromCamera(_ndc, camera);
      camera.getWorldDirection(_fw);
      P = _ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(_fw, T), new THREE.Vector3());
    }
    if (P) rig.offset.addScaledVector(P.clone().sub(T), 1 - f);
    if (hit?.body && f < 1) rig.setFollow({ position: hit.body.root.position, radius: hit.body.radius });
    rig.zoom = z1;
  };
  const wheel = (e: WheelEvent) => {
    if (!on) return;
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, rig.zoom * Math.exp(e.deltaY * 0.0012));
  };
  /** Drag empty space: slide the view (camera + look-at) across the screen plane. */
  const pan = (dx: number, dy: number) => {
    const T = _p.copy(rig.lookAt).add(rig.offset);
    const d = camera.position.distanceTo(T);
    const k = (2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / window.innerHeight;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    rig.offset.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    rig.setFollow(null);
  };
  /**
   * Two fingers on the stage (phones, any chapter, scroll mode or explore): move them together
   * to slide the view, pinch to zoom. One finger keeps its old job (scroll the page / spin the
   * planet). Touch events, not pointer events: only a non-passive touchmove can stop the
   * browser from scrolling the page under a two-finger drag.
   */
  const stage = document.getElementById('stage');
  let two: { mx: number; my: number; dist: number; zoom: number } | null = null;
  let parkedAt = -1; // scrollY when a scroll-mode gesture ended; scrolling away eases the view back
  const mid = (t: TouchList) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2, d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) });
  const begin = (t: TouchList) => {
    const m = mid(t);
    gsap.killTweensOf(rig.offset);
    gsap.killTweensOf(rig, 'zoom');
    two = { mx: m.x, my: m.y, dist: Math.max(10, m.d), zoom: rig.zoom };
    parkedAt = -1;
    onTwoFinger();
    document.documentElement.classList.add('is-two-finger');
  };
  stage?.addEventListener('touchstart', (e) => {
    if (e.touches.length < 2) return;
    e.preventDefault();
    begin(e.touches);
  }, { passive: false });
  stage?.addEventListener('touchmove', (e) => {
    if (e.touches.length < 2) return;
    e.preventDefault();
    if (!two) begin(e.touches);
    const m = mid(e.touches);
    pan(m.x - two!.mx, m.y - two!.my);
    zoomAt(m.x, m.y, two!.zoom * (two!.dist / Math.max(10, m.d)));
    two!.mx = m.x;
    two!.my = m.y;
  }, { passive: false });
  const end = (e: TouchEvent) => {
    if (!two) return;
    if (e.touches.length >= 2) {
      begin(e.touches); // a finger swapped: re-anchor so the view does not jump
      return;
    }
    two = null;
    document.documentElement.classList.remove('is-two-finger');
    if (!on) parkedAt = window.scrollY;
  };
  stage?.addEventListener('touchend', end);
  stage?.addEventListener('touchcancel', end);
  // iOS: keep Safari's own page pinch-zoom off the stage
  stage?.addEventListener('gesturestart', (e) => e.preventDefault());
  // scroll mode: once the page moves on, glide the view back to the chapter's framing
  window.addEventListener('scroll', () => {
    if (on || two || parkedAt < 0 || Math.abs(window.scrollY - parkedAt) < 40) return;
    parkedAt = -1;
    rig.setFollow(null);
    gsap.to(rig.offset, { x: 0, y: 0, z: 0, duration: 0.9, ease: 'power3.out' });
    gsap.to(rig, { zoom: 1, duration: 0.9, ease: 'power3.out' });
  }, { passive: true });
  window.addEventListener('wheel', wheel, { passive: false });

  const set = (v: boolean) => {
    if (v === on) return;
    on = v;
    rig.exploring = v;
    rig.setFollow(null);
    gsap.killTweensOf(rig.offset);
    if (!v) {
      gsap.to(rig.offset, { x: 0, y: 0, z: 0, duration: 0.9, ease: 'power3.inOut' });
      gsap.to(rig, { zoom: 1, duration: 0.9, ease: 'power3.inOut' });
    } else parkedAt = -1; // keep any two-finger framing as the starting view
    onPanChange(v ? pan : null);
    setScrollLocked(v);
    document.documentElement.classList.toggle('exploring', v);
    exit.hidden = !v;
    if (v) exit.focus({ preventScroll: true });
    onChange(v);
  };
  exit.addEventListener('click', () => set(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && on && !document.documentElement.classList.contains('panel-open')) set(false);
  });
  const label = () => (exit.querySelector('span')!.textContent = t('explore.exit'));
  label();
  onLangChange(label);
  return set;
}
