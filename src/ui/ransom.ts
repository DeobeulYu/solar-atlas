import { onLangChange } from '../i18n';
import { multiverse } from './multiverse';

/**
 * Punk universe only: chapter titles become ransom-note lettering — every letter is cut
 * from a different scrap of paper (its own colour, typeface, tilt and height) and pasted
 * on. Deterministic per letter, so a title looks the same every time you come back.
 * The real text stays in aria-label; the glitch effect hands the heading back via
 * a `glitch:restored` event, after which it is re-pasted.
 */
const SEL = '.chapter__title';
const LATIN = [
  "'Anton', Impact, sans-serif",
  "'Bangers', Impact, sans-serif",
  "Georgia, 'Times New Roman', serif",
  "'Courier New', ui-monospace, monospace",
  "'Space Grotesk', sans-serif",
  "'Chakra Petch', sans-serif",
];
const LOOKS = 6;

function seed(s: string, i: number): (n: number) => number {
  let h = 2166136261 ^ i;
  for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619);
  return (n: number) => {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) ^ n;
    return ((h >>> 0) % 10000) / 10000;
  };
}

function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return [...new Seg('th', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);
  return [...s];
}

function paste(el: HTMLElement): void {
  if (el.classList.contains('is-glitching') || el.querySelector('.rn')) return;
  const text = el.textContent ?? '';
  if (!text.trim()) return;
  el.dataset.rn = '1';
  el.setAttribute('aria-label', text);
  el.textContent = '';
  let word: HTMLSpanElement | null = null;
  graphemes(text).forEach((g, i) => {
    if (/\s/.test(g)) {
      word = null;
      el.appendChild(document.createTextNode(' '));
      return;
    }
    if (!word) {
      word = document.createElement('span');
      word.className = 'rnw';
      word.setAttribute('aria-hidden', 'true');
      el.appendChild(word);
    }
    const r = seed(text, i);
    const s = document.createElement('span');
    s.className = `rn rn--${Math.floor(r(1) * LOOKS)} rn-cut${Math.floor(r(2) * 3)}`;
    s.textContent = g;
    s.style.setProperty('--r', `${((r(3) - 0.5) * 14).toFixed(1)}deg`);
    s.style.setProperty('--y', `${((r(4) - 0.5) * 0.16).toFixed(3)}em`);
    s.style.setProperty('--s', (0.86 + r(5) * 0.26).toFixed(2));
    if (/[A-Za-z0-9]/.test(g)) s.style.fontFamily = LATIN[Math.floor(r(6) * LATIN.length)];
    word.appendChild(s);
  });
}

function unpaste(el: HTMLElement): void {
  if (!el.dataset.rn) return;
  const text = el.getAttribute('aria-label') ?? el.textContent ?? '';
  delete el.dataset.rn;
  el.removeAttribute('aria-label');
  el.textContent = text;
}

function all(on: boolean): void {
  document.querySelectorAll<HTMLElement>(SEL).forEach((el) => (on ? paste(el) : unpaste(el)));
}

export function initRansom(): void {
  let last = '';
  multiverse.onStyle(() => {
    const on = multiverse.mode === 'punk';
    const key = on ? 'on' : 'off';
    if (key === last) return;
    last = key;
    all(on);
  });
  // i18n rewrote the titles: re-paste the new text
  onLangChange(() => {
    document.querySelectorAll<HTMLElement>(SEL).forEach((el) => delete el.dataset.rn);
    if (multiverse.mode === 'punk') all(true);
  });
  document.addEventListener('glitch:restored', (e) => {
    const el = e.target as HTMLElement;
    if (multiverse.mode !== 'punk' || !el.matches(SEL)) return;
    delete el.dataset.rn;
    paste(el);
  });
}
