import { gsap } from 'gsap';
import { reducedMotion } from './scroll';

type Mode = 'default' | 'target' | 'button';
let el: HTMLElement | null = null;
let cap: HTMLElement | null = null;
let mode: Mode = 'default';
let lastLabel = '';

/**
 * Custom comic reticle (fine pointers only). Over buttons it pops into a burst;
 * over a planet it locks into a target ring and shows a caption of what's under it.
 */
export function initCursor(): void {
  if (!matchMedia('(pointer: fine)').matches) return;
  el = document.getElementById('cursor');
  if (!el) return;
  cap = el.querySelector('.cursor__cap');
  document.documentElement.classList.add('has-cursor');
  const xTo = gsap.quickTo(el, 'x', { duration: reducedMotion ? 0 : 0.18, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: reducedMotion ? 0 : 0.18, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    el!.classList.add('is-on');
    xTo(e.clientX);
    yTo(e.clientY);
    const btn = (e.target as Element | null)?.closest?.('button, a, [role="button"], .tag, .marker');
    if (btn) setMode('button');
    else if (mode === 'button') setMode('default');
  });
  document.addEventListener('pointerleave', () => el!.classList.remove('is-on'));
  window.addEventListener('pointerdown', () => el!.classList.add('is-down'));
  window.addEventListener('pointerup', () => el!.classList.remove('is-down'));
}

function setMode(m: Mode): void {
  if (!el || m === mode) return;
  mode = m;
  el.dataset.mode = m;
  if (m !== 'default' && !reducedMotion) gsap.fromTo(el.querySelector('.cursor__ring'), { scale: 0.5, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.3, ease: 'back.out(3)' });
}

/** Called by the 3-D picker. */
export function setCursor(m: 'default' | 'target', label = ''): void {
  if (!el) return;
  if (mode === 'button' && m === 'default') return;
  setMode(m);
  if (label !== undefined && label !== lastLabel && cap) {
    lastLabel = label;
    cap.textContent = label;
    cap.classList.toggle('is-empty', !label);
    if (label && !reducedMotion) gsap.fromTo(cap, { scale: 0.7, rotate: -4 }, { scale: 1, rotate: 0, duration: 0.25, ease: 'back.out(2.5)' });
  }
}
