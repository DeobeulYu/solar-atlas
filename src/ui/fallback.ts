import { BODIES } from '../data/bodies';
import { getLang, t } from '../i18n';
import { formatNumber, statsFor } from './format';

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Text-only atlas shown when WebGL is unavailable. */
export function renderFallback(host: HTMLElement): void {
  const lang = getLang();
  host.hidden = false;
  host.innerHTML = `<h2 data-i18n="fallback.title">${t('fallback.title')}</h2>
  <p data-i18n="fallback.body">${t('fallback.body')}</p>
  <ul class="fallback__list">${BODIES.map(
    (b) => `<li><h3>${b.name[lang]} <small>${b.name[lang === 'en' ? 'th' : 'en']}</small></h3>
      <p>${b.tagline[lang]}</p>
      <p class="fallback__stats">${statsFor(b)
        .map((s) => `${t(s.key)}: ${formatNumber(s.value, s.decimals)}${s.suffix ?? ''} ${s.unitKey ? t(s.unitKey) : ''}`)
        .join(' · ')}</p>
      <a href="${b.source}" rel="noopener" target="_blank">NASA</a></li>`,
  ).join('')}</ul>`;
}
