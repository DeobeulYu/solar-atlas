/**
 * Named surface features for click-to-identify on every body except Earth (Earth uses Natural Earth).
 * Coordinates: planetocentric latitude, EAST longitude (−180…180), radius in degrees of arc.
 * Sources: USGS Gazetteer of Planetary Nomenclature (planetarynames.wr.usgs.gov), NASA Science.
 * Features also drive the procedural textures, so what you click matches what you see.
 */
import type { L10n } from './bodies';

export type FeatureKind =
  | 'crater'
  | 'mare'
  | 'basin'
  | 'volcano'
  | 'canyon'
  | 'highland'
  | 'plain'
  | 'storm'
  | 'cap'
  | 'landing'
  | 'chaos'
  | 'sea'
  | 'dunes'
  | 'region';

export interface SurfaceFeature {
  id: string;
  kind: FeatureKind;
  lat: number;
  lon: number;
  /** angular radius (deg); `rx` overrides the east-west radius for elongated features */
  r: number;
  rx?: number;
  name: L10n;
  fact: L10n;
  /** extra numeric detail shown in the panel */
  size?: L10n;
}

const f = (
  id: string,
  kind: FeatureKind,
  lat: number,
  lon: number,
  r: number,
  name: [string, string],
  fact: [string, string],
  size?: [string, string],
  rx?: number,
): SurfaceFeature => ({
  id,
  kind,
  lat,
  lon,
  r,
  rx,
  name: { en: name[0], th: name[1] },
  fact: { en: fact[0], th: fact[1] },
  size: size ? { en: size[0], th: size[1] } : undefined,
});

export const FEATURES: Record<string, SurfaceFeature[]> = {
  mercury: [
    f('caloris', 'basin', 30.5, 162.7, 18, ['Caloris Basin', 'แอ่งคาโลริส'], ['One of the largest impact basins in the Solar System; the impact sent shock waves that jumbled the terrain on the opposite side of the planet.', 'หนึ่งในแอ่งอุกกาบาตที่ใหญ่ที่สุดในระบบสุริยะ แรงกระแทกส่งคลื่นไปทำให้ภูมิประเทศอีกฟากของดาวปั่นป่วน'], ['1,550 km across', 'กว้าง 1,550 กม.']),
    f('rachmaninoff', 'crater', -27.6, 57.6, 3.4, ['Rachmaninoff crater', 'หลุมรัคมานินอฟ'], ['A young double-ring basin whose floor holds some of Mercury’s youngest volcanic plains.', 'แอ่งวงแหวนคู่อายุน้อย พื้นด้านในมีที่ราบภูเขาไฟที่อายุน้อยที่สุดแห่งหนึ่งบนดาวพุธ'], ['290 km across', 'กว้าง 290 กม.']),
    f('beethoven', 'basin', -20.8, -123.6, 7.5, ['Beethoven basin', 'แอ่งเบโทเฟิน'], ['A large, ancient basin flooded by lava, named — like all Mercury craters — after an artist.', 'แอ่งโบราณขนาดใหญ่ที่ถูกลาวาท่วม ตั้งชื่อตามศิลปินเหมือนหลุมอื่น ๆ บนดาวพุธ'], ['630 km across', 'กว้าง 630 กม.']),
    f('hokusai', 'crater', 57.8, 16.8, 2.2, ['Hokusai crater', 'หลุมโฮกุไซ'], ['Bright rays from this young crater stretch more than 1,000 km across the surface.', 'รังสีสว่างจากหลุมอายุน้อยนี้ทอดยาวกว่า 1,000 กม. บนพื้นผิว'], ['95 km across', 'กว้าง 95 กม.']),
    f('mercury-npole', 'cap', 88, 0, 6, ['North polar craters', 'หลุมขั้วเหนือ'], ['Craters near the poles never see sunlight; MESSENGER found water ice hiding in their shadows.', 'หลุมใกล้ขั้วไม่เคยต้องแสงอาทิตย์ ยาน MESSENGER พบน้ำแข็งซ่อนอยู่ในเงามืด']),
  ],
  venus: [
    f('ishtar', 'highland', 70, 27.5, 12, ['Ishtar Terra', 'อิชทาร์เทอร์รา'], ['A northern “continent” of raised highlands about the size of Australia.', '“ทวีป” ที่ราบสูงทางซีกเหนือ ขนาดพอ ๆ กับออสเตรเลีย'], ['~5,600 km long', 'ยาว ~5,600 กม.'], 22),
    f('maxwell', 'volcano', 65.2, 3.3, 3.5, ['Maxwell Montes', 'เทือกเขาแมกซ์เวลล์'], ['The highest mountains on Venus, about 11 km above the mean surface.', 'ภูเขาที่สูงที่สุดบนดาวศุกร์ สูงราว 11 กม. จากระดับพื้นผิวเฉลี่ย'], ['11 km high', 'สูง 11 กม.']),
    f('aphrodite', 'highland', -5.8, 104.8, 9, ['Aphrodite Terra', 'แอโฟรไดต์เทอร์รา'], ['An equatorial highland the size of South America, cut by deep rift valleys.', 'ที่ราบสูงแถบศูนย์สูตรขนาดเท่าอเมริกาใต้ ถูกตัดด้วยหุบเขาทรุดลึก'], ['~10,000 km long', 'ยาว ~10,000 กม.'], 32),
    f('beta', 'volcano', 25.3, -77.2, 7, ['Beta Regio', 'เบตาเรจิโอ'], ['A huge volcanic rise split by a rift — possibly still active.', 'โดมภูเขาไฟขนาดใหญ่ที่ถูกรอยแยกผ่ากลาง อาจยังคุกรุ่นอยู่']),
    f('lakshmi', 'plain', 68.6, -20.7, 6, ['Lakshmi Planum', 'ลักษมีพลานุม'], ['A high lava plateau ringed by mountains, 3–4 km above the plains.', 'ที่ราบสูงลาวาที่มีภูเขาล้อมรอบ สูงกว่าที่ราบ 3–4 กม.']),
    f('atla', 'volcano', 9.2, -159.5, 6, ['Atla Regio / Maat Mons', 'แอตลาเรจิโอ / มาตมอนส์'], ['Home to Maat Mons, the tallest volcano on Venus; radar hints at recent eruptions.', 'ที่ตั้งของมาตมอนส์ ภูเขาไฟที่สูงที่สุดบนดาวศุกร์ ข้อมูลเรดาร์บ่งชี้การปะทุไม่นานมานี้']),
  ],
  moon: [
    f('tranquillitatis', 'mare', 8.5, 31.4, 9, ['Mare Tranquillitatis', 'ทะเลแห่งความเงียบสงบ'], ['The Sea of Tranquillity — a basalt lava plain where Apollo 11 landed in 1969.', 'ที่ราบลาวาบะซอลต์ จุดที่ยานอะพอลโล 11 ลงจอดในปี 1969'], ['873 km across', 'กว้าง 873 กม.']),
    f('serenitatis', 'mare', 28, 17.5, 7.5, ['Mare Serenitatis', 'ทะเลแห่งความสงบ'], ['The Sea of Serenity; Apollo 17 landed on its south-eastern edge.', 'ทะเลแห่งความสงบ ยานอะพอลโล 17 ลงจอดที่ขอบด้านตะวันออกเฉียงใต้'], ['674 km across', 'กว้าง 674 กม.']),
    f('imbrium', 'mare', 32.8, -15.6, 11, ['Mare Imbrium', 'ทะเลแห่งฝน'], ['The Sea of Showers, one of the largest impact basins on the Moon, later flooded by lava.', 'ทะเลแห่งฝน หนึ่งในแอ่งอุกกาบาตที่ใหญ่ที่สุดบนดวงจันทร์ ต่อมาถูกลาวาท่วม'], ['1,146 km across', 'กว้าง 1,146 กม.']),
    f('procellarum', 'mare', 18.4, -57.4, 20, ['Oceanus Procellarum', 'มหาสมุทรแห่งพายุ'], ['The Ocean of Storms — the largest mare, covering about 10% of the near side.', 'มหาสมุทรแห่งพายุ ทะเลลาวาที่ใหญ่ที่สุด ครอบคลุมราว 10% ของด้านใกล้'], ['~2,600 km across', 'กว้าง ~2,600 กม.'], 16),
    f('crisium', 'mare', 17, 59.1, 5.5, ['Mare Crisium', 'ทะเลแห่งวิกฤต'], ['A circular dark plain that is easy to spot near the Moon’s eastern edge.', 'ที่ราบสีเข้มทรงกลม มองเห็นง่ายใกล้ขอบตะวันออกของดวงจันทร์'], ['556 km across', 'กว้าง 556 กม.']),
    f('fecunditatis', 'mare', -7.8, 51.3, 7, ['Mare Fecunditatis', 'ทะเลแห่งความอุดมสมบูรณ์'], ['The Sea of Fertility; the Soviet Luna 16 probe returned soil from here.', 'ทะเลแห่งความอุดมสมบูรณ์ ยานลูนา 16 ของโซเวียตเก็บดินกลับจากที่นี่']),
    f('nubium', 'mare', -21.3, -16.6, 7, ['Mare Nubium', 'ทะเลแห่งเมฆ'], ['The Sea of Clouds, south of Copernicus.', 'ทะเลแห่งเมฆ อยู่ทางใต้ของหลุมโคเปอร์นิคัส']),
    f('frigoris', 'mare', 56, 1.4, 3.5, ['Mare Frigoris', 'ทะเลแห่งความหนาว'], ['A long, narrow mare stretching across the far north of the near side.', 'ทะเลลาวาแคบยาวพาดผ่านทางเหนือของด้านใกล้'], undefined, 28),
    f('nectaris', 'mare', -15.2, 35.5, 3.6, ['Mare Nectaris', 'ทะเลแห่งน้ำทิพย์'], ['A small mare inside the ancient Nectaris basin, which defines a whole era of lunar history.', 'ทะเลลาวาเล็ก ๆ ในแอ่งเนกทาริสโบราณ ซึ่งใช้เป็นชื่อยุคหนึ่งของประวัติดวงจันทร์']),
    f('humorum', 'mare', -24.4, -38.6, 3.6, ['Mare Humorum', 'ทะเลแห่งความชื้น'], ['The Sea of Moisture, a round basin on the south-west near side.', 'ทะเลแห่งความชื้น แอ่งกลมทางตะวันตกเฉียงใต้ของด้านใกล้']),
    f('tycho', 'crater', -43.3, -11.2, 1.6, ['Tycho crater', 'หลุมทิโค'], ['A young (≈108 million years) crater whose bright rays reach over 1,500 km.', 'หลุมอายุน้อย (~108 ล้านปี) รังสีสว่างทอดยาวกว่า 1,500 กม.'], ['86 km across', 'กว้าง 86 กม.']),
    f('copernicus', 'crater', 9.6, -20.1, 1.6, ['Copernicus crater', 'หลุมโคเปอร์นิคัส'], ['The “Monarch of the Moon”, with terraced walls and central peaks.', '“จักรพรรดิแห่งดวงจันทร์” มีผนังเป็นขั้นบันไดและยอดเขากลางหลุม'], ['93 km across', 'กว้าง 93 กม.']),
    f('aristarchus', 'crater', 23.7, -47.4, 0.8, ['Aristarchus crater', 'หลุมอริสตาร์คัส'], ['The brightest large feature on the Moon, visible to the naked eye.', 'จุดสว่างที่สุดบนดวงจันทร์ มองเห็นได้ด้วยตาเปล่า']),
    f('plato', 'crater', 51.6, -9.4, 1.7, ['Plato crater', 'หลุมเพลโต'], ['A lava-flooded crater with an unusually dark, smooth floor.', 'หลุมที่ถูกลาวาท่วม พื้นเรียบและมืดผิดปกติ']),
    f('apollo11', 'landing', 0.67, 23.47, 1.2, ['Apollo 11 landing site', 'จุดลงจอดอะพอลโล 11'], ['“Tranquility Base” — the first human footsteps on another world, 20 July 1969.', '“ฐานทรานควิลลิตี” ก้าวแรกของมนุษย์บนโลกอื่น 20 กรกฎาคม 1969']),
    f('apollo12', 'landing', -3.01, -23.42, 1.2, ['Apollo 12 landing site', 'จุดลงจอดอะพอลโล 12'], ['Landed beside the Surveyor 3 probe and brought pieces of it home.', 'ลงจอดข้างยานเซอร์เวเยอร์ 3 และนำชิ้นส่วนกลับโลก']),
    f('apollo14', 'landing', -3.65, -17.47, 1.2, ['Apollo 14 landing site', 'จุดลงจอดอะพอลโล 14'], ['Alan Shepard hit two golf balls here.', 'อลัน เชพเพิร์ดตีลูกกอล์ฟสองลูกที่นี่']),
    f('apollo15', 'landing', 26.13, 3.63, 1.2, ['Apollo 15 landing site', 'จุดลงจอดอะพอลโล 15'], ['First mission with the Lunar Roving Vehicle, beside Hadley Rille.', 'ภารกิจแรกที่ใช้รถสำรวจดวงจันทร์ ข้างร่องแฮดลีย์']),
    f('apollo16', 'landing', -8.97, 15.5, 1.2, ['Apollo 16 landing site', 'จุดลงจอดอะพอลโล 16'], ['The only Apollo landing in the bright lunar highlands.', 'จุดลงจอดเดียวของอะพอลโลในที่ราบสูงสีสว่าง']),
    f('apollo17', 'landing', 20.19, 30.77, 1.2, ['Apollo 17 landing site', 'จุดลงจอดอะพอลโล 17'], ['December 1972 — the last time humans walked on the Moon.', 'ธันวาคม 1972 ครั้งสุดท้ายที่มนุษย์เดินบนดวงจันทร์']),
    f('spa', 'basin', -53, -169, 30, ['South Pole–Aitken basin', 'แอ่งขั้วใต้–เอตเคน'], ['On the far side: one of the largest and oldest impact basins in the Solar System.', 'อยู่ด้านไกล หนึ่งในแอ่งอุกกาบาตที่ใหญ่และเก่าแก่ที่สุดในระบบสุริยะ'], ['~2,500 km across', 'กว้าง ~2,500 กม.']),
  ],
  mars: [
    f('olympus', 'volcano', 18.65, -133.8, 6, ['Olympus Mons', 'โอลิมปัสมอนส์'], ['The tallest volcano known in the Solar System — about 2.5× the height of Everest.', 'ภูเขาไฟที่สูงที่สุดเท่าที่รู้จักในระบบสุริยะ สูงราว 2.5 เท่าของเอเวอเรสต์'], ['~22 km high, 600 km wide', 'สูง ~22 กม. กว้าง 600 กม.']),
    f('tharsis', 'volcano', 0, -112, 9, ['Tharsis Montes', 'ธาร์ซิสมอนเตส'], ['A line of three giant shield volcanoes on the Tharsis bulge.', 'แนวภูเขาไฟรูปโล่ขนาดยักษ์สามลูกบนโป่งธาร์ซิส']),
    f('valles', 'canyon', -13.9, -59.2, 3.5, ['Valles Marineris', 'วัลเลสมาริเนริส'], ['A canyon system as long as the USA is wide and up to 7 km deep.', 'ระบบหุบเหวยาวเท่าความกว้างของสหรัฐฯ และลึกถึง 7 กม.'], ['~4,000 km long', 'ยาว ~4,000 กม.'], 32),
    f('hellas', 'basin', -42.4, 70.5, 12, ['Hellas Planitia', 'เฮลลาสพลานิเทีย'], ['A vast impact basin; at its floor the air pressure is high enough for liquid water to briefly exist.', 'แอ่งอุกกาบาตขนาดมหึมา ก้นแอ่งมีความดันอากาศสูงพอให้น้ำเป็นของเหลวได้ชั่วครู่'], ['2,300 km across, 7 km deep', 'กว้าง 2,300 กม. ลึก 7 กม.']),
    f('argyre', 'basin', -49.7, -43.4, 8, ['Argyre Planitia', 'อาร์จีเรพลานิเทีย'], ['A large impact basin in the southern highlands.', 'แอ่งอุกกาบาตขนาดใหญ่ในที่ราบสูงซีกใต้']),
    f('utopia', 'plain', 46.7, 117.5, 16, ['Utopia Planitia', 'ยูโทเปียพลานิเทีย'], ['The largest impact basin on Mars; Viking 2 and China’s Zhurong rover landed here.', 'แอ่งอุกกาบาตที่ใหญ่ที่สุดบนดาวอังคาร ยานไวกิง 2 และรถจู้หรงของจีนลงจอดที่นี่']),
    f('syrtis', 'region', 8.4, 69.5, 8, ['Syrtis Major', 'เซอร์ทิสเมเจอร์'], ['A dark volcanic plain — the first surface feature ever recorded on another planet (1659).', 'ที่ราบภูเขาไฟสีเข้ม เป็นลักษณะพื้นผิวแรกที่ถูกบันทึกบนดาวเคราะห์ดวงอื่น (ค.ศ. 1659)']),
    f('gale', 'landing', -5.4, 137.8, 2.2, ['Gale crater · Curiosity', 'หลุมเกล · คิวริออซิตี'], ['NASA’s Curiosity rover has explored this ancient lake bed since 2012.', 'รถสำรวจคิวริออซิตีของ NASA สำรวจก้นทะเลสาบโบราณนี้ตั้งแต่ปี 2012']),
    f('jezero', 'landing', 18.4, 77.5, 2.2, ['Jezero crater · Perseverance', 'หลุมเจเซโร · เพอร์ซีเวียแรนซ์'], ['An old river delta where Perseverance collects rock samples; Ingenuity flew here.', 'สามเหลี่ยมปากแม่น้ำโบราณที่รถเพอร์ซีเวียแรนซ์เก็บตัวอย่างหิน และเฮลิคอปเตอร์อินเจนูอิตีเคยบินที่นี่']),
    f('mars-ncap', 'cap', 88, 0, 9, ['North polar ice cap', 'แผ่นน้ำแข็งขั้วเหนือ'], ['Mostly water ice, topped by a thin seasonal layer of frozen CO₂.', 'ส่วนใหญ่เป็นน้ำแข็ง ปกคลุมด้วยชั้นน้ำแข็ง CO₂ บาง ๆ ตามฤดูกาล'], ['~1,000 km across', 'กว้าง ~1,000 กม.']),
    f('mars-scap', 'cap', -87, 0, 6, ['South polar ice cap', 'แผ่นน้ำแข็งขั้วใต้'], ['Covered by a permanent layer of dry ice (frozen CO₂) about 8 m thick.', 'ปกคลุมด้วยน้ำแข็งแห้ง (CO₂ แข็ง) ถาวรหนาราว 8 ม.']),
  ],
  ceres: [
    f('occator', 'crater', 19.8, -120.7, 3, ['Occator crater', 'หลุมออกเคเทอร์'], ['Its bright spots are salt deposits left by briny water from below.', 'จุดสว่างคือคราบเกลือที่ทิ้งไว้จากน้ำเกลือที่ซึมขึ้นมาจากใต้ผิว'], ['92 km across', 'กว้าง 92 กม.']),
    f('ahuna', 'volcano', -10.5, -43.8, 1.6, ['Ahuna Mons', 'อาฮูนามอนส์'], ['A lonely 4 km ice volcano (cryovolcano).', 'ภูเขาไฟน้ำแข็งโดดเดี่ยวสูง 4 กม.']),
    f('kerwan', 'basin', -10.8, 123.9, 9, ['Kerwan basin', 'แอ่งเคอร์วาน'], ['Ceres’ largest crater, softened by ice in the crust.', 'หลุมที่ใหญ่ที่สุดบนซีรีส ขอบถูกทำให้นุ่มลงด้วยน้ำแข็งในเปลือก']),
  ],
  jupiter: [
    f('grs', 'storm', -22, 40, 7, ['Great Red Spot', 'จุดแดงใหญ่'], ['A storm wider than Earth that has raged for at least 190 years; its winds reach ~430 km/h.', 'พายุที่กว้างกว่าโลกและพัดมาแล้วอย่างน้อย 190 ปี ลมแรงราว 430 กม./ชม.'], ['~16,000 km wide', 'กว้าง ~16,000 กม.'], 10),
    f('ovalba', 'storm', -33.5, 100, 2.5, ['Oval BA (“Red Spot Jr.”)', 'โอวัล BA (“จุดแดงจูเนียร์”)'], ['Formed in 2000 when three white storms merged, then turned red in 2005.', 'เกิดในปี 2000 จากพายุขาวสามลูกรวมกัน และกลายเป็นสีแดงในปี 2005'], undefined, 4),
  ],
  saturn: [
    f('hexagon', 'storm', 85, 0, 9, ['North polar hexagon', 'หกเหลี่ยมขั้วเหนือ'], ['A six-sided jet stream about 30,000 km across, with a hurricane at its centre.', 'กระแสลมกรดหกเหลี่ยมกว้างราว 30,000 กม. มีพายุเฮอริเคนอยู่ตรงกลาง']),
  ],
  neptune: [
    f('gds', 'storm', -22, 30, 6, ['Great Dark Spot', 'จุดมืดใหญ่'], ['A storm the size of Earth seen by Voyager 2 in 1989; it later vanished.', 'พายุขนาดเท่าโลกที่ยานวอยเอเจอร์ 2 เห็นในปี 1989 และหายไปในภายหลัง'], ['~13,000 km long', 'ยาว ~13,000 กม.'], 9),
    f('scooter', 'storm', -42, 90, 2.5, ['The Scooter', 'สกูตเตอร์'], ['A fast-moving white cloud that “scooted” around the planet faster than other features.', 'เมฆสีขาวที่เคลื่อนที่รอบดาวเร็วกว่าลักษณะอื่น ๆ']),
  ],
  pluto: [
    f('sputnik', 'plain', 20, 175, 16, ['Sputnik Planitia', 'สปุตนิกพลานิเทีย'], ['The western lobe of the “heart”: a churning glacier of nitrogen ice in a 1,000 km basin.', 'ซีกตะวันตกของ “หัวใจ” ธารน้ำแข็งไนโตรเจนที่หมุนเวียนในแอ่งกว้าง 1,000 กม.'], ['~1,050 × 800 km', '~1,050 × 800 กม.'], 13),
    f('tombaugh', 'region', 12, 210, 12, ['Tombaugh Regio', 'ทอมบอเรจิโอ'], ['Pluto’s bright “heart”, named after Clyde Tombaugh who discovered Pluto in 1930.', '“หัวใจ” สีสว่างของพลูโต ตั้งชื่อตามไคลด์ ทอมบอ ผู้ค้นพบพลูโตในปี 1930']),
    f('cthulhu', 'region', -3, 100, 12, ['Cthulhu Macula', 'คธูลูมาคูลา'], ['A long dark-red region coloured by tholins — organic molecules made by sunlight.', 'บริเวณสีแดงเข้มยาว เกิดจากโทลิน โมเลกุลอินทรีย์ที่เกิดจากแสงอาทิตย์'], ['~3,000 km long', 'ยาว ~3,000 กม.'], 38),
    f('wright', 'volcano', -21.5, 173, 3, ['Wright Mons', 'ไรต์มอนส์'], ['A possible giant ice volcano, about 4 km high.', 'อาจเป็นภูเขาไฟน้ำแข็งขนาดยักษ์ สูงราว 4 กม.']),
  ],
  io: [
    f('loki', 'volcano', 12.6, 51.2, 5, ['Loki Patera', 'โลกิพาเทอรา'], ['The most powerful volcano in the Solar System — a lava lake 200 km across.', 'ภูเขาไฟที่ทรงพลังที่สุดในระบบสุริยะ ทะเลสาบลาวากว้าง 200 กม.']),
    f('pele', 'volcano', -18.7, 104.7, 6, ['Pele', 'เปเล'], ['Its plume rises 300 km high and leaves a red ring of sulfur 1,200 km wide.', 'กลุ่มควันพุ่งสูง 300 กม. ทิ้งวงแหวนกำมะถันสีแดงกว้าง 1,200 กม.']),
    f('prometheus', 'volcano', -1.6, -153, 3, ['Prometheus', 'โพรมีธีอุส'], ['A plume that has been erupting in every image since Voyager in 1979.', 'กลุ่มควันที่ปะทุอยู่ในทุกภาพตั้งแต่ยานวอยเอเจอร์ปี 1979']),
  ],
  europa: [
    f('conamara', 'chaos', 9.7, 86.3, 4, ['Conamara Chaos', 'โคนามาราเคออส'], ['Jumbled ice rafts that likely broke up and refroze over warmer water below.', 'แผ่นน้ำแข็งที่แตกกระจายและแข็งตัวใหม่ เหนือน้ำที่อุ่นกว่าด้านล่าง']),
    f('pwyll', 'crater', -25.2, 88.6, 2.5, ['Pwyll crater', 'หลุมพวิลล์'], ['One of Europa’s youngest craters, with bright rays of fresh ice.', 'หนึ่งในหลุมที่อายุน้อยที่สุดบนยูโรปา มีรังสีน้ำแข็งใหม่สีสว่าง']),
  ],
  ganymede: [
    f('galileo', 'region', 35.8, -145, 20, ['Galileo Regio', 'กาลิเลโอเรจิโอ'], ['A huge, ancient dark region covered in craters and curved furrows.', 'บริเวณมืดโบราณขนาดใหญ่ที่เต็มไปด้วยหลุมและร่องโค้ง']),
  ],
  callisto: [
    f('valhalla', 'basin', 14.7, -56, 16, ['Valhalla', 'วัลฮัลลา'], ['A multi-ring impact basin whose rings spread nearly 4,000 km.', 'แอ่งอุกกาบาตหลายวงแหวนที่แผ่กว้างเกือบ 4,000 กม.']),
  ],
  titan: [
    f('kraken', 'sea', 68, -50, 10, ['Kraken Mare', 'ทะเลคราเคน'], ['Titan’s largest sea — of liquid methane and ethane, bigger than the Caspian Sea.', 'ทะเลที่ใหญ่ที่สุดบนไททัน เป็นมีเทนและอีเทนเหลว ใหญ่กว่าทะเลแคสเปียน']),
    f('ligeia', 'sea', 79, 112, 5, ['Ligeia Mare', 'ทะเลลิเจีย'], ['A hydrocarbon sea so calm its surface ripples are less than a millimetre.', 'ทะเลไฮโดรคาร์บอนที่นิ่งจนคลื่นผิวน้ำสูงไม่ถึงหนึ่งมิลลิเมตร']),
    f('shangrila', 'dunes', -10, -165, 18, ['Shangri-La dune field', 'ทุ่งเนินทรายแชงกรีลา'], ['Dark dunes of organic “sand”; the Huygens probe landed nearby in 2005.', 'เนินทรายสีเข้มที่ทำจากสารอินทรีย์ ยานฮอยเกนส์ลงจอดใกล้ ๆ ในปี 2005']),
  ],
  enceladus: [
    f('tiger', 'canyon', -82, 0, 9, ['Tiger stripes', 'ลายเสือ'], ['Four warm fractures at the south pole that spray water from a hidden ocean into space.', 'รอยแยกอุ่นสี่เส้นที่ขั้วใต้ พ่นน้ำจากมหาสมุทรใต้ผิวออกสู่อวกาศ']),
  ],
  triton: [
    f('triton-scap', 'cap', -60, 0, 25, ['South polar cap', 'แผ่นน้ำแข็งขั้วใต้'], ['Pinkish nitrogen frost where Voyager 2 saw dark geyser plumes 8 km tall.', 'น้ำค้างแข็งไนโตรเจนสีชมพู ที่ยานวอยเอเจอร์ 2 เห็นน้ำพุมืดสูง 8 กม.']),
  ],
  charon: [
    f('mordor', 'cap', 85, 0, 10, ['Mordor Macula', 'มอร์ดอร์มาคูลา'], ['A red cap made from gas that escaped Pluto and froze onto Charon’s pole.', 'หมวกสีแดงจากก๊าซที่หลุดจากพลูโตแล้วแข็งตัวบนขั้วของแครอน']),
  ],
  miranda: [
    f('verona', 'canyon', -18, -13, 3, ['Verona Rupes', 'หน้าผาเวโรนา'], ['Possibly the tallest cliff in the Solar System — around 20 km high.', 'อาจเป็นหน้าผาที่สูงที่สุดในระบบสุริยะ สูงราว 20 กม.']),
    f('inverness', 'region', -66, -35, 8, ['Inverness Corona', 'อินเวอร์เนสโคโรนา'], ['A strange racetrack-shaped region of ridges and grooves.', 'บริเวณสันเขาและร่องรูปสนามแข่งที่แปลกประหลาด']),
  ],
  titania: [
    f('messina', 'canyon', -33, -25, 4, ['Messina Chasmata', 'เมสซีนาคาสมาตา'], ['A rift valley about 1,500 km long, cracked as the moon’s interior froze and expanded.', 'หุบเขาทรุดยาวราว 1,500 กม. เกิดเมื่อภายในดวงจันทร์แข็งตัวและขยายตัว'], undefined, 14),
  ],
};

/** What you are pointing at when no named feature is hit — a zone by latitude/longitude. */
export function surfaceZone(bodyId: string, lat: number, lon: number): { name: [string, string]; fact: [string, string] } {
  const a = Math.abs(lat);
  const N = lat >= 0;
  switch (bodyId) {
    case 'jupiter': {
      if (a < 7) return { name: ['Equatorial Zone', 'แถบศูนย์สูตร'], fact: ['A bright band of high ammonia-ice clouds.', 'แถบสว่างของเมฆน้ำแข็งแอมโมเนียระดับสูง'] };
      if (a < 18) return { name: [N ? 'North Equatorial Belt' : 'South Equatorial Belt', N ? 'แถบเข็มขัดศูนย์สูตรเหนือ' : 'แถบเข็มขัดศูนย์สูตรใต้'], fact: ['A dark belt where gas sinks, exposing deeper brown clouds.', 'แถบมืดที่ก๊าซจมตัว เผยให้เห็นเมฆสีน้ำตาลที่ลึกกว่า'] };
      if (a < 24) return { name: [N ? 'North Tropical Zone' : 'South Tropical Zone', N ? 'แถบเขตร้อนเหนือ' : 'แถบเขตร้อนใต้'], fact: ['A pale zone of rising gas; winds blow in opposite directions on either side.', 'แถบสีอ่อนที่ก๊าซลอยตัว ลมทั้งสองฝั่งพัดสวนทางกัน'] };
      if (a < 60) return { name: [N ? 'Northern temperate belts' : 'Southern temperate belts', N ? 'แถบอบอุ่นเหนือ' : 'แถบอบอุ่นใต้'], fact: ['Alternating jets that reach over 500 km/h.', 'กระแสลมกรดสลับทิศ ความเร็วกว่า 500 กม./ชม.'] };
      return { name: [N ? 'North polar region' : 'South polar region', N ? 'บริเวณขั้วเหนือ' : 'บริเวณขั้วใต้'], fact: ['Juno found clusters of cyclones packed around each pole.', 'ยานจูโนพบกลุ่มพายุไซโคลนเรียงตัวรอบขั้วแต่ละข้าง'] };
    }
    case 'saturn': {
      if (a < 20) return { name: ['Equatorial jet', 'กระแสลมกรดศูนย์สูตร'], fact: ['Winds here blow at up to 1,800 km/h.', 'ลมแถบนี้พัดแรงถึง 1,800 กม./ชม.'] };
      if (a < 75) return { name: [N ? 'Northern cloud belts' : 'Southern cloud belts', N ? 'แถบเมฆเหนือ' : 'แถบเมฆใต้'], fact: ['Hazy ammonia clouds soften Saturn’s bands compared to Jupiter’s.', 'หมอกเมฆแอมโมเนียทำให้แถบของดาวเสาร์ดูนุ่มกว่าดาวพฤหัสบดี'] };
      return { name: [N ? 'North polar vortex' : 'South polar vortex', N ? 'พายุหมุนขั้วเหนือ' : 'พายุหมุนขั้วใต้'], fact: ['A hurricane-like storm with a clear eye sits over each pole.', 'มีพายุคล้ายเฮอริเคนพร้อมตาพายุใสอยู่เหนือขั้วแต่ละข้าง'] };
    }
    case 'uranus':
      return a > 60
        ? { name: ['Polar haze cap', 'หมวกหมอกขั้วโลก'], fact: ['A bright haze grows over the pole facing the Sun during its 21-year summer.', 'หมอกสว่างก่อตัวเหนือขั้วที่หันเข้าหาดวงอาทิตย์ในฤดูร้อนยาว 21 ปี'] }
        : { name: ['Methane-tinted cloud tops', 'ยอดเมฆสีฟ้าจากมีเทน'], fact: ['Methane absorbs red light, leaving Uranus a pale cyan.', 'มีเทนดูดกลืนแสงสีแดง ทำให้ยูเรนัสเป็นสีฟ้าอ่อน'] };
    case 'neptune':
      return { name: ['Supersonic cloud bands', 'แถบเมฆลมเหนือเสียง'], fact: ['The fastest winds in the Solar System, over 2,000 km/h.', 'ลมที่เร็วที่สุดในระบบสุริยะ กว่า 2,000 กม./ชม.'] };
    case 'venus':
      return { name: ['Volcanic lowland plains (beneath the clouds)', 'ที่ราบภูเขาไฟ (ใต้ชั้นเมฆ)'], fact: ['About 80% of Venus is covered in smooth lava plains; the clouds above are sulfuric acid.', 'ราว 80% ของดาวศุกร์เป็นที่ราบลาวาเรียบ เมฆด้านบนเป็นกรดกำมะถัน'] };
    case 'mercury':
      return { name: ['Cratered intercrater plains', 'ที่ราบระหว่างหลุม'], fact: ['Ancient plains peppered with craters; temperatures swing from +430 °C to −180 °C.', 'ที่ราบโบราณเต็มไปด้วยหลุม อุณหภูมิแกว่งจาก +430 °C ถึง −180 °C'] };
    case 'moon':
      return Math.abs(lon) > 90
        ? { name: ['Far-side highlands', 'ที่ราบสูงด้านไกล'], fact: ['The far side has almost no maria and a thicker crust; we never see it from Earth.', 'ด้านไกลแทบไม่มีทะเลลาวาและเปลือกหนากว่า เรามองไม่เห็นจากโลก'] }
        : { name: ['Lunar highlands', 'ที่ราบสูงดวงจันทร์'], fact: ['Bright, ancient crust made of anorthosite, saturated with craters.', 'เปลือกโบราณสีสว่างที่ทำจากหินแอนอร์โทไซต์ เต็มไปด้วยหลุม'] };
    case 'mars':
      return lat > 25
        ? { name: ['Northern lowlands', 'ที่ราบต่ำซีกเหนือ'], fact: ['Smooth plains up to 5 km lower than the south — possibly an ancient ocean floor.', 'ที่ราบเรียบต่ำกว่าซีกใต้ถึง 5 กม. อาจเคยเป็นก้นมหาสมุทรโบราณ'] }
        : { name: ['Southern cratered highlands', 'ที่ราบสูงหลุมซีกใต้'], fact: ['Old, heavily cratered terrain covered in rust-coloured iron-oxide dust.', 'ภูมิประเทศเก่าแก่เต็มไปด้วยหลุม ปกคลุมด้วยฝุ่นเหล็กออกไซด์สีสนิม'] };
    case 'pluto':
      return { name: ['Methane-ice highlands', 'ที่ราบสูงน้ำแข็งมีเทน'], fact: ['Mountains of water ice capped with methane frost, some 3–4 km high.', 'ภูเขาน้ำแข็งที่มีน้ำค้างแข็งมีเทนปกคลุม สูง 3–4 กม.'] };
    case 'io':
      return { name: ['Sulfur plains', 'ที่ราบกำมะถัน'], fact: ['Yellow and orange sulfur compounds blanket the surface, constantly repaved by eruptions.', 'สารประกอบกำมะถันสีเหลืองส้มปกคลุมผิว และถูกปูใหม่ตลอดจากการปะทุ'] };
    case 'europa':
      return { name: ['Lineae (ice cracks)', 'ลิเนีย (รอยแตกน้ำแข็ง)'], fact: ['Long reddish cracks in the ice shell, stained by salts from the ocean below.', 'รอยแตกยาวสีแดงบนเปลือกน้ำแข็ง ย้อมด้วยเกลือจากมหาสมุทรเบื้องล่าง'] };
    case 'titan':
      return { name: ['Hazy icy terrain', 'ภูมิประเทศน้ำแข็งใต้หมอก'], fact: ['An orange smog of organic molecules hides a world with rain, rivers and seas.', 'หมอกควันสีส้มของโมเลกุลอินทรีย์ซ่อนโลกที่มีฝน แม่น้ำ และทะเล'] };
    case 'enceladus':
      return { name: ['Fresh ice plains', 'ที่ราบน้ำแข็งใหม่'], fact: ['The most reflective surface in the Solar System, coated in fresh snow from its own geysers.', 'พื้นผิวที่สะท้อนแสงมากที่สุดในระบบสุริยะ ปกคลุมด้วยหิมะใหม่จากน้ำพุของตัวเอง'] };
    case 'triton':
      return { name: ['“Cantaloupe” terrain', 'ภูมิประเทศ “ผิวแคนตาลูป”'], fact: ['Dimpled ice terrain unique to Triton, possibly from rising blobs of warmer ice.', 'ภูมิประเทศน้ำแข็งเป็นหลุมตื้น ๆ ที่พบเฉพาะบนไทรทัน'] };
    case 'ceres':
      return { name: ['Cratered icy-rock crust', 'เปลือกหินผสมน้ำแข็ง'], fact: ['A dark crust of rock, clays, salts and water ice.', 'เปลือกสีเข้มของหิน ดินเหนียว เกลือ และน้ำแข็ง'] };
    case 'sun':
      return { name: ['Photosphere', 'โฟโตสเฟียร์'], fact: ['The visible surface, ~5,500 °C, made of boiling convection cells the size of Texas.', 'พื้นผิวที่มองเห็น ~5,500 °C เต็มไปด้วยเซลล์การพาความร้อนขนาดเท่ารัฐเท็กซัส'] };
    default:
      return { name: ['Ancient cratered surface', 'พื้นผิวหลุมโบราณ'], fact: ['Rock and ice battered by billions of years of impacts.', 'หินและน้ำแข็งที่ถูกอุกกาบาตพุ่งชนมาหลายพันล้านปี'] };
  }
}
