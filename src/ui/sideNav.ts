import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CHAPTERS } from '../data/bodies';
import { t, onLangChange } from '../i18n';
import { goTo } from './scroll';
import { setAccent } from './accent';

const titleKey = (id: string) => {
  const c = CHAPTERS.find((x) => x.id === id)!;
  return c.bodyId ? `body.${c.bodyId}.name` : c.labelKey!;
};

/**
 * Right-hand dot rail (desktop) + bottom handle/sheet (mobile). Owns "which chapter is active",
 * which also drives the page accent.
 */
export function initSideNav(): { setActive: (id: string) => void } {
  const rail = document.getElementById('rail')!;
  const list = rail.querySelector('ol')!;
  const sheet = document.getElementById('sheet')!;
  const sheetList = sheet.querySelector('ol')!;
  const handle = document.getElementById('sheet-handle') as HTMLButtonElement;
  const handleLabel = handle.querySelector('.handle__label')!;

  list.innerHTML = CHAPTERS.map(
    (c) => `<li><button class="rail__btn" type="button" data-target="${c.id}" style="--dot:${c.accent}">
      <span class="rail__label" data-i18n="${titleKey(c.id)}"></span><span class="rail__dot" aria-hidden="true"></span>
    </button></li>`,
  ).join('');
  sheetList.innerHTML = CHAPTERS.map(
    (c, i) => `<li><button class="sheet__btn" type="button" data-target="${c.id}" style="--dot:${c.accent}">
      <span class="sheet__num">${String(i + 1).padStart(2, '0')}</span><span class="sheet__dot" aria-hidden="true"></span><span data-i18n="${titleKey(c.id)}"></span>
    </button></li>`,
  ).join('');

  let active = '';
  const setActive = (id: string) => {
    if (id === active) return;
    active = id;
    const chapter = CHAPTERS.find((c) => c.id === id);
    if (chapter) setAccent(chapter.accent);
    document.querySelectorAll<HTMLButtonElement>('[data-target]').forEach((b) => {
      const on = b.dataset.target === id;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    handleLabel.textContent = t(titleKey(id));
    handle.style.setProperty('--dot', chapter?.accent ?? '');
    document.body.dataset.chapter = id;
  };
  onLangChange(() => active && (handleLabel.textContent = t(titleKey(active))));

  const openSheet = (open: boolean) => {
    sheet.classList.toggle('is-open', open);
    handle.setAttribute('aria-expanded', String(open));
    handle.setAttribute('aria-label', t(open ? 'nav.close' : 'nav.open'));
    sheet.toggleAttribute('inert', !open);
    if (open) (sheet.querySelector('.is-active') as HTMLElement | null ?? sheet.querySelector('button'))?.focus();
  };
  sheet.toggleAttribute('inert', true);
  handle.addEventListener('click', () => openSheet(!sheet.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) {
      openSheet(false);
      handle.focus();
    }
  });

  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-target]');
    if (!btn) return;
    goTo(btn.dataset.target!);
    if (sheet.classList.contains('is-open')) openSheet(false);
  });

  // Active chapter = the one crossing the viewport centre.
  for (const c of CHAPTERS) {
    const el = document.getElementById(c.id);
    if (!el) continue;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => self.isActive && setActive(c.id),
    });
  }

  // Scroll progress: top hairline + the rail's own track.
  const bar = document.getElementById('progress')!;
  const railFill = rail.querySelector<HTMLElement>('.rail__fill')!;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      gsap.set(bar, { scaleX: self.progress });
      gsap.set(railFill, { scaleY: self.progress });
      bar.setAttribute('aria-valuenow', String(Math.round(self.progress * 100)));
    },
  });

  return { setActive };
}
