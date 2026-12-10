/**
 * Colour key: what each painted colour on a world stands for.
 * Keys follow the paint recipe (src/bodies/recipes.ts): p0…pN = palette dark → light,
 * fd / fl = dark / light feature colour, cap = polar cap, ck = crack lines.
 * Meanings are summarised from NASA Science / NASA–JPL mission pages (Juno, Cassini, Voyager,
 * MRO, LRO, MESSENGER, Dawn, New Horizons). The colours are stylised, so each entry says what
 * kind of ground, cloud or ice that shade represents — not an exact photo colour.
 */
import type { L10n } from './bodies';
import { RECIPES } from '../bodies/recipes';

export interface ColourMeaning {
  name: L10n;
  what: L10n;
}
type Key = string;
const C = (en: string, th: string, wEn: string, wTh: string): ColourMeaning => ({ name: { en, th }, what: { en: wEn, th: wTh } });

const KEY: Record<string, Record<Key, ColourMeaning>> = {
  mercury: {
    p0: C('Low-reflectance material', 'วัสดุสะท้อนแสงต่ำ', 'Very dark rock rich in graphite (carbon) dug up from deep below by impacts — MESSENGER found it.', 'หินสีเข้มมากที่มีแกรไฟต์ (คาร์บอน) สูง ถูกขุดขึ้นมาจากชั้นลึกโดยการพุ่งชน ยาน MESSENGER ค้นพบ'),
    p1: C('Dark intercrater plains', 'ที่ราบสีเข้มระหว่างหลุม', 'Old, heavily cratered ground covered in dark dust.', 'พื้นโบราณที่มีหลุมหนาแน่น ปกคลุมด้วยฝุ่นสีเข้ม'),
    p2: C('Cratered regolith', 'ดินหินคลุกฝุ่น (รีโกลิท)', 'Loose broken rock and dust made by billions of years of impacts.', 'เศษหินและฝุ่นร่วนที่เกิดจากการพุ่งชนนับพันล้านปี'),
    p3: C('Smooth volcanic plains', 'ที่ราบลาวาเรียบ', 'Brighter plains of ancient lava flows that filled low ground.', 'ที่ราบสีสว่างกว่าจากลาวาโบราณที่ไหลมาเติมที่ลุ่ม'),
    p4: C('Fresh bright ejecta', 'เศษหินสดสีสว่าง', 'Young crater rays and "hollows" — freshly exposed rock that has not darkened yet.', 'รัศมีหลุมอายุน้อยและ "แอ่งกลวง" หินที่เพิ่งเปิดหน้าและยังไม่ถูกแดดทำให้คล้ำ'),
    fd: C('Dark crater floor', 'พื้นหลุมสีเข้ม', 'Shadowed or carbon-rich floors of large craters and basins.', 'พื้นหลุมหรือแอ่งขนาดใหญ่ที่อยู่ในเงาหรือมีคาร์บอนสูง'),
    fl: C('Bright crater rays', 'รัศมีหลุมสีสว่าง', 'Streaks of fine debris thrown out by a young impact.', 'ริ้วเศษหินละเอียดที่กระเด็นออกจากการพุ่งชนอายุน้อย'),
  },
  venus: {
    p0: C('Lowland lava plains', 'ที่ราบลาวาต่ำ', 'Smooth volcanic plains that cover most of Venus. (Surface colours follow Magellan radar maps — the real surface is hidden under clouds.)', 'ที่ราบภูเขาไฟเรียบที่ปกคลุมดาวศุกร์ส่วนใหญ่ (สีพื้นผิวอิงแผนที่เรดาร์ของยาน Magellan เพราะพื้นจริงถูกเมฆบัง)'),
    p1: C('Rolling plains', 'ที่ราบลูกคลื่น', 'Gently rolling lava plains with wrinkle ridges.', 'ที่ราบลาวาเป็นลูกคลื่นพร้อมสันรอยย่น'),
    p2: C('Volcanic rises', 'เนินภูเขาไฟ', 'Broad rises built by lava; radar shows them a little rougher.', 'เนินกว้างที่ลาวาก่อตัว เรดาร์เห็นผิวขรุขระขึ้น'),
    p3: C('Highland plateaus', 'ที่ราบสูง', 'Raised, folded "tessera" terrain — some of the oldest ground on Venus.', 'ภูมิประเทศ "เทสเซรา" ที่ยกตัวและพับย่น เป็นพื้นที่เก่าแก่ที่สุดของดาวศุกร์'),
    p4: C('Radar-bright mountains', 'ภูเขาสะท้อนเรดาร์', 'Rough, high ground that bounces radar back brightly — mountain tops may be coated in metallic "snow".', 'พื้นสูงขรุขระที่สะท้อนเรดาร์แรง ยอดเขาอาจเคลือบด้วย "หิมะโลหะ"'),
    fd: C('Lava flow', 'ธารลาวา', 'Dark, smooth young lava.', 'ลาวาอายุน้อยสีเข้มและเรียบ'),
    fl: C('Rough volcano flanks', 'ไหล่ภูเขาไฟขรุขระ', 'Rough lava fields around large volcanoes.', 'ทุ่งลาวาขรุขระรอบภูเขาไฟใหญ่'),
  },
  moon: {
    p0: C('Mare basalt', 'หินบะซอลต์ทะเลจันทร์', 'Dark, iron-rich lava that flooded giant impact basins 3–3.5 billion years ago — the "seas" you see from Earth.', 'ลาวาสีเข้มที่มีเหล็กสูง ไหลท่วมแอ่งพุ่งชนยักษ์เมื่อ 3–3.5 พันล้านปีก่อน คือ "ทะเล" ที่เห็นจากโลก'),
    p1: C('Mare edge', 'ขอบทะเลจันทร์', 'Thin basalt mixed with highland dust.', 'บะซอลต์บาง ๆ ปนฝุ่นจากที่ราบสูง'),
    p2: C('Lunar regolith', 'ดินดวงจันทร์ (รีโกลิท)', 'Powdery soil of crushed rock and glass beads, a few metres deep.', 'ดินเป็นผงจากหินบดและเม็ดแก้ว ลึกไม่กี่เมตร'),
    p3: C('Highland anorthosite', 'หินแอนอร์โทไซต์ที่ราบสูง', 'Bright, light rock from the Moon’s first crust.', 'หินสีอ่อนสว่างจากเปลือกแรกของดวงจันทร์'),
    p4: C('Fresh crater material', 'วัสดุหลุมใหม่', 'Recently exposed rock — bright because sunlight and solar wind haven’t darkened it yet.', 'หินที่เพิ่งเปิดหน้า สว่างเพราะแสงแดดและลมสุริยะยังไม่ทำให้คล้ำ'),
    fd: C('Mare (lava sea)', 'ทะเลลาวา', 'Dark basalt lava plain.', 'ที่ราบลาวาบะซอลต์สีเข้ม'),
    fl: C('Crater rays', 'รัศมีหลุม', 'Bright streaks of debris from young craters like Tycho.', 'ริ้วเศษหินสว่างจากหลุมอายุน้อยอย่างทิโค'),
  },
  mars: {
    p0: C('Dark basaltic sand', 'ทรายบะซอลต์สีเข้ม', 'Volcanic sand and rock with little dust on top — dark regions such as Syrtis Major.', 'ทรายและหินภูเขาไฟที่มีฝุ่นปกคลุมน้อย เช่นบริเวณซีร์ทิสเมเจอร์'),
    p1: C('Iron-stained rock', 'หินคราบสนิมเหล็ก', 'Rock coated with a thin layer of iron oxide.', 'หินที่เคลือบด้วยออกไซด์ของเหล็กบาง ๆ'),
    p2: C('Rusty dust', 'ฝุ่นสนิม', 'Fine dust of iron oxide (rust) — the reason Mars looks red.', 'ฝุ่นละเอียดจากออกไซด์ของเหล็ก (สนิม) คือเหตุผลที่ดาวอังคารเป็นสีแดง'),
    p3: C('Orange dust plains', 'ที่ราบฝุ่นสีส้ม', 'Wide plains blanketed by wind-blown dust.', 'ที่ราบกว้างที่ถูกฝุ่นจากลมปกคลุม'),
    p4: C('Thick bright dust', 'ฝุ่นหนาสีสว่าง', 'Deep deposits of very fine, bright dust (e.g. around Tharsis and Arabia).', 'ชั้นฝุ่นละเอียดสีสว่างที่สะสมหนา (เช่นรอบทาร์ซิสและอาระเบีย)'),
    fd: C('Dark albedo feature', 'บริเวณสีเข้ม', 'Exposed volcanic rock swept clean of dust by winds.', 'หินภูเขาไฟที่ลมพัดฝุ่นออกไป'),
    fl: C('Bright dust / frost', 'ฝุ่นสว่าง / น้ำค้างแข็ง', 'Bright dust or seasonal frost.', 'ฝุ่นสีสว่างหรือน้ำค้างแข็งตามฤดูกาล'),
    cap: C('Polar ice cap', 'แผ่นน้ำแข็งขั้วโลก', 'Water ice topped in winter by a layer of frozen carbon dioxide (dry ice).', 'น้ำแข็ง (น้ำ) ที่ในฤดูหนาวมีน้ำแข็งแห้ง (CO₂ แข็ง) ปิดทับ'),
  },
  jupiter: {
    p0: C('Dark brown belt', 'แถบเข็มขัดน้ำตาลเข้ม', 'Deep, warm cloud layer (ammonium hydrosulfide) where gas sinks; the brown colour comes from "chromophores" — compounds possibly with sulfur or phosphorus changed by sunlight.', 'ชั้นเมฆลึกและอุ่น (แอมโมเนียมไฮโดรซัลไฟด์) ที่ก๊าซจมตัว สีน้ำตาลมาจาก "โครโมฟอร์" สารที่อาจมีกำมะถันหรือฟอสฟอรัสซึ่งถูกแสงแดดเปลี่ยน'),
    p1: C('Brown belt', 'แถบเข็มขัดน้ำตาล', 'A "belt": sinking gas clears the high clouds so we see deeper, darker clouds.', '"แถบเข็มขัด" ก๊าซที่จมตัวทำให้เมฆชั้นบนบางลง จึงเห็นเมฆชั้นลึกที่เข้มกว่า'),
    p2: C('Tan turbulence', 'แถบสีแทนปั่นป่วน', 'Where belts and zones shear past each other and mix.', 'บริเวณที่แถบเข็มขัดและแถบโซนเฉือนผ่านกันและผสมกัน'),
    p3: C('Cream zone', 'แถบโซนสีครีม', 'A "zone": rising gas cools and forms high ammonia-ice clouds.', '"แถบโซน" ก๊าซลอยตัวเย็นลงจนเกิดเมฆน้ำแข็งแอมโมเนียระดับสูง'),
    p4: C('White zone', 'แถบโซนสีขาว', 'The highest, freshest ammonia-ice clouds.', 'เมฆน้ำแข็งแอมโมเนียที่สูงและใหม่ที่สุด'),
    p5: C('Orange-red haze', 'หมอกสีส้มแดง', 'Reddish chromophore haze — the same colouring as the Great Red Spot.', 'หมอกโครโมฟอร์สีแดง สีเดียวกับจุดแดงใหญ่'),
    fd: C('Great Red Spot red', 'สีแดงของจุดแดงใหญ่', 'A storm wider than Earth; its red may come from molecules broken apart by sunlight at the top of the storm.', 'พายุที่กว้างกว่าโลก สีแดงอาจมาจากโมเลกุลที่ถูกแสงแดดแตกตัวบนยอดพายุ'),
    fl: C('White oval storm', 'พายุวงรีสีขาว', 'High-pressure storms (anticyclones) topped by bright ammonia clouds.', 'พายุความกดอากาศสูง (แอนติไซโคลน) ยอดเป็นเมฆแอมโมเนียสว่าง'),
  },
  saturn: {
    p0: C('Deep cloud belt', 'แถบเมฆชั้นลึก', 'Deeper clouds seen through gaps in Saturn’s haze.', 'เมฆชั้นลึกที่เห็นผ่านช่องในหมอกของดาวเสาร์'),
    p1: C('Tan belt', 'แถบสีแทน', 'A belt of sinking gas, muted by haze above.', 'แถบก๊าซจมตัว สีหม่นเพราะหมอกด้านบน'),
    p2: C('Golden haze', 'หมอกสีทอง', 'A layer of photochemical haze over the ammonia clouds — why Saturn looks butterscotch rather than striped.', 'ชั้นหมอกจากปฏิกิริยาแสงเหนือเมฆแอมโมเนีย ทำให้ดาวเสาร์ดูเป็นสีบัตเตอร์สก็อตมากกว่าเป็นริ้ว'),
    p3: C('Pale zone', 'แถบโซนสีอ่อน', 'Rising gas with high ammonia-ice clouds.', 'ก๊าซลอยตัวพร้อมเมฆน้ำแข็งแอมโมเนียระดับสูง'),
    p4: C('Bright zone', 'แถบโซนสว่าง', 'The highest clouds; giant white storms erupt here roughly every 30 years.', 'เมฆชั้นสูงสุด พายุขาวยักษ์ปะทุขึ้นราวทุก 30 ปี'),
    fd: C('Dark storm', 'พายุสีเข้ม', 'Storm systems that dig into deeper cloud layers.', 'ระบบพายุที่ลึกลงไปในชั้นเมฆ'),
    fl: C('White storm', 'พายุสีขาว', 'Fresh ammonia ice thrown up by a big storm.', 'น้ำแข็งแอมโมเนียใหม่ที่พายุใหญ่ดันขึ้นมา'),
  },
  uranus: {
    p0: C('Deep teal', 'ฟ้าอมเขียวเข้ม', 'Looking deeper: the longer the light travels through methane, the more red is absorbed — so deep air looks blue-green.', 'มองลงไปลึกกว่า แสงยิ่งผ่านมีเทนนาน สีแดงยิ่งถูกดูดกลืน อากาศชั้นลึกจึงเป็นสีฟ้าอมเขียว'),
    p1: C('Cyan (methane)', 'ฟ้าน้ำทะเล (มีเทน)', 'Methane gas absorbing red light above a cloud deck of hydrogen sulfide.', 'ก๊าซมีเทนดูดกลืนแสงสีแดง เหนือชั้นเมฆไฮโดรเจนซัลไฟด์'),
    p2: C('Light cyan', 'ฟ้าอ่อน', 'A thin haze layer over the methane.', 'ชั้นหมอกบาง ๆ เหนือมีเทน'),
    p3: C('Pastel aqua', 'ฟ้าพาสเทล', 'Thicker haze of tiny particles that whitens the colour.', 'หมอกอนุภาคเล็กที่หนาขึ้น ทำให้สีจางลงเป็นพาสเทล'),
    p4: C('Polar haze (near white)', 'หมอกขั้วโลก (เกือบขาว)', 'The bright polar cap of haze that grows during Uranus’s 21-year summer.', 'หมวกหมอกสว่างที่ขั้ว ก่อตัวในฤดูร้อนยาว 21 ปีของดาวยูเรนัส'),
    fd: C('Dark spot', 'จุดมืด', 'A rare dark vortex (one was seen by Hubble in 2006).', 'พายุหมุนมืดที่พบได้ยาก (กล้องฮับเบิลเห็นหนึ่งจุดในปี 2006)'),
    fl: C('Bright methane clouds', 'เมฆมีเทนสว่าง', 'High clouds of methane ice catching sunlight.', 'เมฆน้ำแข็งมีเทนระดับสูงที่สะท้อนแสงแดด'),
  },
  neptune: {
    p0: C('Deep navy', 'น้ำเงินกรมท่า', 'The deep atmosphere — methane absorbs red light. (Voyager images were contrast-boosted; Neptune’s true colour is close to Uranus’s, only slightly bluer.)', 'บรรยากาศชั้นลึก มีเทนดูดกลืนแสงสีแดง (ภาพจากวอยเอเจอร์ถูกเร่งความต่างสี สีจริงของเนปจูนใกล้เคียงยูเรนัส เพียงน้ำเงินกว่าเล็กน้อย)'),
    p1: C('Royal blue', 'น้ำเงินเข้ม', 'Methane-rich air above the main cloud deck.', 'อากาศที่มีมีเทนสูงเหนือชั้นเมฆหลัก'),
    p2: C('Blue bands', 'แถบสีน้ำเงิน', 'Cloud bands stretched by winds of over 2,000 km/h.', 'แถบเมฆที่ถูกลมความเร็วกว่า 2,000 กม./ชม. ยืดออก'),
    p3: C('Light blue', 'ฟ้าอ่อน', 'A thin layer of haze.', 'ชั้นหมอกบาง ๆ'),
    p4: C('Pale blue', 'ฟ้าซีด', 'High, hazy bands near the cloud tops.', 'แถบหมอกระดับสูงใกล้ยอดเมฆ'),
    fd: C('Great Dark Spot', 'จุดมืดใหญ่', 'A huge storm system that comes and goes (Voyager 2 saw one in 1989).', 'ระบบพายุขนาดใหญ่ที่เกิดแล้วหายไป (วอยเอเจอร์ 2 เห็นในปี 1989)'),
    fl: C('White "scooter" clouds', 'เมฆขาว "สกู๊ตเตอร์"', 'Bright methane-ice clouds racing around the planet.', 'เมฆน้ำแข็งมีเทนสว่างที่วิ่งรอบดาวอย่างรวดเร็ว'),
  },
  io: {
    p0: C('Brown sulfur compounds', 'สารประกอบกำมะถันสีน้ำตาล', 'Older, darker sulfur deposits.', 'ชั้นกำมะถันเก่าที่สีคล้ำลง'),
    p1: C('Ochre sulfur', 'กำมะถันสีเหลืองอมน้ำตาล', 'Sulfur mixed with silicate dust from eruptions.', 'กำมะถันปนฝุ่นซิลิเกตจากการปะทุ'),
    p2: C('Yellow sulfur', 'กำมะถันสีเหลือง', 'Sulfur frost and lava — Io is the most volcanic place in the Solar System.', 'น้ำค้างแข็งและลาวากำมะถัน ไอโอเป็นที่ที่ภูเขาไฟคุกรุ่นที่สุดในระบบสุริยะ'),
    p3: C('Pale yellow frost', 'น้ำค้างแข็งสีเหลืองอ่อน', 'Sulfur dioxide frost mixed with sulfur.', 'น้ำค้างแข็งซัลเฟอร์ไดออกไซด์ปนกำมะถัน'),
    p4: C('White SO₂ frost', 'น้ำค้างแข็ง SO₂ สีขาว', 'Fresh sulfur dioxide snow from volcanic plumes.', 'หิมะซัลเฟอร์ไดออกไซด์ใหม่จากพวยภูเขาไฟ'),
    fd: C('Black lava / vent', 'ลาวาดำ / ปล่องภูเขาไฟ', 'Hot silicate lava lakes and volcanic vents.', 'ทะเลสาบลาวาซิลิเกตร้อนและปล่องภูเขาไฟ'),
    fl: C('Red-orange sulfur', 'กำมะถันสีส้มแดง', 'Short-lived red sulfur rings around active volcanoes like Pele.', 'วงกำมะถันสีแดงอายุสั้นรอบภูเขาไฟที่ยังคุกรุ่นอย่างเปเล'),
  },
  europa: {
    p0: C('Salt-stained ice', 'น้ำแข็งคราบเกลือ', 'Ice tinted brown by salts and sulfur that rose from below or rained in from Io.', 'น้ำแข็งที่มีสีน้ำตาลจากเกลือและกำมะถันที่ขึ้นมาจากข้างล่างหรือตกมาจากไอโอ'),
    p1: C('Tan ice', 'น้ำแข็งสีแทน', 'Mixed ice and salts.', 'น้ำแข็งผสมเกลือ'),
    p2: C('Cream ice', 'น้ำแข็งสีครีม', 'Water ice slightly darkened by radiation.', 'น้ำแข็งที่คล้ำลงเล็กน้อยจากรังสี'),
    p3: C('Clean water ice', 'น้ำแข็งบริสุทธิ์', 'Ice shell over a hidden salty ocean.', 'เปลือกน้ำแข็งที่มีมหาสมุทรน้ำเค็มซ่อนอยู่ข้างใต้'),
    p4: C('Fresh bright ice', 'น้ำแข็งใหม่สว่าง', 'Young, clean ice surface.', 'ผิวน้ำแข็งอายุน้อยและสะอาด'),
    ck: C('Reddish lineae (cracks)', 'รอยแตก (ไลนีอี) สีแดง', 'Cracks in the ice shell, stained by salts from the ocean below.', 'รอยแตกของเปลือกน้ำแข็ง มีคราบเกลือจากมหาสมุทรด้านล่าง'),
    fd: C('Chaos terrain', 'ภูมิประเทศโกลาหล', 'Jumbled ice blocks where the shell broke up and refroze.', 'ก้อนน้ำแข็งระเกะระกะในที่ที่เปลือกแตกแล้วแข็งตัวใหม่'),
    fl: C('Fresh ice', 'น้ำแข็งใหม่', 'Bright new ice.', 'น้ำแข็งใหม่สีสว่าง'),
  },
  ganymede: {
    p0: C('Dark ancient terrain', 'ภูมิประเทศเก่าสีเข้ม', 'Old, crater-covered crust darkened by dust (about 1/3 of the surface).', 'เปลือกเก่าที่มีหลุมเต็ม คล้ำเพราะฝุ่น (ราว 1/3 ของพื้นผิว)'),
    p2: C('Mixed ice and rock', 'น้ำแข็งปนหิน', 'Ice mixed with rocky dust.', 'น้ำแข็งที่ปนฝุ่นหิน'),
    p4: C('Bright grooved terrain', 'ภูมิประเทศร่องสว่าง', 'Younger ice pulled into long grooves and ridges.', 'น้ำแข็งอายุน้อยที่ถูกดึงเป็นร่องและสันยาว'),
  },
  callisto: {
    p0: C('Dark dusty surface', 'พื้นผิวฝุ่นสีเข้ม', 'Dark, rock-rich dust covering one of the most cratered surfaces known.', 'ฝุ่นสีเข้มที่มีหินมาก ปกคลุมหนึ่งในพื้นผิวที่มีหลุมมากที่สุด'),
    p4: C('Bright icy crater', 'หลุมน้ำแข็งสว่าง', 'Clean ice exposed by impacts.', 'น้ำแข็งสะอาดที่ถูกการพุ่งชนเปิดหน้า'),
  },
  titan: {
    p0: C('Orange haze (tholins)', 'หมอกสีส้ม (โธลิน)', 'Thick haze of organic molecules made by sunlight acting on methane.', 'หมอกหนาของโมเลกุลอินทรีย์ที่เกิดจากแสงแดดกระทำต่อมีเทน'),
    p2: C('Organic dust plains', 'ที่ราบฝุ่นอินทรีย์', 'Plains coated with organic "snow" settling out of the haze.', 'ที่ราบที่ถูกเคลือบด้วย "หิมะ" อินทรีย์ที่ตกลงมาจากหมอก'),
    p4: C('Bright icy highlands', 'ที่ราบสูงน้ำแข็งสว่าง', 'Water-ice bedrock hills washed by methane rain.', 'เนินชั้นหินน้ำแข็งที่ถูกฝนมีเทนชะล้าง'),
    fd: C('Dark dunes / seas', 'เนินทรายมืด / ทะเลสาบ', 'Dunes of organic sand near the equator, and liquid methane–ethane seas near the poles.', 'เนินทรายอินทรีย์ใกล้เส้นศูนย์สูตร และทะเลมีเทน-อีเทนเหลวใกล้ขั้ว'),
    fl: C('Bright terrain', 'ภูมิประเทศสว่าง', 'Highlands such as Xanadu.', 'ที่ราบสูงอย่างซานาดู'),
  },
  enceladus: {
    p0: C('Shaded ice', 'น้ำแข็งในเงา', 'Clean water ice — Enceladus reflects about 80% of sunlight, the brightest world in the Solar System.', 'น้ำแข็งสะอาด เอนเซลาดัสสะท้อนแสงแดดราว 80% สว่างที่สุดในระบบสุริยะ'),
    p4: C('Fresh snow', 'หิมะใหม่', 'Ice grains from its geysers falling back as snow.', 'เกล็ดน้ำแข็งจากน้ำพุร้อนที่ตกกลับลงมาเป็นหิมะ'),
    ck: C('"Tiger stripes"', '"ลายเสือ"', 'Warm fractures at the south pole that spray water from an underground ocean.', 'รอยแยกอุ่นที่ขั้วใต้ ซึ่งพ่นน้ำจากมหาสมุทรใต้ดิน'),
    fd: C('Blue-tinted fresh ice', 'น้ำแข็งใหม่อมฟ้า', 'Coarse-grained fresh ice near the fractures.', 'น้ำแข็งใหม่เม็ดหยาบใกล้รอยแยก'),
  },
  pluto: {
    p0: C('Dark red tholins', 'โธลินสีแดงเข้ม', 'Organic material made by sunlight and cosmic rays on methane ice (e.g. the dark Cthulhu region).', 'สารอินทรีย์ที่เกิดจากแสงแดดและรังสีคอสมิกกระทำต่อน้ำแข็งมีเทน (เช่นบริเวณมืดคธูลู)'),
    p2: C('Mixed ices', 'น้ำแข็งผสม', 'Nitrogen, methane and carbon monoxide ice with some tholins.', 'น้ำแข็งไนโตรเจน มีเทน และคาร์บอนมอนอกไซด์ ปนโธลินเล็กน้อย'),
    p4: C('Bright nitrogen ice', 'น้ำแข็งไนโตรเจนสว่าง', 'Fresh nitrogen ice, like the "heart" Sputnik Planitia.', 'น้ำแข็งไนโตรเจนใหม่ อย่าง "หัวใจ" สปุตนิกพลานิเทีย'),
  },
  ceres: {
    p0: C('Dark carbon-rich crust', 'เปลือกสีเข้มที่มีคาร์บอน', 'Clays and carbon compounds — Ceres reflects only ~9% of light.', 'ดินเหนียวและสารประกอบคาร์บอน เซเรสสะท้อนแสงเพียงราว 9%'),
    fl: C('Bright salt deposits', 'คราบเกลือสว่าง', 'Sodium carbonate left by salty water that seeped up (Occator crater).', 'โซเดียมคาร์บอเนตที่เหลือจากน้ำเกลือที่ซึมขึ้นมา (หลุมออคคาเทอร์)'),
  },
  triton: {
    p2: C('Pinkish nitrogen ice', 'น้ำแข็งไนโตรเจนอมชมพู', 'Nitrogen and methane frost tinted by organic material.', 'น้ำค้างแข็งไนโตรเจนและมีเทน แต้มสีด้วยสารอินทรีย์'),
    fd: C('Dark plume streaks', 'ริ้วพวยสีเข้ม', 'Dust left by nitrogen geysers, blown downwind.', 'ฝุ่นที่น้ำพุไนโตรเจนพ่นออกมาและถูกลมพัดไป'),
  },
  charon: {
    p2: C('Grey water ice', 'น้ำแข็งสีเทา', 'Charon’s surface is mostly water ice.', 'พื้นผิวคารอนส่วนใหญ่เป็นน้ำแข็ง'),
    fd: C('Red polar cap', 'หมวกขั้วสีแดง', 'Methane escaping from Pluto freezes at Charon’s pole and is turned red by sunlight (Mordor Macula).', 'มีเทนที่หลุดจากพลูโตไปแข็งตัวที่ขั้วของคารอน แล้วแสงแดดเปลี่ยนเป็นสีแดง (มอร์ดอร์มาคิวลา)'),
  },
  halley: {
    p0: C('Very dark crust', 'เปลือกดำสนิท', 'One of the darkest surfaces known (~4% reflectance): dust and organics left as ice sublimates.', 'หนึ่งในพื้นผิวที่ดำที่สุด (สะท้อนแสงราว 4%) คือฝุ่นและสารอินทรีย์ที่เหลือหลังน้ำแข็งระเหิด'),
  },
};

const GENERIC: Record<string, ColourMeaning[]> = {
  rocky: [
    C('Dark rock', 'หินสีเข้ม', 'Old, dark rock or shadowed crater floors.', 'หินเก่าสีเข้ม หรือพื้นหลุมในเงา'),
    C('Regolith', 'ดินหิน (รีโกลิท)', 'Loose dust and broken rock from countless impacts.', 'ฝุ่นและเศษหินร่วนจากการพุ่งชนนับไม่ถ้วน'),
    C('Bright rock', 'หินสว่าง', 'Brighter, younger material exposed by impacts.', 'วัสดุอายุน้อยสีสว่างที่ถูกการพุ่งชนเปิดหน้า'),
  ],
  ice: [
    C('Darker ice', 'น้ำแข็งสีเข้ม', 'Ice darkened by dust, organics or radiation.', 'น้ำแข็งที่คล้ำเพราะฝุ่น สารอินทรีย์ หรือรังสี'),
    C('Ice', 'น้ำแข็ง', 'Mostly frozen water (or nitrogen/methane far from the Sun).', 'ส่วนใหญ่เป็นน้ำแข็ง (หรือไนโตรเจน/มีเทนเมื่ออยู่ไกลดวงอาทิตย์)'),
    C('Fresh ice / frost', 'น้ำแข็งใหม่ / น้ำค้างแข็ง', 'Clean, recently deposited frost.', 'น้ำค้างแข็งสะอาดที่เพิ่งสะสม'),
  ],
  gas: [
    C('Belt', 'แถบเข็มขัด', 'Sinking gas, deeper and darker clouds.', 'ก๊าซจมตัว เมฆลึกและเข้มกว่า'),
    C('Mixed band', 'แถบผสม', 'Belts and zones mixing.', 'แถบเข็มขัดและแถบโซนผสมกัน'),
    C('Zone', 'แถบโซน', 'Rising gas with high, bright clouds.', 'ก๊าซลอยตัวพร้อมเมฆสูงสว่าง'),
  ],
};

export interface ColourEntry extends ColourMeaning {
  key: Key;
  hex: string;
}

/** All painted colours of a body, with meanings, in legend order. */
export function colourKey(bodyId: string): ColourEntry[] {
  const r = RECIPES[bodyId];
  if (!r || r.type === 'clouds' || r.type === 'sun') return [];
  const own = KEY[bodyId] ?? {};
  const generic = GENERIC[r.type === 'venus' ? 'rocky' : r.type] ?? GENERIC.rocky;
  const out: ColourEntry[] = [];
  const n = r.palette.length;
  r.palette.forEach((hex, i) => {
    const key = `p${i}`;
    const m = own[key] ?? generic[Math.min(generic.length - 1, Math.round((i / Math.max(1, n - 1)) * (generic.length - 1)))];
    out.push({ key, hex, ...m });
  });
  const extra: [Key, string | undefined][] = [
    ['fd', r.featureDark],
    ['fl', r.featureLight],
    ['cap', r.cap?.color],
    ['ck', r.cracks],
  ];
  for (const [key, hex] of extra) if (hex && own[key]) out.push({ key, hex, ...own[key] });
  return out;
}

const rgb = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

/** Nearest legend entry to a sampled colour (RGB distance). */
export function classifyColour(bodyId: string, sample: [number, number, number]): ColourEntry | null {
  const key = colourKey(bodyId);
  let best: ColourEntry | null = null;
  let bd = Infinity;
  for (const e of key) {
    const [r, g, b] = rgb(e.hex);
    const d = (r - sample[0]) ** 2 * 0.3 + (g - sample[1]) ** 2 * 0.59 + (b - sample[2]) ** 2 * 0.11;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

const lum = (c: [number, number, number]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const hex2 = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/**
 * A small patch of painted pixels → the colour that wins the vote, plus the actual
 * average shade of the winning pixels (for the swatch). Ink outlines are ignored.
 */
export function classifyPatch(bodyId: string, px: [number, number, number][]): { entry: ColourEntry; hex: string } | null {
  if (!px.length || !colourKey(bodyId).length) return null;
  const inked = px.filter((c) => lum(c) > 22);
  const use = inked.length > px.length * 0.2 ? inked : px;
  const votes = new Map<string, { e: ColourEntry; n: number; sum: number[] }>();
  for (const c of use) {
    const e = classifyColour(bodyId, c);
    if (!e) continue;
    const v = votes.get(e.key) ?? { e, n: 0, sum: [0, 0, 0] };
    v.n++;
    v.sum[0] += c[0];
    v.sum[1] += c[1];
    v.sum[2] += c[2];
    votes.set(e.key, v);
  }
  let best: { e: ColourEntry; n: number; sum: number[] } | null = null;
  for (const v of votes.values()) if (!best || v.n > best.n) best = v;
  if (!best) return null;
  return { entry: best.e, hex: hex2(best.sum.map((x) => x / best!.n)) };
}
