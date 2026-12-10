/**
 * Build public/geo/earth.topo.json from Natural Earth 1:50m GeoJSON.
 * Usage: node scripts/build-geo.mjs <dir-with-ne_50m_*.geojson>
 * Keeps only the properties the picker needs, adds Thai names
 * (i18n-iso-countries for countries, src/data/names.th.json for the rest).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { topology } from 'topojson-server';
import { presimplify, simplify, quantile } from 'topojson-simplify';
import { quantize } from 'topojson-client';

const require = createRequire(import.meta.url);
const iso = require('i18n-iso-countries');
iso.registerLocale(require('i18n-iso-countries/langs/th.json'));
const worldCountries = require('world-countries');
const byCca3 = Object.fromEntries(worldCountries.map((c) => [c.cca3, c]));

const dir = process.argv[2];
if (!dir) throw new Error('pass the folder holding ne_50m_*.geojson');
const names = JSON.parse(fs.readFileSync('src/data/names.th.json', 'utf8'));
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, `${f}.geojson`), 'utf8'));
const lower = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k.toLowerCase(), v]));
const title = (s) =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s\-(’'])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s;
const ABBR = [[/\bRa\.$/, 'Range'], [/\bMts\.$/, 'Mountains'], [/\bPlat\.$/, 'Plateau'], [/^Cord\. /, 'Cordillera '], [/^L\. /, 'Lake '], [/\bL\.$/, 'Lake'], [/\s{2,}/g, ' ']];
const expand = (s) => ABBR.reduce((a, [re, to]) => a.replace(re, to), title(s));
const r1 = (n) => Math.round(n);
const EXTRA_TH = { Somaliland: 'โซมาลีแลนด์', Kosovo: 'โคโซโว', 'Turkish Republic of Northern Cyprus': 'ไซปรัสเหนือ', 'Siachen Glacier': 'ธารน้ำแข็งเซียเชน' };

// --- countries
const countries = read('ne_50m_admin_0_countries').features.map((f) => {
  const p = lower(f.properties);
  let code = [p.iso_a3, p.iso_a3_eh, p.adm0_a3].find((c) => c && c !== '-99');
  const wc = byCca3[code];
  const capEn = wc?.capital?.[0] ?? null;
  return {
    type: 'Feature',
    geometry: f.geometry,
    properties: {
      n: p.name_en || p.name,
      th: iso.getName(code, 'th') || EXTRA_TH[p.name_en || p.name] || null,
      cont: p.continent,
      sub: p.subregion,
      pop: p.pop_est ? r1(p.pop_est) : null,
      area: wc?.area ? r1(wc.area) : null,
      cap: capEn,
      capTh: capEn ? names.capitals[capEn] ?? null : null,
    },
  };
});
const missingTh = countries.filter((c) => !c.properties.th).map((c) => c.properties.n);
console.log('countries', countries.length, 'without Thai name:', missingTh.join(', ') || 'none');

// --- lakes (major)
const lakes = read('ne_50m_lakes').features
  .map((f) => ({ f, p: lower(f.properties) }))
  .filter(({ p }) => p.name && p.scalerank <= 2)
  .map(({ f, p }) => ({ type: 'Feature', geometry: f.geometry, properties: { n: expand(p.name), th: names.lakes[p.name.toLowerCase()] ?? null, k: 'lake' } }));

// --- rivers (major centre-lines)
const rivers = read('ne_50m_rivers_lake_centerlines').features
  .map((f) => ({ f, p: lower(f.properties) }))
  .filter(({ p }) => p.name && p.scalerank <= 5 && p.featurecla !== 'Lake Centerline')
  .map(({ f, p }) => ({ type: 'Feature', geometry: f.geometry, properties: { n: p.name, th: names.rivers[p.name.toLowerCase()] ?? null, k: 'river', r: p.scalerank } }));

// --- physical regions
const KIND = {
  'Range/mtn': 'mountain', Foothills: 'mountain', Desert: 'desert', Plateau: 'plateau', Basin: 'basin', Plain: 'plain',
  Lowland: 'plain', Tundra: 'tundra', Valley: 'valley', Gorge: 'valley', Wetlands: 'wetland', Delta: 'delta',
};
const regions = read('ne_50m_geography_regions_polys').features
  .map((f) => ({ f, p: lower(f.properties) }))
  .filter(({ p }) => KIND[p.featurecla] && p.name)
  .map(({ f, p }) => ({
    type: 'Feature',
    geometry: f.geometry,
    properties: { n: expand(p.name), key: p.name.toLowerCase(), th: names.regions[p.name.toLowerCase()] ?? null, k: KIND[p.featurecla], reg: p.region || null },
  }));

// --- oceans & seas
const marine = read('ne_50m_geography_marine_polys').features
  .map((f) => ({ f, p: lower(f.properties) }))
  .filter(({ p }) => p.name)
  .map(({ f, p }) => ({
    type: 'Feature',
    geometry: f.geometry,
    properties: { n: expand(p.name), key: p.name.toLowerCase(), th: names.marine[p.name.toLowerCase()] ?? null, k: p.featurecla },
  }));

const fc = (features) => ({ type: 'FeatureCollection', features });
let topo = topology({ countries: fc(countries), lakes: fc(lakes), rivers: fc(rivers), regions: fc(regions), marine: fc(marine) }, 1e5);
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, 0.45));
topo = quantize(topo, 2e4);
fs.mkdirSync('public/geo', { recursive: true });
const out = JSON.stringify(topo);
fs.writeFileSync('public/geo/earth.topo.json', out);
console.log({ lakes: lakes.length, rivers: rivers.length, regions: regions.length, marine: marine.length, kb: Math.round(out.length / 1024) });
