/**
 * Solar Atlas — body data.
 *
 * Numbers come from the NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet)
 * and the per-body NASA Science pages. Each body keeps its `source` URL.
 * Values are rounded the way NASA publishes them. `null` = not meaningful / not published.
 */

export type Lang = 'en' | 'th';
export type L10n = Record<Lang, string>;

export type BodyKind = 'star' | 'planet' | 'moon' | 'dwarf' | 'comet' | 'asteroid';

export interface BodyFacts {
  /** Mean (equatorial for giants) diameter, km */
  diameterKm: number;
  /** Mean distance from the Sun, million km (for moons: from their planet, thousand km in `orbitKkm`) */
  distanceFromSunMkm: number | null;
  /** Moons only: mean orbital distance from parent, thousand km */
  orbitKkm?: number;
  /** Length of a solar day, hours */
  dayHours: number | null;
  /** Orbital period, Earth days */
  yearDays: number | null;
  /** Mean surface (or 1-bar level) temperature, °C */
  meanTempC: number;
  /** Optional temperature range [min, max] °C */
  tempRangeC?: [number, number];
  /** Surface gravity, m/s² */
  gravity: number;
  /** Number of known moons (NASA fact sheet count) */
  moons: number | null;
  /** Surface pressure, bar (null = no meaningful surface / negligible) */
  pressureBar: number | null;
  atmosphere: L10n;
}

export interface Body {
  id: string;
  kind: BodyKind;
  parent?: string;
  accent: string;
  name: L10n;
  tagline: L10n;
  facts: BodyFacts;
  source: string;
}

const FS = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';

export const BODIES: Body[] = [
  {
    id: 'sun',
    kind: 'star',
    accent: '#FFB347',
    name: { en: 'The Sun', th: 'ดวงอาทิตย์' },
    tagline: {
      en: 'A G-type star holding 99.8% of the Solar System’s mass.',
      th: 'ดาวฤกษ์ประเภท G ที่มีมวลถึง 99.8% ของระบบสุริยะ',
    },
    facts: {
      diameterKm: 1_392_700,
      distanceFromSunMkm: null,
      dayHours: 609.12,
      yearDays: null,
      meanTempC: 5_500,
      gravity: 274,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Hydrogen 73%, Helium 25%', th: 'ไฮโดรเจน 73% ฮีเลียม 25%' },
    },
    source: 'https://science.nasa.gov/sun/facts/',
  },
  {
    id: 'mercury',
    kind: 'planet',
    accent: '#A8A39D',
    name: { en: 'Mercury', th: 'ดาวพุธ' },
    tagline: {
      en: 'The smallest planet, scorched by day and frozen by night.',
      th: 'ดาวเคราะห์ที่เล็กที่สุด ร้อนระอุยามกลางวัน เยือกแข็งยามค่ำคืน',
    },
    facts: {
      diameterKm: 4_879,
      distanceFromSunMkm: 57.9,
      dayHours: 4_222.6,
      yearDays: 88.0,
      meanTempC: 167,
      tempRangeC: [-180, 430],
      gravity: 3.7,
      moons: 0,
      pressureBar: null,
      atmosphere: {
        en: 'Thin exosphere: O, Na, H, He, K',
        th: 'เอกโซสเฟียร์บางเบา: O, Na, H, He, K',
      },
    },
    source: FS + 'mercuryfact.html',
  },
  {
    id: 'venus',
    kind: 'planet',
    accent: '#E8C98A',
    name: { en: 'Venus', th: 'ดาวศุกร์' },
    tagline: {
      en: 'A runaway greenhouse wrapped in sulfuric clouds.',
      th: 'โลกเรือนกระจกที่หลุดการควบคุม ห่อหุ้มด้วยเมฆกรดกำมะถัน',
    },
    facts: {
      diameterKm: 12_104,
      distanceFromSunMkm: 108.2,
      dayHours: 2_802.0,
      yearDays: 224.7,
      meanTempC: 464,
      gravity: 8.9,
      moons: 0,
      pressureBar: 92,
      atmosphere: { en: 'CO₂ 96.5%, N₂ 3.5%', th: 'CO₂ 96.5% N₂ 3.5%' },
    },
    source: FS + 'venusfact.html',
  },
  {
    id: 'earth',
    kind: 'planet',
    accent: '#3A8DFF',
    name: { en: 'Earth', th: 'โลก' },
    tagline: {
      en: 'The only world we know that breathes.',
      th: 'โลกใบเดียวที่เรารู้ว่ามีลมหายใจ',
    },
    facts: {
      diameterKm: 12_756,
      distanceFromSunMkm: 149.6,
      dayHours: 24.0,
      yearDays: 365.2,
      meanTempC: 15,
      gravity: 9.8,
      moons: 1,
      pressureBar: 1.014,
      atmosphere: { en: 'N₂ 78%, O₂ 21%, Ar 0.9%', th: 'N₂ 78% O₂ 21% Ar 0.9%' },
    },
    source: FS + 'earthfact.html',
  },
  {
    id: 'moon',
    kind: 'moon',
    parent: 'earth',
    accent: '#C9CCD6',
    name: { en: 'The Moon', th: 'ดวงจันทร์' },
    tagline: {
      en: 'Our companion, carrying the footprints of twelve people.',
      th: 'เพื่อนร่วมทางของเรา ที่ยังมีรอยเท้ามนุษย์สิบสองคน',
    },
    facts: {
      diameterKm: 3_475,
      distanceFromSunMkm: 149.6,
      orbitKkm: 384.4,
      dayHours: 708.7,
      yearDays: 27.3,
      meanTempC: -20,
      tempRangeC: [-173, 127],
      gravity: 1.6,
      moons: 0,
      pressureBar: null,
      atmosphere: { en: 'Exosphere: He, Ar, Ne', th: 'เอกโซสเฟียร์: He, Ar, Ne' },
    },
    source: FS + 'moonfact.html',
  },
  {
    id: 'mars',
    kind: 'planet',
    accent: '#D9603B',
    name: { en: 'Mars', th: 'ดาวอังคาร' },
    tagline: {
      en: 'A cold desert world with the tallest volcano known.',
      th: 'ทะเลทรายเยือกเย็นที่มีภูเขาไฟสูงที่สุดเท่าที่รู้จัก',
    },
    facts: {
      diameterKm: 6_792,
      distanceFromSunMkm: 228.0,
      dayHours: 24.7,
      yearDays: 687.0,
      meanTempC: -65,
      gravity: 3.7,
      moons: 2,
      pressureBar: 0.01,
      atmosphere: { en: 'CO₂ 95%, N₂ 2.8%, Ar 2%', th: 'CO₂ 95% N₂ 2.8% Ar 2%' },
    },
    source: FS + 'marsfact.html',
  },
  {
    id: 'phobos',
    kind: 'moon',
    parent: 'mars',
    accent: '#B08D74',
    name: { en: 'Phobos', th: 'โฟบอส' },
    tagline: { en: 'Spiralling slowly toward Mars.', th: 'ค่อย ๆ หมุนวนเข้าหาดาวอังคาร' },
    facts: {
      diameterKm: 22.5,
      distanceFromSunMkm: 228.0,
      orbitKkm: 9.38,
      dayHours: 7.66,
      yearDays: 0.319,
      meanTempC: -40,
      gravity: 0.0057,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'None', th: 'ไม่มี' },
    },
    source: 'https://science.nasa.gov/mars/moons/phobos/',
  },
  {
    id: 'deimos',
    kind: 'moon',
    parent: 'mars',
    accent: '#B8A08A',
    name: { en: 'Deimos', th: 'ไดมอส' },
    tagline: { en: 'Mars’ tiny, smooth outer moon.', th: 'ดวงจันทร์ดวงนอกที่เล็กและเรียบของดาวอังคาร' },
    facts: {
      diameterKm: 12.4,
      distanceFromSunMkm: 228.0,
      orbitKkm: 23.46,
      dayHours: 30.3,
      yearDays: 1.263,
      meanTempC: -40,
      gravity: 0.003,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'None', th: 'ไม่มี' },
    },
    source: 'https://science.nasa.gov/mars/moons/deimos/',
  },
  {
    id: 'ceres',
    kind: 'dwarf',
    accent: '#9FA6A8',
    name: { en: 'Ceres', th: 'ซีรีส' },
    tagline: {
      en: 'The largest object in the asteroid belt — a dwarf planet.',
      th: 'วัตถุที่ใหญ่ที่สุดในแถบดาวเคราะห์น้อย และเป็นดาวเคราะห์แคระ',
    },
    facts: {
      diameterKm: 939,
      distanceFromSunMkm: 413.7,
      dayHours: 9.07,
      yearDays: 1_680,
      meanTempC: -105,
      gravity: 0.28,
      moons: 0,
      pressureBar: null,
      atmosphere: { en: 'Transient water vapour', th: 'ไอน้ำบาง ๆ เป็นครั้งคราว' },
    },
    source: 'https://science.nasa.gov/dwarf-planets/ceres/facts/',
  },
  {
    id: 'jupiter',
    kind: 'planet',
    accent: '#D8B48A',
    name: { en: 'Jupiter', th: 'ดาวพฤหัสบดี' },
    tagline: {
      en: 'A gas giant with a storm larger than Earth.',
      th: 'ดาวก๊าซยักษ์ที่มีพายุใหญ่กว่าโลกทั้งใบ',
    },
    facts: {
      diameterKm: 142_984,
      distanceFromSunMkm: 778.5,
      dayHours: 9.9,
      yearDays: 4_331,
      meanTempC: -110,
      gravity: 23.1,
      moons: 95,
      pressureBar: null,
      atmosphere: { en: 'H₂ 90%, He 10%', th: 'H₂ 90% He 10%' },
    },
    source: FS + 'jupiterfact.html',
  },
  {
    id: 'io',
    kind: 'moon',
    parent: 'jupiter',
    accent: '#E8D26A',
    name: { en: 'Io', th: 'ไอโอ' },
    tagline: { en: 'The most volcanic world known.', th: 'โลกที่มีภูเขาไฟคุกรุ่นมากที่สุด' },
    facts: {
      diameterKm: 3_643,
      distanceFromSunMkm: 778.5,
      orbitKkm: 421.8,
      dayHours: 42.5,
      yearDays: 1.769,
      meanTempC: -143,
      gravity: 1.8,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Thin SO₂', th: 'SO₂ บางเบา' },
    },
    source: 'https://science.nasa.gov/jupiter/jupiter-moons/io/',
  },
  {
    id: 'europa',
    kind: 'moon',
    parent: 'jupiter',
    accent: '#D9CBB4',
    name: { en: 'Europa', th: 'ยูโรปา' },
    tagline: { en: 'An ice shell over a hidden ocean.', th: 'เปลือกน้ำแข็งเหนือมหาสมุทรที่ซ่อนอยู่' },
    facts: {
      diameterKm: 3_122,
      distanceFromSunMkm: 778.5,
      orbitKkm: 671.1,
      dayHours: 85.2,
      yearDays: 3.551,
      meanTempC: -160,
      gravity: 1.3,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Tenuous O₂', th: 'O₂ เบาบางมาก' },
    },
    source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/',
  },
  {
    id: 'ganymede',
    kind: 'moon',
    parent: 'jupiter',
    accent: '#A99C8C',
    name: { en: 'Ganymede', th: 'แกนีมีด' },
    tagline: { en: 'The largest moon in the Solar System.', th: 'ดวงจันทร์ที่ใหญ่ที่สุดในระบบสุริยะ' },
    facts: {
      diameterKm: 5_268,
      distanceFromSunMkm: 778.5,
      orbitKkm: 1_070.4,
      dayHours: 171.7,
      yearDays: 7.155,
      meanTempC: -163,
      gravity: 1.43,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Tenuous O₂', th: 'O₂ เบาบางมาก' },
    },
    source: 'https://science.nasa.gov/jupiter/jupiter-moons/ganymede/',
  },
  {
    id: 'callisto',
    kind: 'moon',
    parent: 'jupiter',
    accent: '#7D7468',
    name: { en: 'Callisto', th: 'คัลลิสโต' },
    tagline: { en: 'The most heavily cratered surface known.', th: 'พื้นผิวที่มีหลุมอุกกาบาตหนาแน่นที่สุด' },
    facts: {
      diameterKm: 4_821,
      distanceFromSunMkm: 778.5,
      orbitKkm: 1_882.7,
      dayHours: 400.5,
      yearDays: 16.689,
      meanTempC: -139,
      gravity: 1.24,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Tenuous CO₂', th: 'CO₂ เบาบางมาก' },
    },
    source: 'https://science.nasa.gov/jupiter/jupiter-moons/callisto/',
  },
  {
    id: 'saturn',
    kind: 'planet',
    accent: '#E6D3A3',
    name: { en: 'Saturn', th: 'ดาวเสาร์' },
    tagline: {
      en: 'Ringed in ice, light enough to float on water.',
      th: 'สวมวงแหวนน้ำแข็ง และเบาพอจะลอยน้ำได้',
    },
    facts: {
      diameterKm: 120_536,
      distanceFromSunMkm: 1_432.0,
      dayHours: 10.7,
      yearDays: 10_747,
      meanTempC: -140,
      gravity: 9.0,
      moons: 274,
      pressureBar: null,
      atmosphere: { en: 'H₂ 96%, He 3%', th: 'H₂ 96% He 3%' },
    },
    source: FS + 'saturnfact.html',
  },
  {
    id: 'titan',
    kind: 'moon',
    parent: 'saturn',
    accent: '#D9A55B',
    name: { en: 'Titan', th: 'ไททัน' },
    tagline: { en: 'Methane rain over hydrocarbon seas.', th: 'ฝนมีเทนเหนือทะเลไฮโดรคาร์บอน' },
    facts: {
      diameterKm: 5_150,
      distanceFromSunMkm: 1_432.0,
      orbitKkm: 1_221.9,
      dayHours: 382.7,
      yearDays: 15.945,
      meanTempC: -179,
      gravity: 1.35,
      moons: null,
      pressureBar: 1.5,
      atmosphere: { en: 'N₂ 95%, CH₄ 5%', th: 'N₂ 95% CH₄ 5%' },
    },
    source: 'https://science.nasa.gov/saturn/moons/titan/',
  },
  {
    id: 'enceladus',
    kind: 'moon',
    parent: 'saturn',
    accent: '#E9F2F7',
    name: { en: 'Enceladus', th: 'เอนเซลาดัส' },
    tagline: { en: 'Geysers of water erupting into space.', th: 'น้ำพุร้อนที่พุ่งออกสู่อวกาศ' },
    facts: {
      diameterKm: 504,
      distanceFromSunMkm: 1_432.0,
      orbitKkm: 238.0,
      dayHours: 32.9,
      yearDays: 1.37,
      meanTempC: -198,
      gravity: 0.11,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Water-vapour plumes', th: 'ไอน้ำจากน้ำพุร้อน' },
    },
    source: 'https://science.nasa.gov/saturn/moons/enceladus/',
  },
  {
    id: 'uranus',
    kind: 'planet',
    accent: '#7FE3E8',
    name: { en: 'Uranus', th: 'ดาวยูเรนัส' },
    tagline: {
      en: 'An ice giant rolling around the Sun on its side.',
      th: 'ดาวยักษ์น้ำแข็งที่กลิ้งรอบดวงอาทิตย์โดยตะแคงข้าง',
    },
    facts: {
      diameterKm: 51_118,
      distanceFromSunMkm: 2_867.0,
      dayHours: 17.2,
      yearDays: 30_589,
      meanTempC: -195,
      gravity: 8.7,
      moons: 28,
      pressureBar: null,
      atmosphere: { en: 'H₂ 83%, He 15%, CH₄ 2%', th: 'H₂ 83% He 15% CH₄ 2%' },
    },
    source: FS + 'uranusfact.html',
  },
  {
    id: 'miranda',
    kind: 'moon',
    parent: 'uranus',
    accent: '#B9BFC6',
    name: { en: 'Miranda', th: 'มิแรนดา' },
    tagline: { en: 'A patchwork moon with 20 km cliffs.', th: 'ดวงจันทร์ปะติดปะต่อที่มีหน้าผาสูง 20 กม.' },
    facts: {
      diameterKm: 472,
      distanceFromSunMkm: 2_867.0,
      orbitKkm: 129.9,
      dayHours: 33.9,
      yearDays: 1.413,
      meanTempC: -187,
      gravity: 0.079,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'None', th: 'ไม่มี' },
    },
    source: 'https://science.nasa.gov/uranus/moons/miranda/',
  },
  {
    id: 'titania',
    kind: 'moon',
    parent: 'uranus',
    accent: '#A8A096',
    name: { en: 'Titania', th: 'ไททาเนีย' },
    tagline: { en: 'Uranus’ largest moon, scarred by canyons.', th: 'ดวงจันทร์ใหญ่ที่สุดของยูเรนัส เต็มไปด้วยหุบเหว' },
    facts: {
      diameterKm: 1_578,
      distanceFromSunMkm: 2_867.0,
      orbitKkm: 436.3,
      dayHours: 208.9,
      yearDays: 8.706,
      meanTempC: -203,
      gravity: 0.38,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'None detected', th: 'ตรวจไม่พบ' },
    },
    source: 'https://science.nasa.gov/uranus/moons/titania/',
  },
  {
    id: 'neptune',
    kind: 'planet',
    accent: '#3F5BFF',
    name: { en: 'Neptune', th: 'ดาวเนปจูน' },
    tagline: {
      en: 'Dark, cold and whipped by supersonic winds.',
      th: 'มืด หนาวเหน็บ และถูกลมความเร็วเหนือเสียงโหมกระหน่ำ',
    },
    facts: {
      diameterKm: 49_528,
      distanceFromSunMkm: 4_515.0,
      dayHours: 16.1,
      yearDays: 59_800,
      meanTempC: -200,
      gravity: 11.0,
      moons: 16,
      pressureBar: null,
      atmosphere: { en: 'H₂ 80%, He 19%, CH₄ 1.5%', th: 'H₂ 80% He 19% CH₄ 1.5%' },
    },
    source: FS + 'neptunefact.html',
  },
  {
    id: 'triton',
    kind: 'moon',
    parent: 'neptune',
    accent: '#D6C8C4',
    name: { en: 'Triton', th: 'ไทรทัน' },
    tagline: { en: 'Orbits backwards; nitrogen geysers erupt.', th: 'โคจรถอยหลัง มีน้ำพุไนโตรเจนปะทุ' },
    facts: {
      diameterKm: 2_707,
      distanceFromSunMkm: 4_515.0,
      orbitKkm: 354.8,
      dayHours: 141.0,
      yearDays: 5.877,
      meanTempC: -235,
      gravity: 0.78,
      moons: null,
      pressureBar: 0.000014,
      atmosphere: { en: 'Thin N₂, CH₄ traces', th: 'N₂ บาง มี CH₄ เล็กน้อย' },
    },
    source: 'https://science.nasa.gov/neptune/moons/triton/',
  },
  {
    id: 'pluto',
    kind: 'dwarf',
    accent: '#E3C9A8',
    name: { en: 'Pluto', th: 'ดาวพลูโต' },
    tagline: {
      en: 'A dwarf planet with a heart of nitrogen ice.',
      th: 'ดาวเคราะห์แคระที่มีหัวใจเป็นน้ำแข็งไนโตรเจน',
    },
    facts: {
      diameterKm: 2_376,
      distanceFromSunMkm: 5_906.4,
      dayHours: 153.3,
      yearDays: 90_560,
      meanTempC: -225,
      gravity: 0.7,
      moons: 5,
      pressureBar: 0.00001,
      atmosphere: { en: 'N₂, CH₄, CO', th: 'N₂ CH₄ CO' },
    },
    source: FS + 'plutofact.html',
  },
  {
    id: 'charon',
    kind: 'moon',
    parent: 'pluto',
    accent: '#A6A09B',
    name: { en: 'Charon', th: 'แครอน' },
    tagline: { en: 'Half Pluto’s size; the two are tidally locked.', th: 'ขนาดครึ่งหนึ่งของพลูโต และหันหน้าเข้าหากันตลอด' },
    facts: {
      diameterKm: 1_212,
      distanceFromSunMkm: 5_906.4,
      orbitKkm: 19.6,
      dayHours: 153.3,
      yearDays: 6.387,
      meanTempC: -220,
      gravity: 0.29,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'None', th: 'ไม่มี' },
    },
    source: 'https://science.nasa.gov/dwarf-planets/pluto/moons/charon/',
  },
  {
    id: 'haumea',
    kind: 'dwarf',
    accent: '#D7DCE3',
    name: { en: 'Haumea', th: 'เฮาเมอา' },
    tagline: {
      en: 'Spinning so fast it stretched into an egg.',
      th: 'หมุนเร็วจนยืดเป็นรูปไข่',
    },
    facts: {
      diameterKm: 1_632,
      distanceFromSunMkm: 6_452,
      dayHours: 3.9,
      yearDays: 103_774,
      meanTempC: -241,
      gravity: 0.44,
      moons: 2,
      pressureBar: null,
      atmosphere: { en: 'None detected', th: 'ตรวจไม่พบ' },
    },
    source: 'https://science.nasa.gov/dwarf-planets/haumea/',
  },
  {
    id: 'makemake',
    kind: 'dwarf',
    accent: '#C98E6A',
    name: { en: 'Makemake', th: 'มาคีมาคี' },
    tagline: {
      en: 'A reddish world found just after Easter 2005.',
      th: 'โลกสีแดงที่ถูกค้นพบหลังวันอีสเตอร์ปี 2005',
    },
    facts: {
      diameterKm: 1_430,
      distanceFromSunMkm: 6_850,
      dayHours: 22.8,
      yearDays: 111_845,
      meanTempC: -239,
      gravity: 0.5,
      moons: 1,
      pressureBar: null,
      atmosphere: { en: 'Possibly transient N₂', th: 'อาจมี N₂ เป็นครั้งคราว' },
    },
    source: 'https://science.nasa.gov/dwarf-planets/makemake/',
  },
  {
    id: 'eris',
    kind: 'dwarf',
    accent: '#E8E4E0',
    name: { en: 'Eris', th: 'อีรีส' },
    tagline: {
      en: 'The discovery that redefined “planet”.',
      th: 'การค้นพบที่ทำให้นิยามของ “ดาวเคราะห์” เปลี่ยนไป',
    },
    facts: {
      diameterKm: 2_326,
      distanceFromSunMkm: 10_125,
      dayHours: 25.9,
      yearDays: 203_830,
      meanTempC: -243,
      gravity: 0.82,
      moons: 1,
      pressureBar: null,
      atmosphere: { en: 'Frozen out onto the surface', th: 'แข็งตัวอยู่บนพื้นผิว' },
    },
    source: 'https://science.nasa.gov/dwarf-planets/eris/',
  },
  {
    id: 'halley',
    kind: 'comet',
    accent: '#9FE7FF',
    name: { en: 'Halley’s Comet', th: 'ดาวหางฮัลเลย์' },
    tagline: {
      en: 'Returns every 76 years — next perihelion in 2061.',
      th: 'กลับมาทุก 76 ปี จุดใกล้ดวงอาทิตย์ครั้งถัดไปในปี 2061',
    },
    facts: {
      diameterKm: 11,
      distanceFromSunMkm: 2_667,
      dayHours: 52.8,
      yearDays: 27_759,
      meanTempC: -170,
      gravity: 0.0002,
      moons: null,
      pressureBar: null,
      atmosphere: { en: 'Coma of H₂O, CO, CO₂ when active', th: 'โคมาของ H₂O, CO, CO₂ เมื่อเข้าใกล้ดวงอาทิตย์' },
    },
    source: 'https://science.nasa.gov/solar-system/comets/1p-halley/',
  },
];

export const BODY_BY_ID: Record<string, Body> = Object.fromEntries(BODIES.map((b) => [b.id, b]));

/** The long-scroll chapters, in page order. Each gets a side-nav dot. */
export interface Chapter {
  id: string;
  /** Body whose name/accent the chapter uses; or a UI key for non-body chapters. */
  bodyId?: string;
  labelKey?: string;
  accent: string;
  /** Group label key (eyebrow) */
  groupKey: string;
}

export const CHAPTERS: Chapter[] = [
  { id: 'overview', labelKey: 'chapter.overview', accent: '#C8B98F', groupKey: 'group.system' },
  { id: 'sun', bodyId: 'sun', accent: '#FFB347', groupKey: 'group.star' },
  { id: 'mercury', bodyId: 'mercury', accent: '#A8A39D', groupKey: 'group.inner' },
  { id: 'venus', bodyId: 'venus', accent: '#E8C98A', groupKey: 'group.inner' },
  { id: 'earth', bodyId: 'earth', accent: '#3A8DFF', groupKey: 'group.home' },
  { id: 'moon', bodyId: 'moon', accent: '#C9CCD6', groupKey: 'group.home' },
  { id: 'mars', bodyId: 'mars', accent: '#D9603B', groupKey: 'group.inner' },
  { id: 'belt', labelKey: 'chapter.belt', accent: '#9FA6A8', groupKey: 'group.belt' },
  { id: 'jupiter', bodyId: 'jupiter', accent: '#D8B48A', groupKey: 'group.outer' },
  { id: 'saturn', bodyId: 'saturn', accent: '#E6D3A3', groupKey: 'group.outer' },
  { id: 'uranus', bodyId: 'uranus', accent: '#7FE3E8', groupKey: 'group.outer' },
  { id: 'neptune', bodyId: 'neptune', accent: '#3F5BFF', groupKey: 'group.outer' },
  { id: 'kuiper', labelKey: 'chapter.kuiper', accent: '#E3C9A8', groupKey: 'group.kuiper' },
  { id: 'comet', bodyId: 'halley', accent: '#9FE7FF', groupKey: 'group.comet' },
  { id: 'sizes', labelKey: 'chapter.sizes', accent: '#F2EEE6', groupKey: 'group.scale' },
];
