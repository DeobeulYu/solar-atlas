import { setScrollLocked } from './scroll';
import { t, onLangChange } from '../i18n';
import type { CameraRig } from '../scene/CameraRig';

/**
 * Explore mode: page scroll pauses, the camera holds the current planet and
 * the wheel / pinch zooms instead. Esc or "Back to scroll" leaves.
 */
export function initExplore(rig: CameraRig, onChange: (on: boolean) => void): (on: boolean) => void {
  const exit = document.getElementById('explore-exit') as HTMLButtonElement;
  let on = false;
  let pinch0 = 0;
  let zoom0 = 1;
  const clamp = (z: number) => Math.min(2.2, Math.max(0.45, z));
  const wheel = (e: WheelEvent) => {
    if (!on) return;
    e.preventDefault();
    rig.zoom = clamp(rig.zoom * Math.exp(e.deltaY * 0.0012));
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
      rig.zoom = clamp(zoom0 * (pinch0 / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))));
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
    if (!v) rig.zoom = 1;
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
