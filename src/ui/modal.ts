import { gsap } from 'gsap';
import { t } from '../i18n';
import { reducedMotion } from './scroll';

/**
 * One comic "pop-out" dialog for everything that needs more room than the drawer:
 * colour-location previews, atmosphere gases, the quiz. Its own scroll (Lenis is told to
 * leave it alone), Esc / ✕ / backdrop close, focus returns to where it came from.
 */
let root: HTMLDivElement | null = null;
let box: HTMLDivElement;
let body: HTMLDivElement;
let lastFocus: HTMLElement | null = null;
let onClose: (() => void) | null = null;

function ensure(): void {
  if (root) return;
  root = document.createElement('div');
  root.className = 'modal';
  root.hidden = true;
  root.innerHTML = `<div class="modal__backdrop" data-modal-close></div>
    <div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-lenis-prevent>
      <button type="button" class="modal__close" data-modal-close><span aria-hidden="true">✕</span><span class="sr-only"></span></button>
      <div class="modal__body"></div>
    </div>`;
  document.body.appendChild(root);
  box = root.querySelector('.modal__box') as HTMLDivElement;
  body = root.querySelector('.modal__body') as HTMLDivElement;
  root.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-modal-close]')) closeModal();
  });
  // capture phase: Esc closes the dialog first, not the drawer underneath
  window.addEventListener(
    'keydown',
    (e) => {
      if (!root || root.hidden) return;
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        e.preventDefault();
        closeModal();
      } else if (e.key === 'Tab') {
        const f = [...box.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled') && x.offsetParent);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    true,
  );
}

export const modalOpen = () => !!root && !root.hidden;

/** Show html in the dialog. `kind` becomes a class for per-use styling. */
export function openModal(html: string, kind: string, closed?: () => void): HTMLDivElement {
  ensure();
  onClose?.();
  onClose = closed ?? null;
  if (root!.hidden) lastFocus = document.activeElement as HTMLElement;
  box.className = `modal__box modal__box--${kind}`;
  (root!.querySelector('.modal__close .sr-only') as HTMLElement).textContent = t('popup.close');
  body.innerHTML = html;
  box.scrollTop = 0;
  root!.hidden = false;
  document.documentElement.classList.add('modal-open');
  if (!reducedMotion) {
    gsap.fromTo(box, { scale: 0.7, rotate: -4, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
    box.classList.remove('is-glitch');
    void box.offsetWidth;
    box.classList.add('is-glitch');
  }
  (box.querySelector<HTMLElement>('[autofocus]') ?? (root!.querySelector('.modal__close') as HTMLElement)).focus({ preventScroll: true });
  return body;
}

export function closeModal(): void {
  if (!root || root.hidden) return;
  const done = () => {
    root!.hidden = true;
    body.innerHTML = '';
  };
  document.documentElement.classList.remove('modal-open');
  if (reducedMotion) done();
  else gsap.to(box, { scale: 0.85, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: done });
  const cb = onClose;
  onClose = null;
  cb?.();
  lastFocus?.focus?.({ preventScroll: true });
}
