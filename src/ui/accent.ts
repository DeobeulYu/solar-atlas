type AccentListener = (hex: string) => void;
const listeners = new Set<AccentListener>();
let current = '';

/**
 * Sets the page accent. The CSS custom property is registered with @property so the
 * browser interpolates it (≈600ms) — every button, dot and border follows along.
 */
export function setAccent(hex: string): void {
  if (hex === current) return;
  current = hex;
  const root = document.documentElement;
  root.style.setProperty('--accent', hex);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = '#02030A';
  listeners.forEach((fn) => fn(hex));
}

export const getAccent = (): string => current;

export function onAccent(fn: AccentListener): void {
  listeners.add(fn);
}
