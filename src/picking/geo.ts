import { feature } from 'topojson-client';
import { geoArea, geoBounds, geoContains, type GeoPermissibleObjects } from 'd3-geo';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, Geometry, MultiLineString, LineString, Position } from 'geojson';
import facts from '../data/geoFacts.json';
import type { L10n, Lang } from '../data/bodies';

export type RegionKind =
  | 'country'
  | 'lake'
  | 'river'
  | 'mountain'
  | 'desert'
  | 'plateau'
  | 'basin'
  | 'plain'
  | 'tundra'
  | 'valley'
  | 'wetland'
  | 'delta'
  | 'ocean'
  | 'sea'
  | 'gulf'
  | 'bay'
  | 'strait'
  | 'channel'
  | 'reef'
  | 'sound'
  | 'estuary';

interface BaseProps {
  n: string;
  th: string | null;
  key?: string;
  k?: string;
}
export interface CountryProps extends BaseProps {
  cont: string;
  sub: string;
  pop: number | null;
  area: number | null;
  cap: string | null;
  capTh: string | null;
}

type F<P> = Feature<Geometry, P> & { bbox: [number, number, number, number]; uid: string };

export interface EarthGeo {
  countries: F<CountryProps>[];
  lakes: F<BaseProps>[];
  rivers: F<BaseProps>[];
  regions: F<BaseProps>[];
  marine: F<BaseProps>[];
}

/** A resolved place on Earth, ready for the popup/panel. */
export interface Place {
  uid: string;
  kind: RegionKind;
  name: L10n;
  feature: Feature<Geometry, BaseProps>;
  /** country only */
  country?: CountryProps;
  /** km² for polygons */
  areaKm2?: number;
  /** containing country (for lakes/rivers/regions) */
  within?: L10n;
  fact?: L10n;
}

const EARTH_R = 6371;
let cache: Promise<EarthGeo> | null = null;

export function loadEarthGeo(): Promise<EarthGeo> {
  if (cache) return cache;
  cache = fetch(new URL('geo/earth.topo.json', document.baseURI).href)
    .then((r) => {
      if (!r.ok) throw new Error(`earth geo ${r.status}`);
      return r.json() as Promise<Topology>;
    })
    .then((topo) => {
      const layer = <P>(name: string): F<P>[] =>
        ((feature(topo, topo.objects[name] as GeometryCollection) as unknown as { features: Feature<Geometry, P>[] }).features).map((f, i) => {
          // a few polygons come out of simplification wound the wrong way (= "the whole globe
          // except this shape"); flip their rings back so geoContains and painting behave
          const g = f.geometry as Geometry;
          const fix = (poly: Position[][]) => {
            if (geoArea({ type: 'Polygon', coordinates: poly }) > 2 * Math.PI) poly.forEach((r) => r.reverse());
          };
          if (g.type === 'Polygon') fix(g.coordinates);
          else if (g.type === 'MultiPolygon') g.coordinates.forEach(fix);
          const b = geoBounds(f as GeoPermissibleObjects);
          return Object.assign(f, { bbox: [b[0][0], b[0][1], b[1][0], b[1][1]] as [number, number, number, number], uid: `${name}:${i}` });
        });
      return {
        countries: layer<CountryProps>('countries'),
        lakes: layer<BaseProps>('lakes'),
        rivers: layer<BaseProps>('rivers'),
        regions: layer<BaseProps>('regions'),
        marine: layer<BaseProps>('marine'),
      };
    });
  return cache;
}

function inBox(b: [number, number, number, number], lon: number, lat: number, pad = 0): boolean {
  if (lat < b[1] - pad || lat > b[3] + pad) return false;
  if (b[0] <= b[2]) return lon >= b[0] - pad && lon <= b[2] + pad;
  return lon >= b[0] - pad || lon <= b[2] + pad; // crosses the antimeridian
}

/** Distance in degrees (approx, cos-lat corrected) from a point to a line feature. */
function distToLine(g: LineString | MultiLineString, lon: number, lat: number): number {
  const lines = g.type === 'LineString' ? [g.coordinates] : g.coordinates;
  const k = Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const ax = line[i - 1][0] * k, ay = line[i - 1][1];
      const bx = line[i][0] * k, by = line[i][1];
      const px = lon * k, py = lat;
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d < best) best = d;
    }
  }
  return best;
}

const TYPE_TH: Record<string, string> = {
  lake: 'ทะเลสาบ',
  river: 'แม่น้ำ',
  mountain: 'เทือกเขา',
  desert: 'ทะเลทราย',
  plateau: 'ที่ราบสูง',
  basin: 'แอ่ง',
  plain: 'ที่ราบ',
  tundra: 'ทุนดรา',
  valley: 'หุบเขา',
  wetland: 'พื้นที่ชุ่มน้ำ',
  delta: 'สามเหลี่ยมปากแม่น้ำ',
  ocean: 'มหาสมุทร',
  sea: 'ทะเล',
  gulf: 'อ่าว',
  bay: 'อ่าว',
  strait: 'ช่องแคบ',
  channel: 'ช่องแคบ',
  reef: 'แนวปะการัง',
  sound: 'ช่องแคบ',
  river_mouth: 'ปากแม่น้ำ',
};

function thaiName(p: BaseProps, kind: string): string {
  if (p.th) return p.th;
  return `${TYPE_TH[kind] ?? ''} ${p.n}`.trim();
}

const FACTS = facts as unknown as Record<string, L10n>;
const factFor = (p: BaseProps): L10n | undefined => FACTS[(p.key ?? p.n).toLowerCase()];

function areaKm2(f: Feature): number {
  return geoArea(f as GeoPermissibleObjects) * EARTH_R * EARTH_R;
}

function countryAt(geo: EarthGeo, lon: number, lat: number): F<CountryProps> | undefined {
  return geo.countries.find((c) => inBox(c.bbox, lon, lat) && geoContains(c as GeoPermissibleObjects, [lon, lat]));
}

function countryName(c: F<CountryProps> | undefined): L10n | undefined {
  return c ? { en: c.properties.n, th: c.properties.th ?? c.properties.n } : undefined;
}

/**
 * Identify what is at (lat, lon). Priority: lakes & rivers → mountains, deserts and other
 * landforms → countries → oceans & seas. `riverTolerance` (deg) widens river hits for touch.
 */
export function identify(geo: EarthGeo, lat: number, lon: number, riverTolerance = 0.7): Place {
  const pt: [number, number] = [lon, lat];

  for (const l of geo.lakes) {
    if (inBox(l.bbox, lon, lat) && geoContains(l as GeoPermissibleObjects, pt)) {
      return { uid: l.uid, kind: 'lake', name: { en: l.properties.n, th: thaiName(l.properties, 'lake') }, feature: l, areaKm2: areaKm2(l), within: countryName(countryAt(geo, lon, lat)), fact: factFor(l.properties) };
    }
  }
  let bestRiver: F<BaseProps> | null = null;
  let bestD = riverTolerance;
  for (const r of geo.rivers) {
    if (!inBox(r.bbox, lon, lat, riverTolerance)) continue;
    const d = distToLine(r.geometry as LineString | MultiLineString, lon, lat);
    if (d < bestD) {
      bestD = d;
      bestRiver = r;
    }
  }
  if (bestRiver) {
    // merge every segment of the same river for the outline & facts
    const same = geo.rivers.filter((r) => r.properties.n === bestRiver!.properties.n);
    const merged: Feature<MultiLineString, BaseProps> = {
      type: 'Feature',
      properties: bestRiver.properties,
      geometry: {
        type: 'MultiLineString',
        coordinates: same.flatMap((r) => (r.geometry.type === 'LineString' ? [r.geometry.coordinates] : (r.geometry as MultiLineString).coordinates)),
      },
    };
    return { uid: `river:${bestRiver.properties.n}`, kind: 'river', name: { en: bestRiver.properties.n, th: thaiName(bestRiver.properties, 'river') }, feature: merged, within: countryName(countryAt(geo, lon, lat)), fact: factFor(bestRiver.properties) };
  }
  // smaller landforms win over large ones (e.g. Khorat Plateau over a big plain)
  const regionHits = geo.regions.filter((r) => inBox(r.bbox, lon, lat) && geoContains(r as GeoPermissibleObjects, pt));
  if (regionHits.length) {
    regionHits.sort((a, b) => areaKm2(a) - areaKm2(b));
    const r = regionHits[0];
    const k = (r.properties.k ?? 'plain') as RegionKind;
    return { uid: r.uid, kind: k, name: { en: r.properties.n, th: thaiName(r.properties, k) }, feature: r, areaKm2: areaKm2(r), within: countryName(countryAt(geo, lon, lat)), fact: factFor(r.properties) };
  }
  const c = countryAt(geo, lon, lat);
  if (c) {
    return { uid: c.uid, kind: 'country', name: { en: c.properties.n, th: c.properties.th ?? c.properties.n }, feature: c, country: c.properties, areaKm2: c.properties.area ?? areaKm2(c) };
  }
  const marineHits = geo.marine.filter((m) => inBox(m.bbox, lon, lat) && geoContains(m as GeoPermissibleObjects, pt));
  if (marineHits.length) {
    marineHits.sort((a, b) => areaKm2(a) - areaKm2(b));
    const m = marineHits[0];
    const raw = m.properties.k ?? 'sea';
    const k = (raw === 'river' ? 'estuary' : raw) as RegionKind;
    return { uid: m.uid, kind: k, name: { en: m.properties.n, th: thaiName(m.properties, raw === 'river' ? 'river_mouth' : raw) }, feature: m, areaKm2: areaKm2(m), fact: factFor(m.properties) };
  }
  return {
    uid: 'open-ocean',
    kind: 'ocean',
    name: { en: 'Open ocean', th: 'มหาสมุทรเปิด' },
    feature: { type: 'Feature', properties: { n: 'Open ocean', th: 'มหาสมุทรเปิด' }, geometry: { type: 'Point', coordinates: pt } },
  };
}

export const KIND_LABEL: Record<string, L10n> = {
  country: { en: 'Country', th: 'ประเทศ' },
  lake: { en: 'Lake', th: 'ทะเลสาบ' },
  river: { en: 'River', th: 'แม่น้ำ' },
  mountain: { en: 'Mountain range', th: 'เทือกเขา' },
  desert: { en: 'Desert', th: 'ทะเลทราย' },
  plateau: { en: 'Plateau', th: 'ที่ราบสูง' },
  basin: { en: 'Basin', th: 'แอ่ง' },
  plain: { en: 'Plain', th: 'ที่ราบ' },
  tundra: { en: 'Tundra', th: 'ทุนดรา' },
  valley: { en: 'Valley', th: 'หุบเขา' },
  wetland: { en: 'Wetland', th: 'พื้นที่ชุ่มน้ำ' },
  delta: { en: 'River delta', th: 'สามเหลี่ยมปากแม่น้ำ' },
  ocean: { en: 'Ocean', th: 'มหาสมุทร' },
  sea: { en: 'Sea', th: 'ทะเล' },
  gulf: { en: 'Gulf', th: 'อ่าว' },
  bay: { en: 'Bay', th: 'อ่าว' },
  strait: { en: 'Strait', th: 'ช่องแคบ' },
  channel: { en: 'Channel', th: 'ช่องแคบ' },
  reef: { en: 'Reef', th: 'แนวปะการัง' },
  sound: { en: 'Sound', th: 'ช่องแคบ' },
  estuary: { en: 'Estuary', th: 'ปากแม่น้ำ' },
};

/** Land / water / mountain summary line — what the visitor asked for first. */
export function surfaceType(kind: string): L10n {
  if (['ocean', 'sea', 'gulf', 'bay', 'strait', 'channel', 'sound', 'estuary'].includes(kind)) return { en: 'Water · salt sea', th: 'ผืนน้ำ · ทะเล' };
  if (kind === 'lake' || kind === 'river') return { en: 'Water · fresh water', th: 'ผืนน้ำ · น้ำจืด' };
  if (kind === 'reef') return { en: 'Water · coral reef', th: 'ผืนน้ำ · แนวปะการัง' };
  if (kind === 'mountain') return { en: 'Land · mountains', th: 'ผืนดิน · ภูเขา' };
  if (kind === 'desert') return { en: 'Land · desert', th: 'ผืนดิน · ทะเลทราย' };
  if (kind === 'plateau') return { en: 'Land · highland', th: 'ผืนดิน · ที่สูง' };
  return { en: 'Land', th: 'ผืนดิน' };
}

export const pick = (l: L10n, lang: Lang) => l[lang];
