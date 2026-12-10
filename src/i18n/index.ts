import en from './en.json';
import th from './th.json';
import { BODY_BY_ID, type Lang } from '../data/bodies';

const DICTS: Record<Lang, Record<string, string>> = { en, th };
const STORAGE_KEY = 'solar-atlas.lang';

type Listener = (lang: Lang) => void;
const listeners = new Set<Listener>();

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'th') return saved;
  } catch {
    /* storage blocked */
  }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return langs.some((l) => l?.toLowerCase().startsWith('th')) ? 'th' : 'en';
}

let current: Lang = detect();

export const getLang = (): Lang => current;
export const otherLang = (l: Lang = current): Lang => (l === 'en' ? 'th' : 'en');

/**
 * Translate a key. `body.<id>.name` / `body.<id>.tagline` resolve from the body data,
 * so names live in one place.
 */
export function t(key: string, lang: Lang = current): string {
  if (key.startsWith('body.')) {
    const [, id, field] = key.split('.');
    const body = BODY_BY_ID[id];
    if (body && (field === 'name' || field === 'tagline')) return body[field][lang];
  }
  return DICTS[lang][key] ?? DICTS.en[key] ?? key;
}

/** Apply translations to every element carrying data-i18n / data-i18n-aria / data-i18n-alt (other-language). */
export function applyI18n(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n!);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-alt]').forEach((el) => {
    el.textContent = t(el.dataset.i18nAlt!, otherLang());
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria!));
  });
  document.documentElement.lang = current;
  document.title = `${t('site.title')} — ${t('site.kicker')}`;
}

/** Switch language with a quick text crossfade. */
export function setLang(lang: Lang, animate = true): void {
  if (lang === current && animate) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!animate || reduce) {
    applyI18n();
    listeners.forEach((fn) => fn(lang));
    return;
  }
  const body = document.body;
  body.classList.add('i18n-out');
  window.setTimeout(() => {
    applyI18n();
    listeners.forEach((fn) => fn(lang));
    body.classList.remove('i18n-out');
  }, 180);
}

export function onLangChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
