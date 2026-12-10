/**
 * Atmosphere gases: what each one is and what it does on the worlds that have it, plus
 * the cloud layers (top → deep) of worlds with weather. Summarised from NASA Science pages
 * (planet atmospheres, Juno, Cassini, Voyager 2, MESSENGER, Huygens) and the NASA fact sheets.
 */
import type { L10n } from './bodies';

export interface Gas {
  id: string;
  formula: string;
  name: L10n;
  what: L10n;
  /** short note per world (falls back to `what` only) */
  on?: Record<string, L10n>;
  color: string;
}
const L = (en: string, th: string): L10n => ({ en, th });

export const GASES: Record<string, Gas> = {
  H2: {
    id: 'H2', formula: 'H₂', color: '#ff8fd8',
    name: L('Hydrogen (molecular)', 'ไฮโดรเจน (โมเลกุล)'),
    what: L('The lightest and most common substance in the Universe — two hydrogen atoms bonded together.', 'สารที่เบาที่สุดและพบมากที่สุดในเอกภพ คืออะตอมไฮโดรเจนสองตัวจับคู่กัน'),
    on: {
      sun: L('The Sun’s fuel: in the core, hydrogen nuclei fuse into helium and release the energy that lights the Solar System.', 'เชื้อเพลิงของดวงอาทิตย์ ในแกนกลางนิวเคลียสไฮโดรเจนหลอมรวมเป็นฮีเลียมและปล่อยพลังงานที่ส่องสว่างทั้งระบบสุริยะ'),
      jupiter: L('Makes up most of Jupiter. Deep down the pressure squeezes it into liquid “metallic hydrogen” that conducts electricity and powers the giant magnetic field.', 'เป็นส่วนใหญ่ของดาวพฤหัสบดี ลึกลงไปความดันบีบให้กลายเป็น "ไฮโดรเจนโลหะ" เหลวที่นำไฟฟ้าได้ และสร้างสนามแม่เหล็กขนาดยักษ์'),
      saturn: L('Saturn is mostly hydrogen — that is why it is light enough to float in a (very big) bathtub.', 'ดาวเสาร์เป็นไฮโดรเจนเกือบทั้งดวง จึงเบาพอจะลอยน้ำได้ (ถ้ามีอ่างใหญ่พอ)'),
      uranus: L('Forms the outer gas envelope above the icy mantle.', 'เป็นชั้นก๊าซด้านนอกที่ห่อหุ้มชั้นน้ำแข็ง'),
      neptune: L('Forms the outer gas envelope; winds in it reach 2,000 km/h — the fastest in the Solar System.', 'เป็นชั้นก๊าซด้านนอก ลมในชั้นนี้เร็วถึง 2,000 กม./ชม. เร็วที่สุดในระบบสุริยะ'),
    },
  },
  H: {
    id: 'H', formula: 'H', color: '#ffb3e6',
    name: L('Hydrogen atoms', 'อะตอมไฮโดรเจน'),
    what: L('Single hydrogen atoms, mostly delivered by the solar wind.', 'อะตอมไฮโดรเจนเดี่ยว ๆ ส่วนใหญ่มากับลมสุริยะ'),
  },
  He: {
    id: 'He', formula: 'He', color: '#ffe066',
    name: L('Helium', 'ฮีเลียม'),
    what: L('The second-lightest element; it does not react with anything (a “noble” gas).', 'ธาตุที่เบาเป็นอันดับสอง ไม่ทำปฏิกิริยากับอะไรเลย (เป็น "แก๊สเฉื่อย")'),
    on: {
      sun: L('Made in the core from hydrogen. It was discovered in the Sun’s light (1868) before it was found on Earth — “helios” means Sun.', 'สร้างขึ้นในแกนกลางจากไฮโดรเจน ค้นพบในแสงอาทิตย์ (ปี 1868) ก่อนพบบนโลก ชื่อมาจาก "helios" แปลว่าดวงอาทิตย์'),
      saturn: L('Inside Saturn, helium may separate and fall as “helium rain”, releasing heat.', 'ภายในดาวเสาร์ ฮีเลียมอาจแยกตัวและตกลงมาเป็น "ฝนฮีเลียม" ซึ่งปล่อยความร้อนออกมา'),
    },
  },
  CO2: {
    id: 'CO2', formula: 'CO₂', color: '#ffa94d',
    name: L('Carbon dioxide', 'คาร์บอนไดออกไซด์'),
    what: L('A heavy greenhouse gas: it lets sunlight in but traps heat.', 'แก๊สเรือนกระจกที่หนัก ยอมให้แสงแดดผ่านเข้ามาแต่กักความร้อนไว้'),
    on: {
      venus: L('Venus’s air is 96% CO₂ and 90× denser than Earth’s — a runaway greenhouse that keeps the surface at about 465 °C, hotter than Mercury.', 'อากาศของดาวศุกร์เป็น CO₂ 96% และหนาแน่นกว่าโลก 90 เท่า เกิดปรากฏการณ์เรือนกระจกรุนแรงจนพื้นผิวร้อนราว 465 °C ร้อนกว่าดาวพุธ'),
      mars: L('Mars’s air is mostly CO₂ but 100× thinner than Earth’s. In winter part of it freezes into dry-ice polar caps.', 'อากาศดาวอังคารเป็น CO₂ เป็นส่วนใหญ่แต่เบาบางกว่าโลก 100 เท่า ฤดูหนาวบางส่วนแข็งตัวเป็นหมวกขั้วน้ำแข็งแห้ง'),
    },
  },
  N2: {
    id: 'N2', formula: 'N₂', color: '#7ad7ff',
    name: L('Nitrogen', 'ไนโตรเจน'),
    what: L('A calm gas of two nitrogen atoms; it does not burn and barely reacts.', 'แก๊สที่ประกอบด้วยอะตอมไนโตรเจนสองตัว ไม่ติดไฟและแทบไม่ทำปฏิกิริยา'),
    on: {
      earth: L('78% of the air you breathe. Lightning and microbes turn it into nutrients plants need.', 'คือ 78% ของอากาศที่เราหายใจ ฟ้าผ่าและจุลินทรีย์เปลี่ยนมันเป็นธาตุอาหารที่พืชต้องใช้'),
      titan: L('Titan’s air is thicker than Earth’s and mostly nitrogen — you could fly there by flapping wings strapped to your arms.', 'อากาศของไททันหนากว่าโลกและเป็นไนโตรเจนเกือบทั้งหมด ถ้าติดปีกที่แขนก็กระพือบินได้'),
      pluto: L('Pluto’s thin nitrogen air freezes onto the ground as it moves away from the Sun.', 'อากาศไนโตรเจนบาง ๆ ของพลูโตแข็งตัวลงบนพื้นเมื่อโคจรห่างดวงอาทิตย์'),
      triton: L('Nitrogen frost covers Triton; geysers blow dark plumes 8 km high.', 'น้ำค้างแข็งไนโตรเจนปกคลุมไทรทัน น้ำพุร้อนพ่นควันสีดำสูง 8 กม.'),
    },
  },
  O2: {
    id: 'O2', formula: 'O₂', color: '#6ee7a8',
    name: L('Oxygen', 'ออกซิเจน'),
    what: L('The gas animals breathe. It reacts easily, so a lot of it needs something to keep making it.', 'แก๊สที่สัตว์ใช้หายใจ ทำปฏิกิริยาได้ง่าย ถ้าจะมีมาก ๆ ต้องมีอะไรคอยผลิตตลอด'),
    on: {
      earth: L('21% of the air — made by plants, algae and plankton through photosynthesis. No other planet has this much.', '21% ของอากาศ ผลิตโดยพืช สาหร่าย และแพลงก์ตอนผ่านการสังเคราะห์แสง ไม่มีดาวดวงอื่นที่มีมากขนาดนี้'),
      europa: L('A whisper-thin layer made when Jupiter’s radiation splits ice into hydrogen and oxygen — not made by life.', 'ชั้นบางเฉียบที่เกิดเมื่อรังสีจากดาวพฤหัสบดีแยกน้ำแข็งเป็นไฮโดรเจนกับออกซิเจน ไม่ได้เกิดจากสิ่งมีชีวิต'),
      ganymede: L('Made by radiation splitting surface ice; Hubble saw its faint auroras.', 'เกิดจากรังสีแยกน้ำแข็งบนพื้นผิว กล้องฮับเบิลเห็นแสงออโรราจาง ๆ ของมัน'),
    },
  },
  O: { id: 'O', formula: 'O', color: '#8ef0bd', name: L('Oxygen atoms', 'อะตอมออกซิเจน'), what: L('Single oxygen atoms knocked off surface rock by the solar wind and tiny meteorites.', 'อะตอมออกซิเจนเดี่ยวที่ถูกลมสุริยะและอุกกาบาตจิ๋วกระแทกหลุดจากหินบนพื้นผิว') },
  Ar: {
    id: 'Ar', formula: 'Ar', color: '#c9a7ff',
    name: L('Argon', 'อาร์กอน'),
    what: L('A noble gas made slowly by radioactive potassium decaying inside rocks.', 'แก๊สเฉื่อยที่ค่อย ๆ เกิดจากโพแทสเซียมกัมมันตรังสีที่สลายตัวในหิน'),
  },
  Ne: { id: 'Ne', formula: 'Ne', color: '#ff6b6b', name: L('Neon', 'นีออน'), what: L('A noble gas carried in from the solar wind; the Moon holds only a trace.', 'แก๊สเฉื่อยที่มากับลมสุริยะ ดวงจันทร์มีเพียงเล็กน้อย') },
  Na: {
    id: 'Na', formula: 'Na', color: '#ffd23f',
    name: L('Sodium', 'โซเดียม'),
    what: L('A metal atom (the “Na” in table salt) blasted off the ground by sunlight and impacts.', 'อะตอมโลหะ ("Na" ในเกลือแกง) ที่แสงแดดและการพุ่งชนกระเด็นออกจากพื้น'),
    on: { mercury: L('Sunlight pushes Mercury’s sodium into a glowing tail millions of km long.', 'แสงอาทิตย์ผลักโซเดียมของดาวพุธเป็นหางเรืองแสงยาวหลายล้านกิโลเมตร') },
  },
  K: { id: 'K', formula: 'K', color: '#d9a3ff', name: L('Potassium', 'โพแทสเซียม'), what: L('Metal atoms knocked off surface minerals, like sodium.', 'อะตอมโลหะที่หลุดจากแร่บนพื้นผิว เหมือนโซเดียม') },
  CH4: {
    id: 'CH4', formula: 'CH₄', color: '#5ab0ff',
    name: L('Methane', 'มีเทน'),
    what: L('A simple carbon–hydrogen gas (natural gas on Earth). It absorbs red light.', 'แก๊สคาร์บอน–ไฮโดรเจนอย่างง่าย (แก๊สธรรมชาติบนโลก) ดูดกลืนแสงสีแดง'),
    on: {
      uranus: L('Methane soaks up red sunlight, so Uranus looks blue-green.', 'มีเทนดูดแสงแดดสีแดงไว้ ดาวยูเรนัสจึงดูเป็นสีฟ้าอมเขียว'),
      neptune: L('Methane absorbs red light, giving Neptune its blue tint (truly a pale blue, close to Uranus).', 'มีเทนดูดแสงสีแดง ทำให้ดาวเนปจูนมีโทนสีฟ้า (สีจริงเป็นฟ้าอ่อนใกล้เคียงยูเรนัส)'),
      titan: L('On Titan methane plays the role water plays on Earth: clouds, rain, rivers and lakes.', 'บนไททัน มีเทนทำหน้าที่เหมือนน้ำบนโลก มีทั้งเมฆ ฝน แม่น้ำ และทะเลสาบ'),
      saturn: L('A trace gas that helps colour the haze.', 'แก๊สปริมาณน้อยที่ช่วยแต่งสีให้ชั้นหมอก'),
      jupiter: L('A trace gas high in the atmosphere.', 'แก๊สปริมาณน้อยในบรรยากาศชั้นบน'),
    },
  },
  SO2: {
    id: 'SO2', formula: 'SO₂', color: '#f4e04d',
    name: L('Sulfur dioxide', 'ซัลเฟอร์ไดออกไซด์'),
    what: L('A volcanic gas (it smells like a struck match).', 'แก๊สจากภูเขาไฟ (กลิ่นเหมือนไม้ขีดไฟที่เพิ่งจุด)'),
    on: { io: L('Io’s volcanoes keep refilling a thin SO₂ atmosphere that freezes into white-yellow frost at night.', 'ภูเขาไฟของไอโอคอยเติมบรรยากาศ SO₂ บาง ๆ ซึ่งแข็งตัวเป็นน้ำค้างแข็งสีขาวอมเหลืองตอนกลางคืน') },
  },
  CO: { id: 'CO', formula: 'CO', color: '#ff9f6b', name: L('Carbon monoxide', 'คาร์บอนมอนอกไซด์'), what: L('A carbon–oxygen gas that freezes far from the Sun; common in comets and on Pluto.', 'แก๊สคาร์บอน–ออกซิเจนที่แข็งตัวเมื่ออยู่ไกลดวงอาทิตย์ พบมากในดาวหางและบนพลูโต') },
  H2O: {
    id: 'H2O', formula: 'H₂O', color: '#4dd0ff',
    name: L('Water vapour', 'ไอน้ำ'),
    what: L('Water as a gas.', 'น้ำในสถานะแก๊ส'),
    on: {
      enceladus: L('Geysers at the south pole spray ocean water into space; some of it becomes Saturn’s E ring.', 'น้ำพุที่ขั้วใต้พ่นน้ำจากมหาสมุทรออกสู่อวกาศ บางส่วนกลายเป็นวงแหวน E ของดาวเสาร์'),
      ceres: L('Herschel telescope spotted puffs of water vapour coming off Ceres.', 'กล้องเฮอร์เชลตรวจพบไอน้ำพวยพุ่งออกจากเซเรสเป็นครั้งคราว'),
      halley: L('Sunlight warms the nucleus and its ice turns straight into vapour, building the coma.', 'แสงแดดทำให้นิวเคลียสอุ่นขึ้น น้ำแข็งระเหิดเป็นไอโดยตรงและก่อตัวเป็นโคมา'),
    },
  },
};

const TOKENS: [RegExp, string][] = [
  [/CO₂|carbon dioxide/i, 'CO2'],
  [/SO₂/, 'SO2'],
  [/CH₄|methane/i, 'CH4'],
  [/H₂O|water/i, 'H2O'],
  [/H₂(?!O)|hydrogen/i, 'H2'],
  [/\bH\b(?![₂])/, 'H'],
  [/helium|\bHe\b/i, 'He'],
  [/N₂|nitrogen/i, 'N2'],
  [/O₂|oxygen/i, 'O2'],
  [/\bO\b(?![₂])/, 'O'],
  [/\bAr\b|argon/i, 'Ar'],
  [/\bNe\b/, 'Ne'],
  [/\bNa\b/, 'Na'],
  [/\bK\b/, 'K'],
  [/\bCO\b(?![₂])/, 'CO'],
];

/** Gases named in an atmosphere line, in order, with their share when given ("N₂ 78%"). */
export function parseGases(en: string): { gas: Gas; pct?: string }[] {
  const out: { gas: Gas; pct?: string; at: number }[] = [];
  for (const [re, id] of TOKENS) {
    const m = re.exec(en);
    if (!m || out.some((o) => o.gas.id === id)) continue;
    const after = en.slice(m.index + m[0].length, m.index + m[0].length + 8);
    const pct = /^\s*([\d.]+)\s*%/.exec(after)?.[1];
    out.push({ gas: GASES[id], pct, at: m.index });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Cloud / haze layers from the top down. */
export const CLOUDS: Record<string, { name: L10n; what: L10n; color: string }[]> = {
  earth: [
    { name: L('Water clouds (troposphere, 0–12 km)', 'เมฆน้ำ (ชั้นโทรโพสเฟียร์ 0–12 กม.)'), what: L('All our weather happens here.', 'ลมฟ้าอากาศทั้งหมดเกิดในชั้นนี้'), color: '#ffffff' },
    { name: L('Ozone layer (15–35 km)', 'ชั้นโอโซน (15–35 กม.)'), what: L('O₃ that blocks harmful ultraviolet light.', 'O₃ ที่กั้นรังสีอัลตราไวโอเลตอันตราย'), color: '#9fd8ff' },
  ],
  venus: [
    { name: L('Sulfuric-acid clouds (48–70 km)', 'เมฆกรดซัลฟิวริก (48–70 กม.)'), what: L('A bright, unbroken deck that reflects ~75% of sunlight and hides the ground.', 'ชั้นเมฆสว่างปิดทั้งดวง สะท้อนแสงแดดราว 75% และบดบังพื้นผิว'), color: '#ffe3a1' },
    { name: L('Hot CO₂ below the clouds', 'CO₂ ร้อนใต้เมฆ'), what: L('Dense, still and about 465 °C at the ground.', 'หนาแน่น นิ่ง และร้อนราว 465 °C ที่พื้น'), color: '#ff9f43' },
  ],
  mars: [
    { name: L('Water-ice & CO₂-ice clouds', 'เมฆน้ำแข็งและน้ำแข็งแห้ง'), what: L('Thin wispy clouds, sometimes over the big volcanoes.', 'เมฆบางเป็นริ้ว บางครั้งอยู่เหนือภูเขาไฟใหญ่'), color: '#e8f4ff' },
    { name: L('Dust haze', 'หมอกฝุ่น'), what: L('Fine red dust that can grow into planet-wide storms.', 'ฝุ่นแดงละเอียดที่ขยายเป็นพายุทั้งดาวได้'), color: '#e0915a' },
  ],
  jupiter: [
    { name: L('Ammonia-ice clouds (top)', 'เมฆน้ำแข็งแอมโมเนีย (ชั้นบนสุด)'), what: L('The white “zones” you see.', 'คือแถบโซนสีขาวที่เห็น'), color: '#fff4dc' },
    { name: L('Ammonium hydrosulfide clouds', 'เมฆแอมโมเนียมไฮโดรซัลไฟด์'), what: L('Brown-orange; show through in the “belts”.', 'สีน้ำตาลส้ม มองเห็นได้ตรงแถบเข็มขัด'), color: '#c27a45' },
    { name: L('Water clouds (deep)', 'เมฆน้ำ (ชั้นลึก)'), what: L('Juno sees lightning flashing in these deep storms.', 'ยาน Juno เห็นฟ้าแลบในพายุชั้นลึกนี้'), color: '#7fb4e0' },
  ],
  saturn: [
    { name: L('Haze + ammonia-ice clouds', 'หมอกและเมฆน้ำแข็งแอมโมเนีย'), what: L('A thick haze makes Saturn’s bands softer than Jupiter’s.', 'หมอกหนาทำให้แถบของดาวเสาร์ดูนุ่มกว่าของดาวพฤหัสบดี'), color: '#f6e2b5' },
    { name: L('Ammonium hydrosulfide clouds', 'เมฆแอมโมเนียมไฮโดรซัลไฟด์'), what: L('Deeper, darker clouds.', 'เมฆที่ลึกและเข้มกว่า'), color: '#c99a5b' },
    { name: L('Water clouds (deep)', 'เมฆน้ำ (ชั้นลึก)'), what: L('Home of giant storms like the 2010 “Great White Spot”.', 'แหล่งพายุยักษ์ เช่น "จุดขาวใหญ่" ปี 2010'), color: '#8ab3d1' },
  ],
  uranus: [
    { name: L('Methane-ice clouds (top)', 'เมฆน้ำแข็งมีเทน (ชั้นบน)'), what: L('Occasional bright streaks.', 'ริ้วสว่างที่ปรากฏเป็นครั้งคราว'), color: '#e6fbff' },
    { name: L('Hydrogen-sulfide clouds', 'เมฆไฮโดรเจนซัลไฟด์'), what: L('The gas that smells of rotten eggs.', 'แก๊สที่มีกลิ่นเหมือนไข่เน่า'), color: '#b9e3e6' },
  ],
  neptune: [
    { name: L('Methane-ice clouds (top)', 'เมฆน้ำแข็งมีเทน (ชั้นบน)'), what: L('Fast white “scooter” clouds.', 'เมฆขาวที่เคลื่อนเร็ว ("สกู๊ตเตอร์")'), color: '#ffffff' },
    { name: L('Hydrogen-sulfide clouds', 'เมฆไฮโดรเจนซัลไฟด์'), what: L('Below; dark storms like the Great Dark Spot form here.', 'อยู่ลึกลงไป พายุมืดอย่าง "จุดมืดใหญ่" เกิดที่ชั้นนี้'), color: '#5b7fd8' },
  ],
  titan: [{ name: L('Orange organic haze', 'หมอกสารอินทรีย์สีส้ม'), what: L('Sunlight breaks methane into complex organics (tholins) that hide the surface.', 'แสงแดดแยกมีเทนเป็นสารอินทรีย์ซับซ้อน (โทลิน) ที่บดบังพื้นผิว'), color: '#e39b3f' }],
  sun: [
    { name: L('Corona (outer atmosphere)', 'โคโรนา (บรรยากาศชั้นนอก)'), what: L('Over 1,000,000 °C — far hotter than the surface, a mystery Parker Solar Probe studies.', 'ร้อนกว่า 1,000,000 °C ร้อนกว่าพื้นผิวมาก เป็นปริศนาที่ยาน Parker Solar Probe กำลังศึกษา'), color: '#fff3c4' },
    { name: L('Chromosphere', 'โครโมสเฟียร์'), what: L('A thin pink-red layer seen during eclipses.', 'ชั้นบางสีชมพูแดงที่เห็นตอนเกิดสุริยุปราคา'), color: '#ff7a8a' },
  ],
};
