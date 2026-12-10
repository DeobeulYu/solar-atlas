import { getLang, onLangChange } from '../i18n';
import { reducedMotion } from './scroll';

/**
 * Hover a world's name heading → its ENGLISH line glitches: letters scramble, swap places
 * and flip upside-down / sideways every few frames. Leaving restores the exact text.
 * Pairs: card title + alt line, panel title + alt line, side-nav badge.
 */
const TRIGGERS = '.chapter__title, .chapter__alt, .panel__title, .panel__alt, .badge__name';
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?!<>/\\[]{}ΔΣΩΨЖЯ';
const FLIPS = ['scaleY(-1)', 'scaleX(-1)', 'rotate(180deg)', 'rotate(90deg)', 'rotate(-90deg)', 'skewX(-18deg)'];

interface Run {
  el: HTMLElement;
  orig: string;
  timer: number;
  spans: HTMLSpanElement[];
  chars: string[];
}
const runs = new Map<HTMLElement, Run>();

/** The English element that belongs to a hovered heading. */
function englishOf(trigger: HTMLElement): HTMLElement | null {
  const en = getLang() === 'en';
  if (trigger.matches('.badge__name')) return en ? trigger : null;
  const card = trigger.closest('.caption, .panel__body') ?? trigger.parentElement;
  if (!card) return null;
  if (trigger.matches('.chapter__title, .chapter__alt')) return card.querySelector<HTMLElement>(en ? '.chapter__title' : '.chapter__alt');
  const t = en ? card.querySelector<HTMLElement>('.panel__title .ttl') ?? card.querySelector<HTMLElement>('.panel__title') : card.querySelector<HTMLElement>('.panel__alt');
  return t;
}

function tick(r: Run): void {
  const n = r.spans.length;
  // occasionally two letters trade places
  const swap = Math.random() < 0.5 && n > 2 ? [Math.floor(Math.random() * n), Math.floor(Math.random() * n)] : null;
  r.spans.forEach((s, i) => {
    const base = r.chars[i];
    if (base === ' ') return;
    const roll = Math.random();
    let ch = base;
    let tf = '';
    if (roll < 0.22) ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    else if (roll < 0.45) tf = FLIPS[Math.floor(Math.random() * FLIPS.length)];
    else if (roll < 0.52) {
      ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      tf = FLIPS[Math.floor(Math.random() * 2)];
    }
    if (swap && (i === swap[0] || i === swap[1])) ch = r.chars[i === swap[0] ? swap[1] : swap[0]];
    s.textContent = ch;
    s.style.transform = tf;
    s.classList.toggle('is-hot', ch !== base || tf !== '');
  });
}

function start(el: HTMLElement): void {
  if (runs.has(el)) return;
  const orig = el.textContent ?? '';
  if (!orig.trim()) return;
  const chars = [...orig];
  el.setAttribute('aria-label', orig);
  el.classList.add('is-glitching');
  el.innerHTML = '';
  // words stay unbreakable; letters inside them can flip and trade places
  const spans: HTMLSpanElement[] = [];
  let word: HTMLSpanElement | null = null;
  for (const c of chars) {
    const s = document.createElement('span');
    s.className = 'gch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = c;
    spans.push(s);
    if (c === ' ') {
      word = null;
      el.appendChild(document.createTextNode(' '));
      continue;
    }
    if (!word) {
      word = document.createElement('span');
      word.className = 'gw';
      el.appendChild(word);
    }
    word.appendChild(s);
  }
  const r: Run = { el, orig, spans, chars, timer: 0 };
  tick(r);
  r.timer = window.setInterval(() => tick(r), 75);
  runs.set(el, r);
}

function stop(el: HTMLElement, restore = true): void {
  const r = runs.get(el);
  if (!r) return;
  clearInterval(r.timer);
  runs.delete(el);
  el.classList.remove('is-glitching');
  el.removeAttribute('aria-label');
  const probe = r.spans.find((x) => x.isConnected);
  if (restore && el.isConnected && probe && el.contains(probe)) el.textContent = r.orig;
}

export function initGlitchText(): void {
  if (reducedMotion) return;
  const active = new Map<HTMLElement, HTMLElement>(); // trigger → English element
  document.addEventListener('pointerover', (e) => {
    const trig = (e.target as HTMLElement).closest<HTMLElement>(TRIGGERS);
    if (!trig || active.has(trig)) return;
    const en = englishOf(trig);
    if (!en) return;
    active.set(trig, en);
    start(en);
  });
  document.addEventListener('pointerout', (e) => {
    const trig = (e.target as HTMLElement).closest<HTMLElement>(TRIGGERS);
    if (!trig || !active.has(trig)) return;
    const to = e.relatedTarget as Node | null;
    if (to && trig.contains(to)) return;
    const en = active.get(trig)!;
    active.delete(trig);
    stop(en);
  });
  // safety net: if a pointerout was missed (content swapped under the pointer), stop on the next move
  document.addEventListener('pointermove', (e) => {
    if (!active.size) return;
    const over = e.target as Node;
    for (const [trig, en] of [...active]) {
      if (trig.contains(over)) continue;
      active.delete(trig);
      stop(en);
    }
  }, { passive: true });
  // a language switch rewrites the headings itself — just drop the effect
  onLangChange(() => {
    for (const el of [...runs.keys()]) stop(el, false);
    active.clear();
  });
}
