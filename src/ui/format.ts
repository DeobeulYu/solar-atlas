import type { Body } from '../data/bodies';

export interface StatView {
  key: string;
  value: number;
  decimals: number;
  unitKey?: string;
  prefix?: string;
  suffix?: string;
}

const fmt = (decimals: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export function formatNumber(v: number, decimals: number): string {
  return fmt(decimals).format(v);
}

/** Choose the 4–6 stats worth showing for a body, with readable units. */
export function statsFor(body: Body): StatView[] {
  const f = body.facts;
  const out: StatView[] = [];
  out.push({ key: 'stat.diameter', value: f.diameterKm, decimals: f.diameterKm < 100 ? 1 : 0, unitKey: 'unit.km' });
  if (f.distanceFromSunMkm !== null && body.kind !== 'moon')
    out.push({ key: 'stat.distance', value: f.distanceFromSunMkm, decimals: f.distanceFromSunMkm < 1000 ? 1 : 0, unitKey: 'unit.mkm' });
  if (f.dayHours !== null) {
    if (f.dayHours >= 72) out.push({ key: 'stat.day', value: f.dayHours / 24, decimals: f.dayHours / 24 < 100 ? 1 : 0, unitKey: 'unit.d' });
    else out.push({ key: 'stat.day', value: f.dayHours, decimals: 1, unitKey: 'unit.h' });
  }
  if (f.yearDays !== null) {
    if (f.yearDays >= 3650) out.push({ key: 'stat.year', value: f.yearDays / 365.25, decimals: 1, unitKey: 'unit.y' });
    else out.push({ key: 'stat.year', value: f.yearDays, decimals: f.yearDays < 100 ? 1 : 0, unitKey: 'unit.d' });
  }
  out.push({ key: 'stat.temp', value: f.meanTempC, decimals: 0, suffix: '°C' });
  out.push({ key: 'stat.gravity', value: f.gravity, decimals: f.gravity < 1 ? 2 : 1, unitKey: 'unit.ms2' });
  if (f.moons !== null) out.push({ key: 'stat.moons', value: f.moons, decimals: 0 });
  return out;
}
