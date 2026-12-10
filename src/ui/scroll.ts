import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis: Lenis | null = null;

/** Lenis inertial scroll, ticked by gsap so ScrollTrigger, Lenis and WebGL share one clock. */
export function initScroll(): Lenis | null {
  if (reducedMotion) return null;
  lenis = new Lenis({
    autoRaf: false,
    lerp: 0.085,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
    syncTouch: false,
    // the info card and the side drawer scroll on their own: the wheel over them moves
    // their text, not the page (elements opt in with data-lenis-prevent)
    prevent: (node: HTMLElement) => node.hasAttribute?.('data-lenis-prevent'),
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function getLenis(): Lenis | null {
  return lenis;
}

/** Smoothly scroll to a chapter. Falls back to native scroll when Lenis is off. */
export function scrollToId(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, {
      duration: 1.8,
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), // power3.inOut
    });
  } else {
    el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

let jump: ((id: string) => void) | null = null;

/** Install the "warp" navigator (main.ts) used by the nav rail, orbit chips and planet taps. */
export function setNavigator(fn: (id: string) => void): void {
  jump = fn;
}

/** Go to a chapter: warp straight there when available, else scroll. */
export function goTo(id: string): void {
  if (jump) jump(id);
  else scrollToId(id);
}

/** Jump instantly (no smooth scroll through the chapters in between). */
export function jumpToId(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { immediate: true, force: true });
  else window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
}

/** Pause/resume page scroll (used later by Explore mode). */
export function setScrollLocked(locked: boolean): void {
  if (lenis) (locked ? lenis.stop() : lenis.start());
  document.documentElement.classList.toggle('scroll-locked', locked);
}
