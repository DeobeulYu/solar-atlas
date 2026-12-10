import { BODY_BY_ID, type L10n, type Lang } from '../data/bodies';
import { FEATURES, surfaceZone, type FeatureKind, type SurfaceFeature } from '../data/features';
import { compositionFor } from '../data/composition';
import { KIND_LABEL, surfaceType, type Place } from './geo';
import type { IconName, InfoRow, PickInfo } from '../ui/Popup';
import { statsFor, formatNumber } from '../ui/format';
import { t } from '../i18n';

const nf = new Intl.NumberFormat('en-US');
const both = (s: string): L10n => ({ en: s, th: s });
const L = (en: string, th: string): L10n => ({ en, th });

function km2(n: number): L10n {
  const v = n >= 1e6 ? `${(n / 1e6).toFixed(2)}` : nf.format(Math.round(n));
  return n >= 1e6 ? L(`${v} million km²`, `${v} ล้าน ตร.กม.`) : L(`${v} km²`, `${v} ตร.กม.`);
}
function people(n: number): L10n {
  if (n >= 1e9) return L(`${(n / 1e9).toFixed(2)} billion`, `${(n / 1e9).toFixed(2)} พันล้านคน`);
  if (n >= 1e6) return L(`${(n / 1e6).toFixed(1)} million`, `${(n / 1e6).toFixed(1)} ล้านคน`);
  return L(nf.format(n), `${nf.format(n)} คน`);
}

const CONTINENT_TH: Record<string, string> = {
  Asia: 'เอเชีย',
  Africa: 'แอฟริกา',
  Europe: 'ยุโรป',
  'North America': 'อเมริกาเหนือ',
  'South America': 'อเมริกาใต้',
  Oceania: 'โอเชียเนีย',
  Antarctica: 'แอนตาร์กติกา',
  'Seven seas (open ocean)': 'หมู่เกาะกลางมหาสมุทร',
};

const ICON_BY_KIND: Record<string, IconName> = {
  country: 'country',
  lake: 'lake',
  river: 'river',
  mountain: 'mountain',
  desert: 'desert',
  ocean: 'ocean',
  sea: 'ocean',
  gulf: 'ocean',
  bay: 'ocean',
  strait: 'ocean',
  channel: 'ocean',
  sound: 'ocean',
  estuary: 'river',
  reef: 'ocean',
};

const ROW = {
  capital: L('Capital', 'เมืองหลวง'),
  population: L('Population', 'ประชากร'),
  area: L('Area', 'พื้นที่'),
  continent: L('Continent', 'ทวีป'),
  location: L('Location', 'ที่ตั้ง'),
  region: L('Region', 'ภูมิภาค'),
  size: L('Size', 'ขนาด'),
  coords: L('Coordinates', 'พิกัด'),
  body: L('World', 'ดาว'),
  surface: L('Surface', 'พื้นผิว'),
};

function coords(lat: number, lon: number): L10n {
  const s = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
  const th = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'เหนือ' : 'ใต้'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'ตะวันออก' : 'ตะวันตก'}`;
  return L(s, th);
}

export function earthInfo(p: Place, lat: number, lon: number): PickInfo {
  const rows: InfoRow[] = [];
  if (p.country) {
    const c = p.country;
    if (c.cap) rows.push({ label: ROW.capital, value: L(c.cap, c.capTh ?? c.cap) });
    if (c.pop) rows.push({ label: ROW.population, value: people(c.pop) });
    if (c.area) rows.push({ label: ROW.area, value: km2(c.area) });
    rows.push({ label: ROW.continent, value: L(c.cont, CONTINENT_TH[c.cont] ?? c.cont) });
  } else {
    if (p.areaKm2 && p.kind !== 'river') rows.push({ label: ROW.area, value: km2(p.areaKm2) });
    if (p.within) rows.push({ label: ROW.location, value: p.within });
    else if (p.feature.properties && 'reg' in p.feature.properties && (p.feature.properties as { reg?: string }).reg) {
      const reg = (p.feature.properties as { reg: string }).reg;
      rows.push({ label: ROW.region, value: L(reg, CONTINENT_TH[reg] ?? reg) });
    }
  }
  rows.push({ label: ROW.coords, value: coords(lat, lon) });
  return {
    uid: `earth:${p.uid}`,
    bodyId: 'earth',
    icon: ICON_BY_KIND[p.kind] ?? 'land',
    kind: KIND_LABEL[p.kind] ?? both(p.kind),
    name: p.name,
    surface: surfaceType(p.kind),
    rows,
    fact: p.fact,
  };
}

const FEATURE_KIND: Record<FeatureKind, L10n> = {
  crater: L('Impact crater', 'หลุมอุกกาบาต'),
  mare: L('Mare (lava plain)', 'ทะเลลาวา (มาเร)'),
  basin: L('Impact basin', 'แอ่งอุกกาบาต'),
  volcano: L('Volcano', 'ภูเขาไฟ'),
  canyon: L('Canyon / rift', 'หุบเหว / รอยแยก'),
  highland: L('Highland', 'ที่ราบสูง'),
  plain: L('Plain', 'ที่ราบ'),
  storm: L('Storm', 'พายุ'),
  cap: L('Polar ice cap', 'แผ่นน้ำแข็งขั้วโลก'),
  landing: L('Landing site', 'จุดลงจอด'),
  chaos: L('Chaos terrain', 'ภูมิประเทศแตกกระจาย'),
  sea: L('Hydrocarbon sea', 'ทะเลไฮโดรคาร์บอน'),
  dunes: L('Dune field', 'ทุ่งเนินทราย'),
  region: L('Region', 'บริเวณ'),
};
const FEATURE_ICON: Record<FeatureKind, IconName> = {
  crater: 'crater',
  mare: 'region',
  basin: 'crater',
  volcano: 'volcano',
  canyon: 'mountain',
  highland: 'mountain',
  plain: 'land',
  storm: 'storm',
  cap: 'ice',
  landing: 'landing',
  chaos: 'ice',
  sea: 'ocean',
  dunes: 'desert',
  region: 'region',
};

function angularDist(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const c = Math.sin(lat1 * r) * Math.sin(lat2 * r) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon1 - lon2) * r);
  return Math.acos(Math.min(1, Math.max(-1, c))) / r;
}

/** Find the named feature under (lat, lon), honouring elongated features. */
export function featureAt(bodyId: string, lat: number, lon: number): SurfaceFeature | null {
  let best: SurfaceFeature | null = null;
  let bestScore = Infinity;
  for (const f of FEATURES[bodyId] ?? []) {
    let score: number;
    if (f.kind === 'cap') {
      score = f.lat > 0 ? (90 - lat) / f.r : (lat + 90) / f.r;
    } else {
      const dLat = lat - f.lat;
      let dLon = ((lon - f.lon + 540) % 360) - 180;
      dLon *= Math.cos((lat * Math.PI) / 180);
      const rx = f.rx ?? f.r;
      score = f.rx ? Math.hypot(dLon / rx, dLat / f.r) : angularDist(lat, lon, f.lat, f.lon) / f.r;
    }
    // small features get a minimum tap tolerance
    const tol = Math.max(1, 2.5 / Math.max(f.r, 0.5));
    if (score < Math.min(1.15, tol) && score < bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return best;
}

export function featureInfo(bodyId: string, lat: number, lon: number): PickInfo {
  const body = BODY_BY_ID[bodyId];
  const f = featureAt(bodyId, lat, lon);
  if (f) {
    const rows: InfoRow[] = [{ label: ROW.body, value: body.name }];
    if (f.size) rows.push({ label: ROW.size, value: f.size });
    rows.push({ label: ROW.coords, value: coords(f.lat, f.lon) });
    return { uid: `${bodyId}:${f.id}`, bodyId, icon: FEATURE_ICON[f.kind], kind: FEATURE_KIND[f.kind], name: f.name, rows, fact: f.fact };
  }
  const z = surfaceZone(bodyId, lat, lon);
  return {
    uid: `${bodyId}:zone:${z.name[0]}`,
    bodyId,
    icon: 'land',
    kind: L('Surface', 'พื้นผิว'),
    name: L(z.name[0], z.name[1]),
    rows: [
      { label: ROW.body, value: body.name },
      { label: ROW.coords, value: coords(lat, lon) },
    ],
    fact: L(z.fact[0], z.fact[1]),
  };
}

const KIND_OF_BODY: Record<string, L10n> = {
  star: L('Star', 'ดาวฤกษ์'),
  planet: L('Planet', 'ดาวเคราะห์'),
  moon: L('Moon', 'ดวงจันทร์บริวาร'),
  dwarf: L('Dwarf planet', 'ดาวเคราะห์แคระ'),
  comet: L('Comet', 'ดาวหาง'),
  asteroid: L('Asteroid', 'ดาวเคราะห์น้อย'),
};

/** Whole-body card: key stats + what it is made of (interior layers). */
export function bodyInfo(bodyId: string): PickInfo {
  const b = BODY_BY_ID[bodyId];
  const rows: InfoRow[] = statsFor(b).map((s) => {
    const val = `${formatNumber(s.value, s.decimals)}${s.suffix ?? ''}`;
    return { label: L(t(s.key, 'en'), t(s.key, 'th')), value: L(`${val} ${s.unitKey ? t(s.unitKey, 'en') : ''}`.trim(), `${val} ${s.unitKey ? t(s.unitKey, 'th') : ''}`.trim()) };
  });
  rows.push({ label: L('Atmosphere', 'บรรยากาศ'), value: b.facts.atmosphere });
  return {
    uid: `body:${bodyId}`,
    bodyId,
    icon: 'planet',
    kind: KIND_OF_BODY[b.kind],
    name: b.name,
    rows,
    fact: b.tagline,
    extra: (lang: Lang) => compositionHtml(bodyId, lang),
  };
}

export function compositionHtml(bodyId: string, lang: Lang): string {
  const comp = compositionFor(bodyId);
  return `<div class="layers">
    <p class="layers__title">${lang === 'th' ? 'ข้างในทำจากอะไร' : 'What it’s made of'}</p>
    <p class="layers__summary">${comp.summary[lang]}</p>
    <ol class="layers__list">${[...comp.layers]
      .reverse()
      .map(
        (l, i, arr) =>
          `<li data-layer="${arr.length - 1 - i}" style="--c:${l.color}"><span class="layers__swatch"></span><span><b>${l.name[lang]}</b><small>${l.stuff[lang]}</small></span></li>`,
      )
      .join('')}</ol>
    <p class="layers__src">${lang === 'th' ? 'ที่มา: NASA Science' : 'Source: NASA Science'}</p>
  </div>`;
}
