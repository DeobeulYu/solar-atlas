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
 * the wheel / pinch zooms instead. Esc or "Back to scroll" leaves.
 */
export function initExplore(
  rig: CameraRig,
  camera: THREE.PerspectiveCamera,
  probe: Probe,
  onPanChange: (pan: ((dx: number, dy: number) => void) | null) => void,
  onChange: (on: boolean) => void,
): (on: boolean) => void {
  const exit = document.getElementById('explore-exit') as HTMLButtonElement;
  let on = false;
  let pinch0 = 0;
  let zoom0 = 1;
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
  const touches = new Map<number, { x: number; y: number }>();
  const pd = (e: PointerEvent) => {
    if (!on || e.pointerType !== 'touch') return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      zoom0 = rig.zoom;
    }
  };
  const pm = (e: PointerEvent) => {
    if (!on || !touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && pinch0) {
      const [a, b] = [...touches.values()];
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, zoom0 * (pinch0 / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))));
    }
  };
  const pu = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch0 = 0;
  };
  window.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('pointerdown', pd);
  window.addEventListener('pointermove', pm);
  window.addEventListener('pointerup', pu);
  window.addEventListener('pointercancel', pu);

  const set = (v: boolean) => {
    if (v === on) return;
    on = v;
    rig.exploring = v;
    rig.setFollow(null);
    gsap.killTweensOf(rig.offset);
    if (!v) {
      gsap.to(rig.offset, { x: 0, y: 0, z: 0, duration: 0.9, ease: 'power3.inOut' });
      gsap.to(rig, { zoom: 1, duration: 0.9, ease: 'power3.inOut' });
    } else rig.offset.set(0, 0, 0);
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
