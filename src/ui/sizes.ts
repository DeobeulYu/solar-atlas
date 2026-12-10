import { BODY_BY_ID } from '../data/bodies';
import { getLang, onLangChange } from '../i18n';
import { formatNumber } from './format';

const LINEUP = ['sun', 'jupiter', 'saturn', 'uranus', 'neptune', 'earth', 'venus', 'mars', 'ganymede', 'titan', 'mercury', 'moon', 'pluto', 'eris', 'ceres'];

/**
 * Size comparison strip: every body drawn as a painted disc at one scale (Earth = 24 px),
 * in a horizontally draggable row. The Sun is so big that only its limb fits.
 */
export function buildSizes(host: HTMLElement): void {
  const EARTH = 24;
  const earthD = BODY_BY_ID.earth.facts.diameterKm;
  const strip = document.createElement('div');
  strip.className = 'sizes';
  strip.tabIndex = 0;
  strip.setAttribute('role', 'list');
  const render = () => {
    const lang = getLang();
    strip.innerHTML = LINEUP.map((id) => {
      const b = BODY_BY_ID[id];
      const d = (b.facts.diameterKm / earthD) * EARTH;
      const sun = id === 'sun';
      const top = sun ? `--d:${d.toFixed(1)}px;--c:${b.accent};--y:${(-d / 2 + 120).toFixed(0)}px` : `--d:${d.toFixed(1)}px;--c:${b.accent}`;
      return `<div class="sizes__item${sun ? ' sizes__item--sun' : ''}" role="listitem" style="${top}">
        <div class="sizes__disc"></div>
        <p class="sizes__name">${b.name[lang]}</p>
        <p class="sizes__km">${formatNumber(b.facts.diameterKm, 0)} ${lang === 'th' ? 'กม.' : 'km'}</p>
      </div>`;
    }).join('');
  };
  render();
  onLangChange(render);
  host.appendChild(strip);
  // drag to scroll horizontally
  let x0 = 0, s0 = 0, down = false;
  strip.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true;
    x0 = e.clientX;
    s0 = strip.scrollLeft;
    strip.setPointerCapture(e.pointerId);
    strip.classList.add('is-grab');
  });
  strip.addEventListener('pointermove', (e) => {
    if (down) strip.scrollLeft = s0 - (e.clientX - x0);
  });
  const up = () => {
    down = false;
    strip.classList.remove('is-grab');
  };
  strip.addEventListener('pointerup', up);
  strip.addEventListener('pointercancel', up);
}
