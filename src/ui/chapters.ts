import { BODY_BY_ID, CHAPTERS, type Chapter } from '../data/bodies';
import { compositionFor } from '../data/composition';
import { getLang, onLangChange } from '../i18n';
import { formatNumber, statsFor } from './format';

const pad = (n: number) => String(n).padStart(2, '0');

/** Body whose interior / surface a chapter is about (none for overview & sizes). */
export const CHAPTER_BODY: Record<string, string | undefined> = {
  sun: 'sun', mercury: 'mercury', venus: 'venus', earth: 'earth', moon: 'moon', mars: 'mars', belt: 'ceres',
  jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune', kuiper: 'pluto', comet: 'halley',
};

function chapterTitleKey(c: Chapter): string {
  return c.bodyId ? `body.${c.bodyId}.name` : c.labelKey!;
}
function chapterTaglineKey(c: Chapter): string {
  return c.bodyId ? `body.${c.bodyId}.tagline` : `${c.labelKey}.tagline`;
}

function statsHtml(bodyId: string): string {
  const body = BODY_BY_ID[bodyId];
  return `<dl class="stats">${statsFor(body)
    .map(
      (s) => `<div class="stat">
        <dt data-i18n="${s.key}"></dt>
        <dd><span class="stat__num" data-value="${s.value}" data-decimals="${s.decimals}">${formatNumber(s.value, s.decimals)}</span>${
          s.suffix ? `<span class="stat__unit">${s.suffix}</span>` : ''
        }${s.unitKey ? ` <span class="stat__unit" data-i18n="${s.unitKey}"></span>` : ''}</dd>
      </div>`,
    )
    .join('')}</dl>`;
}

function actionsHtml(c: Chapter): string {
  const body = CHAPTER_BODY[c.id];
  if (c.id === 'overview') return `<p class="hint"><span class="hint__dot" aria-hidden="true"></span><span data-i18n="hint.overview"></span></p>`;
  if (!body) return '';
  const hintKey = c.id === 'earth' ? 'hint.earth' : c.id === 'sun' ? 'hint.sun' : 'hint.body';
  return `<p class="hint"><span class="hint__dot" aria-hidden="true"></span><span data-i18n="${hintKey}"></span></p>
    ${c.id === 'sun' ? '' : sourceHtml(body)}
    <div class="actions">
      <button type="button" class="btn btn--inside" data-inside="${body}"><span data-i18n="btn.inside"></span></button>
      <button type="button" class="btn btn--ghost" data-explore="${c.id}"><span data-i18n="btn.explore"></span></button>
    </div>`;
}

function sourceHtml(bodyId: string): string {
  const b = BODY_BY_ID[bodyId];
  return b ? `<p class="card__src"><span data-i18n="src.label"></span> <a href="${b.source}" target="_blank" rel="noopener">NASA</a> · <a href="https://science.nasa.gov/solar-system/" target="_blank" rel="noopener">NASA Science</a></p>` : '';
}

/** Small corner badge shown while the planet has the screen to itself. */
function badgeHtml(c: Chapter, n: string): string {
  const body = CHAPTER_BODY[c.id];
  return `<div class="badge" aria-hidden="true">
    <span class="badge__num">${n}</span>
    <span class="badge__text">
      <span class="badge__group" data-i18n="${c.groupKey}"></span>
      <span class="badge__name" data-i18n="${chapterTitleKey(c)}"></span>
      <span class="badge__hint"><i aria-hidden="true">↓</i> <span data-i18n="${body ? 'hint.scroll' : 'hint.scrollPlain'}"></span></span>
    </span>
    ${body ? `<button type="button" class="btn btn--small" data-info="${body}" tabindex="-1"><span data-i18n="btn.info"></span></button>` : ''}
  </div>`;
}

/** "What it's made of" one-liner under the tagline. */
function compHtml(c: Chapter): string {
  const body = CHAPTER_BODY[c.id];
  return body && body !== 'halley' ? `<p class="chapter__comp"><b data-i18n="comp.label"></b> <span data-comp="${body}"></span></p>` : '';
}

/** Build every chapter section after the hero — the orbit-map hero lives in index.html. */
export function buildChapters(main: HTMLElement): void {
  const html = CHAPTERS.slice(1)
    .map((c, i) => {
      const n = pad(i + 2);
      const side = i % 2 === 0 ? 'left' : 'right';
      return `<section class="chapter chapter--${side}" id="${c.id}" data-chapter="${c.id}" aria-labelledby="h-${c.id}">
        ${badgeHtml(c, n)}
        <div class="chapter__inner">
          <div class="caption">
            <span class="dim-tag" aria-hidden="true"><b>DIM-${n}</b><span data-i18n="card.dim"></span><i></i></span>
            <p class="eyebrow"><span class="eyebrow__num">${n}</span><span data-i18n="${c.groupKey}"></span></p>
            <h2 class="chapter__title" id="h-${c.id}" data-i18n="${chapterTitleKey(c)}"></h2>
            <p class="chapter__alt" data-i18n-alt="${chapterTitleKey(c)}" aria-hidden="true"></p>
            <p class="chapter__tagline" data-i18n="${chapterTaglineKey(c)}"></p>
            ${compHtml(c)}
            ${c.bodyId ? statsHtml(c.bodyId) : ''}
            ${actionsHtml(c)}
          </div>
          ${c.id === 'sizes' ? '<div class="sizes-host"></div>' : ''}
        </div>
      </section>`;
    })
    .join('');
  main.insertAdjacentHTML('beforeend', html);
  // the hero (orbit map) gets the overview hint
  const hero = document.querySelector('#overview .hero__inner');
  hero?.insertAdjacentHTML('beforeend', actionsHtml(CHAPTERS[0]));

  const fill = () => {
    const lang = getLang();
    document.querySelectorAll<HTMLElement>('[data-comp]').forEach((el) => (el.textContent = compositionFor(el.dataset.comp!).summary[lang]));
  };
  fill();
  onLangChange(fill);
}
