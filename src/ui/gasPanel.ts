import { BODY_BY_ID, type Lang } from '../data/bodies';
import { CLOUDS, parseGases } from '../data/gases';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Dialog content: every gas in a world's atmosphere (what it is, what it does there) + cloud layers. */
export function gasHtml(bodyId: string, lang: Lang): string {
  const b = BODY_BY_ID[bodyId];
  const th = lang === 'th';
  const gases = parseGases(b.facts.atmosphere.en);
  const clouds = CLOUDS[bodyId] ?? [];
  const withPct = gases.filter((g) => g.pct);
  const bar = withPct.length
    ? `<div class="gasbar" role="img" aria-label="${esc(b.facts.atmosphere[lang])}">${withPct
        .map((g) => `<span style="--c:${g.gas.color};flex:${Math.max(1.5, parseFloat(g.pct!))}"><b>${g.gas.formula}</b> ${g.pct}%</span>`)
        .join('')}</div>`
    : '';
  return `
    <p class="modal__kind">${th ? 'บรรยากาศ · แก๊สมีอะไรบ้าง' : 'Atmosphere · what the gases are'}</p>
    <h3 class="modal__title" id="modal-title"><span>${esc(b.name[lang])}</span></h3>
    <p class="modal__alt">${esc(b.facts.atmosphere[lang])}</p>
    ${bar}
    ${
      gases.length
        ? `<ul class="gases">${gases
            .map(
              ({ gas, pct }) => `<li style="--c:${gas.color}">
          <span class="gases__f">${gas.formula}</span>
          <div><b>${esc(gas.name[lang])}${pct ? ` <em>${pct}%</em>` : ''}</b>
          <p>${esc(gas.what[lang])}</p>${gas.on?.[bodyId] ? `<p class="gases__here"><strong>${th ? `บน${b.name.th}:` : `On ${b.name.en}:`}</strong> ${esc(gas.on[bodyId][lang])}</p>` : ''}</div>
        </li>`,
            )
            .join('')}</ul>`
        : `<p class="modal__lead">${th ? 'แทบไม่มีบรรยากาศ แก๊สส่วนใหญ่หลุดออกสู่อวกาศหรือแข็งตัวอยู่บนพื้นผิว' : 'Almost no atmosphere — gas escapes to space or freezes onto the surface.'}</p>`
    }
    ${
      clouds.length
        ? `<p class="colour__title">${th ? 'ชั้นเมฆ / หมอก (บนลงล่าง)' : 'Cloud & haze layers (top → deep)'}</p>
      <ol class="clouds">${clouds.map((c) => `<li style="--c:${c.color}"><b>${esc(c.name[lang])}</b><span>${esc(c.what[lang])}</span></li>`).join('')}</ol>`
        : ''
    }
    <p class="colour__note">${th ? 'ที่มา: NASA Science, NASA Planetary Fact Sheet' : 'Sources: NASA Science, NASA Planetary Fact Sheet'}</p>`;
}
