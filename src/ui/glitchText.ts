import { getLang, onLangChange } from '../i18n';
import { reducedMotion } from './scroll';

/**
 * Hover a world's name heading → its ENGLISH line plays a "type-shift": letters flip
 * upside-down (vertical only — no sideways mirroring, no swapping places) while their
 * typeface keeps changing — one letter at a time, then the whole word at once, like a
 * timeline-hopping infographic. Leaving restores the exact text.
 * Pairs: card title + alt line, panel title + alt line, side-nav badge.
 */
const TRIGGERS = '.chapter__title, .chapter__alt, .panel__title, .panel__alt, .badge__name';
/** typefaces the letters hop between (self-hosted ones first, then common system faces) */
const FONTS: { f: string; s?: string; w?: number }[] = [
  { f: "'Anton', Impact, sans-serif" },
  { f: "'Bangers', Impact, sans-serif" },
  { f: "'Space Grotesk', sans-serif", w: 700 },
  { f: "'Chakra Petch', sans-serif", w: 700, s: 'italic' },
  { f: "Georgia, 'Times New Roman', serif", w: 700, s: 'italic' },
  { f: "'Courier New', ui-monospace, monospace", w: 700 },
  { f: "'Times New Roman', Times, serif", w: 400 },
  { f: "'Trebuchet MS', 'Segoe UI', sans-serif", w: 800 },
];

interface Run {
  el: HTMLElement;
  orig: string;
  timer: number;
  spans: HTMLSpanElement[];
  chars: string[];
  n: number;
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
  r.n++;
  // every few beats the whole word jumps to one typeface together
  const together = r.n % 6 === 0 ? FONTS[Math.floor(Math.random() * FONTS.length)] : null;
  const punk = document.documentElement.classList.contains('punk');
  r.spans.forEach((s, i) => {
    if (r.chars[i] === ' ') return;
    if (punk) {
      // punk universe: a few letters per beat are re-cut from another scrap, mostly in the
      // world's own colour (accent), never the whole word at once
      if (r.n > 1 && Math.random() > 0.38) return;
      const roll = Math.random();
      const look = roll < 0.42 ? 'acc' : roll < 0.62 ? 'acc-ink' : roll < 0.78 ? '0' : roll < 0.9 ? '4' : '1';
      const font = Math.random() < 0.6 ? FONTS[Math.floor(Math.random() * FONTS.length)] : null;
      s.className = `gch rn rn--${look} rn-cut${Math.floor(Math.random() * 3)}`;
      s.style.fontFamily = font ? font.f : '';
      s.style.fontWeight = font?.w ? String(font.w) : '';
      s.style.fontStyle = font?.s ?? '';
      const tilt = ((Math.random() - 0.5) * 12).toFixed(1);
      s.style.transform = `rotate(${tilt}deg) scaleY(${Math.random() < 0.2 ? -1 : 1})`;
      return;
    }
    if (!together && r.n > 1 && Math.random() > 0.45) return;
    const roll = Math.random();
    const font = together ?? (roll < 0.6 ? FONTS[Math.floor(Math.random() * FONTS.length)] : null);
    const flip = Math.random() < 0.3;
    s.style.fontFamily = font ? font.f : '';
    s.style.fontWeight = font?.w ? String(font.w) : '';
    s.style.fontStyle = font?.s ?? '';
    s.style.transform = flip ? 'scaleY(-1)' : '';
    // only the flipped letters take the world's colour, so the word never turns one flat colour
    s.classList.toggle('is-hot', flip);
  });
}

function start(el: HTMLElement): void {
  if (runs.has(el)) return;
  const orig = el.getAttribute('aria-label') ?? el.textContent ?? '';
  if (!orig.trim()) return;
  delete el.dataset.rn; // a punk ransom title is re-pasted after the effect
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
  // lock each letter's width so changing typefaces never re-wraps the heading
  for (const sp of spans) if (sp.isConnected) sp.style.width = `${sp.getBoundingClientRect().width}px`;
  const r: Run = { el, orig, spans, chars, timer: 0, n: 0 };
  tick(r);
  // a calmer beat: ~6.5 changes a second (5 in the punk universe)
  r.timer = window.setInterval(() => tick(r), document.documentElement.classList.contains('punk') ? 200 : 150);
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
  if (restore && el.isConnected && probe && el.contains(probe)) {
    el.textContent = r.orig;
    el.dispatchEvent(new CustomEvent('glitch:restored', { bubbles: true }));
  }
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
