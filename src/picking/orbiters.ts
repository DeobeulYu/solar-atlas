/**
 * Info for the things that orbit: planetary rings, belt rocks and the comet's coma / tails.
 * Facts summarised from NASA Science (Saturn & Uranus ring pages, Cassini Grand Finale,
 * Voyager 2, Asteroid & Kuiper Belt pages, New Horizons, Giotto / Halley).
 */
import type { L10n } from '../data/bodies';
import type { InfoRow, PickInfo } from '../ui/Popup';

const L = (en: string, th: string): L10n => ({ en, th });
const nf = new Intl.NumberFormat('en-US');
const KM = (n: number) => L(`${nf.format(Math.round(n))} km`, `${nf.format(Math.round(n))} กม.`);
const SRC_RINGS = L('Source: NASA Science — Saturn / Uranus ring pages, Cassini & Voyager 2', 'ที่มา: NASA Science — หน้าวงแหวนดาวเสาร์/ยูเรนัส ยาน Cassini และ Voyager 2');
const SRC_BELT = L('Source: NASA Science — Asteroids, Kuiper Belt, Dawn, Psyche, New Horizons', 'ที่มา: NASA Science — ดาวเคราะห์น้อย แถบไคเปอร์ ยาน Dawn, Psyche, New Horizons');
const SRC_COMET = L('Source: NASA Science — Comets; ESA Giotto at Halley (1986)', 'ที่มา: NASA Science — ดาวหาง; ยาน Giotto ของ ESA ที่ดาวหางฮัลเลย์ (1986)');

/* ------------------------------------------------------------------ rings */
interface Zone {
  id: string;
  from: number;
  to: number;
  name: L10n;
  fact: L10n;
  rows?: InfoRow[];
}

const SATURN_R = 60268;
const SATURN: Zone[] = [
  { id: 'D', from: 1.11, to: 1.236, name: L('D Ring', 'วงแหวน D'), fact: L('The faint innermost ring. Cassini dived between it and the cloud tops 22 times in 2017 and found ring dust raining onto Saturn.', 'วงแหวนจาง ๆ ชั้นในสุด ยาน Cassini บินลอดระหว่างวงนี้กับยอดเมฆ 22 ครั้งในปี 2017 และพบฝุ่นวงแหวนตกลงสู่ดาวเสาร์') },
  { id: 'C', from: 1.236, to: 1.527, name: L('C Ring', 'วงแหวน C'), fact: L('Darker and thinner than B — its ice is mixed with more rocky / organic dust, so it looks greyer. Contains the Colombo and Maxwell gaps.', 'มืดและบางกว่าวง B เพราะน้ำแข็งปนฝุ่นหินและสารอินทรีย์มากกว่า จึงดูเป็นสีเทา มีช่องว่าง Colombo และ Maxwell') },
  { id: 'B', from: 1.527, to: 1.951, name: L('B Ring', 'วงแหวน B'), fact: L('The brightest, densest and most massive ring — so packed that almost no light passes through. Dark radial "spokes" appear here, probably dust lifted by static electricity.', 'วงที่สว่าง หนาแน่น และมีมวลมากที่สุด แน่นจนแสงแทบผ่านไม่ได้ มี "ซี่ล้อ" สีเข้มพาดผ่าน น่าจะเป็นฝุ่นที่ถูกไฟฟ้าสถิตยกขึ้น') },
  { id: 'cassini', from: 1.951, to: 2.027, name: L('Cassini Division', 'ช่องแคบแคสสินี'), fact: L('A 4,800 km gap. Particles here would orbit Saturn exactly twice for every orbit of the moon Mimas, and those repeated tugs clear most of them out. It is not totally empty — thin ringlets remain.', 'ช่องว่างกว้าง 4,800 กม. อนุภาคตรงนี้จะโคจรครบ 2 รอบพอดีต่อ 1 รอบของดวงจันทร์ไมมัส แรงดึงซ้ำ ๆ จึงกวาดอนุภาคออกไปเกือบหมด แต่ยังมีวงแหวนบาง ๆ เหลืออยู่') },
  { id: 'encke', from: 2.209, to: 2.219, name: L('Encke Gap', 'ช่องว่างเองเคอ'), fact: L('A 325 km gap swept clean by the tiny moon Pan (28 km), which orbits inside it and leaves wavy wakes in the ring edges.', 'ช่องว่างกว้าง 325 กม. ที่ดวงจันทร์จิ๋ว Pan (28 กม.) โคจรอยู่ข้างในและกวาดจนโล่ง ทิ้งริ้วคลื่นไว้ที่ขอบวงแหวน') },
  { id: 'A', from: 2.027, to: 2.27, name: L('A Ring', 'วงแหวน A'), fact: L('The outer bright ring. Cassini saw "propellers" here — wakes made by hidden moonlets — and the Keeler Gap near the edge, kept open by the moon Daphnis.', 'วงแหวนสว่างชั้นนอก ยาน Cassini เห็น "ใบพัด" ซึ่งเป็นริ้วจากดวงจันทร์จิ๋วที่ซ่อนอยู่ และช่อง Keeler ใกล้ขอบที่ดวงจันทร์ Daphnis เปิดไว้') },
];
const SATURN_COMMON = (r: number): InfoRow[] => [
  { label: L('Distance from Saturn’s centre', 'ระยะจากใจกลางดาวเสาร์'), value: L(`${nf.format(Math.round((r * SATURN_R) / 100) * 100)} km (${r.toFixed(2)} × Saturn radius)`, `${nf.format(Math.round((r * SATURN_R) / 100) * 100)} กม. (${r.toFixed(2)} เท่ารัศมีดาวเสาร์)`) },
  { label: L('Made of', 'ทำจาก'), value: L('Water ice (over 90%) with a little rock & organic dust', 'น้ำแข็ง (มากกว่า 90%) ปนฝุ่นหินและสารอินทรีย์เล็กน้อย') },
  { label: L('Particle size', 'ขนาดอนุภาค'), value: L('Dust grains to house-sized chunks (mostly cm – m)', 'ตั้งแต่เม็ดฝุ่นจนถึงก้อนขนาดบ้าน (ส่วนใหญ่ระดับซม. – เมตร)') },
  { label: L('Thickness', 'ความหนา'), value: L('Typically about 10 m — up to ~1 km', 'โดยทั่วไปราว 10 เมตร หนาสุดราว 1 กม.') },
];

const URANUS_R = 25559;
const URANUS_RINGS: [string, number, L10n][] = [
  ['6', 41837, L('One of three narrow inner rings, only a few km wide.', 'หนึ่งในสามวงแหวนแคบชั้นใน กว้างเพียงไม่กี่กิโลเมตร')],
  ['5', 42234, L('A narrow, slightly eccentric ring a few km wide.', 'วงแหวนแคบที่รีเล็กน้อย กว้างไม่กี่กิโลเมตร')],
  ['4', 42571, L('The third of the innermost narrow rings.', 'วงที่สามของกลุ่มวงแหวนแคบชั้นในสุด')],
  ['α', 44718, L('Alpha: 4–10 km wide; its width changes around the ring.', 'แอลฟา: กว้าง 4–10 กม. ความกว้างเปลี่ยนไปรอบวง')],
  ['β', 45661, L('Beta: 5–11 km wide, closely paired with alpha.', 'บีตา: กว้าง 5–11 กม. อยู่คู่กับวงแอลฟา')],
  ['η', 47176, L('Eta: a narrow core with a faint, wide dusty skirt.', 'อีตา: แกนแคบพร้อมชายฝุ่นจาง ๆ ที่กว้างออกไป')],
  ['γ', 47627, L('Gamma: narrow and dense, only 1–4 km wide.', 'แกมมา: แคบและหนาแน่น กว้างเพียง 1–4 กม.')],
  ['δ', 48300, L('Delta: 3–7 km wide, with a faint inner companion.', 'เดลตา: กว้าง 3–7 กม. มีวงจาง ๆ อยู่ด้านใน')],
  ['λ', 50024, L('Lambda: a faint dusty ring found by Voyager 2 in 1986.', 'แลมบ์ดา: วงฝุ่นจาง ๆ ที่ Voyager 2 พบในปี 1986')],
  ['ε', 51149, L('Epsilon: the widest and brightest (20–96 km), herded by the shepherd moons Cordelia and Ophelia.', 'เอปไซลอน: วงที่กว้างและสว่างที่สุด (20–96 กม.) มีดวงจันทร์คนเลี้ยงแกะ Cordelia และ Ophelia ต้อนไว้')],
];

export function ringInfo(bodyId: 'saturn' | 'uranus', r: number): PickInfo {
  const kind = L('Planetary ring', 'วงแหวนดาวเคราะห์');
  if (bodyId === 'saturn') {
    const z = SATURN.find((z) => z.id === 'encke' && r >= z.from && r <= z.to) ?? SATURN.find((z) => r >= z.from && r < z.to) ?? SATURN[SATURN.length - 1];
    const rows = [
      { label: L('Ring zone', 'โซนวงแหวน'), value: L(`${z.name.en}: ${(z.from * SATURN_R / 1000).toFixed(0)}k – ${(z.to * SATURN_R / 1000).toFixed(0)}k km`, `${z.name.th}: ${(z.from * SATURN_R / 1000).toFixed(0)} – ${(z.to * SATURN_R / 1000).toFixed(0)} พันกม.`) },
      ...SATURN_COMMON(r),
      { label: L('Age', 'อายุ'), value: L('Debated — Cassini’s mass data suggest young, ~100–400 million years', 'ยังถกเถียง ข้อมูลมวลจาก Cassini ชี้ว่าอายุน้อย ราว 100–400 ล้านปี') },
    ];
    return { uid: `ring:saturn:${z.id}`, bodyId, icon: 'ring', kind, name: z.name, rows, fact: z.fact, source: SRC_RINGS, ring: { from: z.from, to: z.to } };
  }
  // Uranus: model rings span 1.6–2.05 R; map onto the real 1.62–2.02 R and take the nearest ring
  const real = 1.62 + ((r - 1.6) / 0.45) * 0.4;
  let best = URANUS_RINGS[0];
  for (const ring of URANUS_RINGS) if (Math.abs(ring[1] / URANUS_R - real) < Math.abs(best[1] / URANUS_R - real)) best = ring;
  const [id, km, fact] = best;
  const name = L(`${id} Ring`, `วงแหวน ${id}`);
  const modelR = 1.6 + ((km / URANUS_R - 1.62) / 0.4) * 0.45;
  return {
    uid: `ring:uranus:${id}`,
    bodyId,
    icon: 'ring',
    kind,
    name,
    rows: [
      { label: L('Distance from Uranus’ centre', 'ระยะจากใจกลางยูเรนัส'), value: KM(km) },
      { label: L('Made of', 'ทำจาก'), value: L('Ice darkened by radiation into carbon-rich “soot”', 'น้ำแข็งที่รังสีเปลี่ยนให้กลายเป็นสารคาร์บอนสีดำคล้ายเขม่า') },
      { label: L('Reflects', 'สะท้อนแสง'), value: L('Only ~2% of sunlight — dark as charcoal', 'เพียงราว 2% ของแสงแดด มืดเหมือนถ่าน') },
      { label: L('Particle size', 'ขนาดอนุภาค'), value: L('Mostly cm to metre-sized boulders, little dust', 'ส่วนใหญ่เป็นก้อนขนาดซม. ถึงเมตร มีฝุ่นน้อย') },
      { label: L('Discovered', 'ค้นพบ'), value: L('1977, when the rings dimmed a background star', 'ปี 1977 จากการที่วงแหวนบังแสงดาวฤกษ์ด้านหลัง') },
    ],
    fact,
    source: SRC_RINGS,
    ring: { from: modelR - 0.006, to: modelR + 0.006 },
  };
}

/* ------------------------------------------------------------------ belts */
type BeltType = { id: string; name: L10n; what: L10n; share: L10n; example: L10n; fact: L10n };
const ASTEROID: Record<string, BeltType> = {
  '#4f4943': {
    id: 'C',
    name: L('C-type asteroid (carbonaceous)', 'ดาวเคราะห์น้อยประเภท C (คาร์บอน)'),
    what: L('Clay and silicate rock rich in carbon; very dark (reflects 3–9%)', 'หินซิลิเกตและดินเหนียวที่มีคาร์บอนสูง มืดมาก (สะท้อนแสง 3–9%)'),
    share: L('About 75% of known asteroids', 'ราว 75% ของดาวเคราะห์น้อยที่รู้จัก'),
    example: L('Bennu (sampled by OSIRIS-REx), Ceres-like dark surfaces', 'เบนนู (ยาน OSIRIS-REx เก็บตัวอย่าง) และพื้นผิวมืดแบบเซเรส'),
    fact: L('These are among the oldest objects in the Solar System — leftover building blocks that barely changed in 4.6 billion years.', 'เป็นวัตถุที่เก่าแก่ที่สุดในระบบสุริยะ คือเศษวัสดุก่อสร้างดาวที่แทบไม่เปลี่ยนแปลงมา 4.6 พันล้านปี'),
  },
  '#6b625a': {
    id: 'C2',
    name: L('Dark primitive asteroid', 'ดาวเคราะห์น้อยดั้งเดิมสีเข้ม'),
    what: L('Carbon-rich rock, some with water-bearing minerals', 'หินคาร์บอนสูง บางก้อนมีแร่ที่กักเก็บน้ำ'),
    share: L('Common in the outer belt', 'พบมากในแถบด้านนอก'),
    example: L('Ryugu (sampled by Hayabusa2), 10 Hygiea', 'ริวงู (ยาน Hayabusa2 เก็บตัวอย่าง), 10 ไฮเจีย'),
    fact: L('Samples returned from Ryugu and Bennu contain water-bearing clays and organic molecules, including amino acids.', 'ตัวอย่างที่นำกลับจากริวงูและเบนนูมีดินเหนียวที่มีน้ำและโมเลกุลอินทรีย์ รวมถึงกรดอะมิโน'),
  },
  '#857a70': {
    id: 'S',
    name: L('S-type asteroid (stony)', 'ดาวเคราะห์น้อยประเภท S (หิน)'),
    what: L('Silicate rock and nickel-iron; moderately bright (10–22%)', 'หินซิลิเกตปนนิกเกิล-เหล็ก สว่างปานกลาง (10–22%)'),
    share: L('About 17% — dominant in the inner belt', 'ราว 17% พบมากในแถบด้านใน'),
    example: L('433 Eros (NEAR Shoemaker), Itokawa (Hayabusa)', '433 อีรอส (ยาน NEAR Shoemaker), อิโตกาวะ (ยาน Hayabusa)'),
    fact: L('Most stony meteorites that fall on Earth come from S-type asteroids.', 'อุกกาบาตหินส่วนใหญ่ที่ตกลงบนโลกมาจากดาวเคราะห์น้อยประเภท S'),
  },
  '#9a8d7f': {
    id: 'M',
    name: L('M-type asteroid (metallic)', 'ดาวเคราะห์น้อยประเภท M (โลหะ)'),
    what: L('Rich in nickel-iron — possibly the exposed core of a shattered protoplanet', 'มีนิกเกิล-เหล็กสูง อาจเป็นแกนของดาวเคราะห์ยุคแรกที่แตกออก'),
    share: L('A few percent', 'ไม่กี่เปอร์เซ็นต์'),
    example: L('16 Psyche — NASA’s Psyche spacecraft arrives in 2029', '16 ไซคี — ยาน Psyche ของ NASA จะไปถึงในปี 2029'),
    fact: L('Studying a metal asteroid is the closest we can get to seeing a planet’s core, like the one deep inside Earth.', 'การศึกษาดาวเคราะห์น้อยโลหะคือวิธีที่ใกล้ที่สุดในการเห็นแกนของดาวเคราะห์ เหมือนแกนที่อยู่ลึกในโลก'),
  },
};
const KUIPER: Record<string, BeltType> = {
  '#9fb4c4': {
    id: 'ice',
    name: L('Icy Kuiper Belt object', 'วัตถุน้ำแข็งในแถบไคเปอร์'),
    what: L('Water ice with rock — a frozen leftover from planet formation', 'น้ำแข็งปนหิน เศษแช่แข็งจากยุคก่อกำเนิดดาวเคราะห์'),
    share: L('Thousands over 100 km; maybe trillions of comets', 'ที่ใหญ่กว่า 100 กม. มีหลายพันดวง และอาจมีดาวหางนับล้านล้าน'),
    example: L('Haumea’s family of water-ice fragments', 'ตระกูลเศษน้ำแข็งของเฮาเมอา'),
    fact: L('The Kuiper Belt is a doughnut of icy bodies 30–50 AU from the Sun — the source of many short-period comets.', 'แถบไคเปอร์คือวงโดนัทของวัตถุน้ำแข็งที่ระยะ 30–50 AU จากดวงอาทิตย์ เป็นแหล่งกำเนิดดาวหางคาบสั้นจำนวนมาก'),
  },
  '#c4d3dc': {
    id: 'frost',
    name: L('Frost-covered KBO', 'วัตถุแถบไคเปอร์ที่มีน้ำค้างแข็ง'),
    what: L('Bright methane and nitrogen frost', 'น้ำค้างแข็งมีเทนและไนโตรเจนสีสว่าง'),
    share: L('Mostly the largest bodies, which can hold on to volatile ices', 'ส่วนใหญ่เป็นวัตถุใหญ่ที่เก็บน้ำแข็งระเหยง่ายไว้ได้'),
    example: L('Makemake, Eris, Pluto’s Sputnik Planitia', 'มาเกมาเก อีริส และที่ราบสปุตนิกบนพลูโต'),
    fact: L('Frost can turn to gas when a body is nearer the Sun and fall back as snow when it moves away.', 'น้ำค้างแข็งระเหิดเป็นก๊าซเมื่อเข้าใกล้ดวงอาทิตย์ และตกกลับเป็นหิมะเมื่อโคจรห่างออกไป'),
  },
  '#7f8fa0': {
    id: 'dark',
    name: L('Neutral-grey KBO', 'วัตถุแถบไคเปอร์สีเทา'),
    what: L('Ice darkened by billions of years of cosmic rays', 'น้ำแข็งที่ถูกรังสีคอสมิกทำให้คล้ำมาหลายพันล้านปี'),
    share: L('Common among scattered and “hot” orbits', 'พบมากในวงโคจรแบบกระจัดกระจายและแบบ "ร้อน"'),
    example: L('Many Centaurs that leak inward toward the giant planets', 'เซนทอร์จำนวนมากที่หลุดเข้ามาใกล้ดาวเคราะห์ยักษ์'),
    fact: L('Gravity nudges from Neptune keep scattering some of these objects inward — some become comets.', 'แรงโน้มถ่วงจากดาวเนปจูนคอยผลักวัตถุเหล่านี้บางส่วนเข้าด้านใน บางดวงกลายเป็นดาวหาง'),
  },
  '#d9c7b8': {
    id: 'red',
    name: L('Ultra-red KBO (tholins)', 'วัตถุแถบไคเปอร์สีแดงจัด (โทลิน)'),
    what: L('Ice coated with reddish organic “tholins” made by sunlight and cosmic rays', 'น้ำแข็งเคลือบสารอินทรีย์สีแดง "โทลิน" ที่แสงแดดและรังสีคอสมิกสร้างขึ้น'),
    share: L('Typical of the undisturbed “cold classical” belt', 'พบมากในแถบ "คลาสสิกเย็น" ที่ไม่ถูกรบกวน'),
    example: L('Arrokoth — visited by New Horizons on 1 Jan 2019', 'อาร์โรคอธ ยาน New Horizons บินผ่านเมื่อ 1 ม.ค. 2019'),
    fact: L('Arrokoth is two lobes that gently merged — the most distant and primitive world ever visited by a spacecraft.', 'อาร์โรคอธคือสองก้อนที่ค่อย ๆ ชนติดกัน เป็นโลกที่ไกลและดั้งเดิมที่สุดที่ยานอวกาศเคยไปเยือน'),
  },
};

export function beltInfo(belt: 'asteroids' | 'kuiper', hex: string, index: number): PickInfo {
  const table = belt === 'asteroids' ? ASTEROID : KUIPER;
  const ty = table[hex] ?? Object.values(table)[0];
  const ast = belt === 'asteroids';
  const rows: InfoRow[] = [
    { label: L('Made of', 'ทำจาก'), value: ty.what },
    { label: L('How common', 'พบบ่อยแค่ไหน'), value: ty.share },
    { label: L('Real example', 'ตัวอย่างจริง'), value: ty.example },
    ast
      ? { label: L('Where', 'อยู่ที่ไหน'), value: L('Main belt, 2.2–3.2 AU — between Mars and Jupiter', 'แถบหลัก 2.2–3.2 AU ระหว่างดาวอังคารกับดาวพฤหัสบดี') }
      : { label: L('Where', 'อยู่ที่ไหน'), value: L('Kuiper Belt, 30–50 AU — beyond Neptune', 'แถบไคเปอร์ 30–50 AU เลยดาวเนปจูนออกไป') },
    ast
      ? { label: L('Spacing', 'ระยะห่าง'), value: L('On average ~1 million km apart — spacecraft cross the belt safely', 'ห่างกันเฉลี่ยราว 1 ล้านกม. ยานอวกาศจึงบินผ่านได้อย่างปลอดภัย') }
      : { label: L('Temperature', 'อุณหภูมิ'), value: L('About −220 °C', 'ราว −220 °C') },
  ];
  return {
    uid: `belt:${belt}:${ty.id}:${index}`,
    bodyId: ast ? 'ceres' : 'pluto',
    icon: 'rock',
    kind: ast ? L('Asteroid belt rock', 'หินในแถบดาวเคราะห์น้อย') : L('Kuiper Belt object', 'วัตถุในแถบไคเปอร์'),
    name: ty.name,
    rows,
    fact: ty.fact,
    source: SRC_BELT,
  };
}

/* ------------------------------------------------------------------ comet */
export function cometInfo(part: 'coma' | 'ion' | 'dust'): PickInfo {
  const kind = L('Part of a comet', 'ส่วนของดาวหาง');
  const base = { bodyId: 'halley', icon: 'comet' as const, kind, source: SRC_COMET };
  if (part === 'coma')
    return {
      ...base,
      uid: 'comet:coma',
      name: L('Coma', 'โคมา (หัวดาวหาง)'),
      rows: [
        { label: L('Made of', 'ทำจาก'), value: L('Water vapour, CO₂, CO and dust boiling off the nucleus', 'ไอน้ำ CO₂ CO และฝุ่นที่เดือดระเหิดออกจากนิวเคลียส') },
        { label: L('Size', 'ขนาด'), value: L('Often 100,000 km+ across — bigger than Jupiter', 'มักกว้างกว่า 100,000 กม. ใหญ่กว่าดาวพฤหัสบดี') },
        { label: L('Halley’s nucleus', 'นิวเคลียสของฮัลเลย์'), value: L('Only ~15 × 8 km, darker than coal', 'เพียงราว 15 × 8 กม. ดำกว่าถ่านหิน') },
      ],
      fact: L('The coma only forms when sunlight warms the icy nucleus — usually inside Jupiter’s orbit.', 'โคมาเกิดขึ้นเมื่อแสงแดดทำให้นิวเคลียสน้ำแข็งอุ่นขึ้น มักเริ่มเมื่อเข้ามาในวงโคจรของดาวพฤหัสบดี'),
    };
  if (part === 'ion')
    return {
      ...base,
      uid: 'comet:ion',
      name: L('Ion (gas) tail', 'หางไอออน (หางก๊าซ)'),
      rows: [
        { label: L('Colour', 'สี'), value: L('Blue — glowing ionised carbon monoxide (CO⁺)', 'สีฟ้า จากคาร์บอนมอนอกไซด์ที่แตกตัวเป็นไอออน (CO⁺) เรืองแสง') },
        { label: L('Direction', 'ทิศทาง'), value: L('Straight away from the Sun, pushed by the solar wind', 'ชี้ตรงออกจากดวงอาทิตย์ ถูกลมสุริยะผลัก') },
        { label: L('Length', 'ความยาว'), value: L('Can exceed 100 million km', 'ยาวได้มากกว่า 100 ล้านกม.') },
      ],
      fact: L('Because it follows the solar wind, the ion tail points away from the Sun even when the comet is moving away — it can lead the comet.', 'เพราะหางไอออนตามลมสุริยะ มันจึงชี้ออกจากดวงอาทิตย์เสมอ แม้ตอนดาวหางกำลังเคลื่อนออก หางจึงนำหน้าดาวหางได้'),
    };
  return {
    ...base,
    uid: 'comet:dust',
    name: L('Dust tail', 'หางฝุ่น'),
    rows: [
      { label: L('Colour', 'สี'), value: L('Yellow-white — sunlight reflected off dust grains', 'สีขาวอมเหลือง จากแสงแดดที่สะท้อนเม็ดฝุ่น') },
      { label: L('Shape', 'รูปร่าง'), value: L('Wide and curved, lagging behind along the orbit', 'กว้างและโค้ง ล้าหลังไปตามวงโคจร') },
      { label: L('Pushed by', 'ถูกผลักโดย'), value: L('The gentle pressure of sunlight itself', 'แรงดันอ่อน ๆ ของแสงอาทิตย์เอง') },
    ],
    fact: L('Earth passes through Halley’s old dust twice a year — that is the Eta Aquariid (May) and Orionid (October) meteor showers.', 'โลกโคจรผ่านฝุ่นเก่าของดาวหางฮัลเลย์ปีละสองครั้ง เกิดเป็นฝนดาวตกอีตาอควอริด (พ.ค.) และโอไรออนิด (ต.ค.)'),
  };
}
