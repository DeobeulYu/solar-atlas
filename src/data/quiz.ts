/**
 * End-of-tour quiz: short-answer questions drawn from the chapters, in Thai and English.
 * Any listed answer (either language) counts; spelling slips are forgiven by the fuzzy matcher.
 * Facts: NASA Planetary Fact Sheet, NASA Science.
 */
import type { L10n } from './bodies';

export interface Question {
  id: string;
  q: L10n;
  /** accepted answers, both languages; the first of each language is shown as "the answer" */
  answers: string[];
  show: L10n;
  explain: L10n;
  /** numeric question: accept values within ± tol */
  num?: { value: number; tol: number };
  hint?: L10n;
}
const L = (en: string, th: string): L10n => ({ en, th });

export const QUESTIONS: Question[] = [
  { id: 'largest', q: L('Which is the largest planet in the Solar System?', 'ดาวเคราะห์ดวงใดใหญ่ที่สุดในระบบสุริยะ?'), answers: ['Jupiter', 'ดาวพฤหัสบดี', 'ดาวพฤหัส', 'พฤหัสบดี'], show: L('Jupiter', 'ดาวพฤหัสบดี'), explain: L('Jupiter is 11 Earths wide and twice as massive as all the other planets put together.', 'ดาวพฤหัสบดีกว้างเท่าโลก 11 ดวงเรียงกัน และมีมวลมากกว่าดาวเคราะห์ดวงอื่นรวมกันถึง 2 เท่า') },
  { id: 'closest', q: L('Which planet is closest to the Sun?', 'ดาวเคราะห์ดวงใดอยู่ใกล้ดวงอาทิตย์ที่สุด?'), answers: ['Mercury', 'ดาวพุธ', 'พุธ'], show: L('Mercury', 'ดาวพุธ'), explain: L('Mercury orbits only 58 million km from the Sun and circles it every 88 days.', 'ดาวพุธอยู่ห่างดวงอาทิตย์เพียง 58 ล้านกม. และโคจรรอบหนึ่งใช้เวลาแค่ 88 วัน') },
  { id: 'red', q: L('Which planet is called the “Red Planet”?', 'ดาวเคราะห์ดวงใดได้ชื่อว่า "ดาวเคราะห์สีแดง"?'), answers: ['Mars', 'ดาวอังคาร', 'อังคาร'], show: L('Mars', 'ดาวอังคาร'), explain: L('Iron oxide — rust — in its dust makes Mars look red.', 'ฝุ่นของดาวอังคารมีเหล็กออกไซด์ (สนิมเหล็ก) จึงดูเป็นสีแดง') },
  { id: 'hottest', q: L('Which planet has the hottest surface, even though it is not the closest to the Sun?', 'ดาวเคราะห์ดวงใดมีพื้นผิวร้อนที่สุด ทั้งที่ไม่ได้อยู่ใกล้ดวงอาทิตย์ที่สุด?'), answers: ['Venus', 'ดาวศุกร์', 'ศุกร์'], show: L('Venus', 'ดาวศุกร์'), explain: L('Its thick CO₂ air traps heat: about 465 °C, hot enough to melt lead.', 'อากาศ CO₂ ที่หนามากกักความร้อนไว้ จนร้อนราว 465 °C ร้อนพอจะหลอมตะกั่ว') },
  { id: 'rings', q: L('What are Saturn’s rings mostly made of?', 'วงแหวนของดาวเสาร์ส่วนใหญ่ทำจากอะไร?'), answers: ['water ice', 'ice', 'น้ำแข็ง', 'ก้อนน้ำแข็ง'], show: L('Water ice', 'น้ำแข็ง'), explain: L('Over 90% water ice, in pieces from dust grains to house-sized chunks.', 'เป็นน้ำแข็งมากกว่า 90% มีขนาดตั้งแต่เม็ดฝุ่นจนถึงก้อนขนาดบ้าน') },
  { id: 'cassini', q: L('What is the big gap between Saturn’s A and B rings called?', 'ช่องว่างใหญ่ระหว่างวงแหวน A และ B ของดาวเสาร์ชื่อว่าอะไร?'), answers: ['Cassini Division', 'Cassini', 'ช่องแคบแคสสินี', 'แคสสินี'], show: L('The Cassini Division', 'ช่องแคบแคสสินี'), explain: L('It is 4,800 km wide, cleared by repeated tugs from the moon Mimas.', 'กว้าง 4,800 กม. ถูกแรงดึงซ้ำ ๆ จากดวงจันทร์ไมมัสกวาดจนโล่ง') },
  { id: 'ceres', q: L('Which dwarf planet lives in the asteroid belt?', 'ดาวเคราะห์แคระดวงใดอยู่ในแถบดาวเคราะห์น้อย?'), answers: ['Ceres', 'เซเรส', 'ซีรีส'], show: L('Ceres', 'เซเรส'), explain: L('Ceres is 940 km wide; NASA’s Dawn found bright salt deposits in Occator crater.', 'เซเรสกว้าง 940 กม. ยาน Dawn ของ NASA พบคราบเกลือสว่างในหลุมอุกกาบาตออกเคเตอร์') },
  { id: 'side', q: L('Which planet spins tipped over on its side?', 'ดาวเคราะห์ดวงใดหมุนรอบตัวเองแบบนอนตะแคง?'), answers: ['Uranus', 'ดาวยูเรนัส', 'ยูเรนัส'], show: L('Uranus', 'ดาวยูเรนัส'), explain: L('Its axis is tilted about 98°, probably after a giant collision long ago.', 'แกนเอียงราว 98° น่าจะเกิดจากการชนครั้งใหญ่เมื่อนานมาแล้ว') },
  { id: 'io', q: L('Which moon of Jupiter is the most volcanic world known?', 'ดวงจันทร์ดวงใดของดาวพฤหัสบดีมีภูเขาไฟคุกรุ่นมากที่สุด?'), answers: ['Io', 'ไอโอ'], show: L('Io', 'ไอโอ'), explain: L('Jupiter’s tides knead Io’s interior; it has over 400 active volcanoes.', 'แรงไทดัลของดาวพฤหัสบดีบีบนวดภายในไอโอ จนมีภูเขาไฟคุกรุ่นกว่า 400 ลูก') },
  { id: 'sungas', q: L('Which gas makes up most of the Sun?', 'ดวงอาทิตย์ประกอบด้วยแก๊สอะไรมากที่สุด?'), answers: ['hydrogen', 'H', 'H2', 'ไฮโดรเจน'], show: L('Hydrogen', 'ไฮโดรเจน'), explain: L('About 73% hydrogen; fusing it into helium makes sunlight.', 'เป็นไฮโดรเจนราว 73% การหลอมไฮโดรเจนเป็นฮีเลียมคือที่มาของแสงอาทิตย์') },
  { id: 'eight', q: L('How many planets are there in our Solar System?', 'ระบบสุริยะของเรามีดาวเคราะห์กี่ดวง?'), answers: ['8', 'eight', 'แปด', '8 ดวง'], num: { value: 8, tol: 0 }, show: L('8', '8 ดวง'), explain: L('Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. Pluto became a dwarf planet in 2006.', 'พุธ ศุกร์ โลก อังคาร พฤหัสบดี เสาร์ ยูเรนัส เนปจูน ส่วนพลูโตเป็นดาวเคราะห์แคระตั้งแต่ปี 2006') },
  { id: 'enceladus', q: L('Which moon of Saturn sprays water geysers from its south pole?', 'ดวงจันทร์ดวงใดของดาวเสาร์พ่นน้ำพุออกมาจากขั้วใต้?'), answers: ['Enceladus', 'เอนเซลาดัส'], show: L('Enceladus', 'เอนเซลาดัส'), explain: L('Cassini flew through the plumes and tasted salt and organic molecules from its hidden ocean.', 'ยาน Cassini บินผ่านละอองน้ำพุ และพบเกลือกับโมเลกุลอินทรีย์จากมหาสมุทรที่ซ่อนอยู่') },
  { id: 'heart', q: L('Which dwarf planet has a giant heart-shaped plain of nitrogen ice?', 'ดาวเคราะห์แคระดวงใดมีที่ราบน้ำแข็งไนโตรเจนรูปหัวใจขนาดใหญ่?'), answers: ['Pluto', 'ดาวพลูโต', 'พลูโต'], show: L('Pluto', 'ดาวพลูโต'), explain: L('New Horizons photographed the “heart” (Tombaugh Regio) in 2015.', 'ยาน New Horizons ถ่ายภาพ "หัวใจ" (ทอมบอเรจิโอ) ได้ในปี 2015') },
  { id: 'titan', q: L('What is the name of Saturn’s largest moon, with a thick orange atmosphere?', 'ดวงจันทร์ที่ใหญ่ที่สุดของดาวเสาร์ ซึ่งมีบรรยากาศสีส้มหนาทึบ ชื่ออะไร?'), answers: ['Titan', 'ไททัน'], show: L('Titan', 'ไททัน'), explain: L('Titan has methane rain, rivers and lakes; the Huygens probe landed there in 2005.', 'ไททันมีฝน แม่น้ำ และทะเลสาบมีเทน ยาน Huygens ลงจอดที่นั่นในปี 2005') },
  { id: 'farthest', q: L('Which planet is farthest from the Sun?', 'ดาวเคราะห์ดวงใดอยู่ไกลดวงอาทิตย์ที่สุด?'), answers: ['Neptune', 'ดาวเนปจูน', 'เนปจูน'], show: L('Neptune', 'ดาวเนปจูน'), explain: L('About 4.5 billion km out — one orbit takes 165 years.', 'อยู่ไกลราว 4,500 ล้านกม. โคจรรอบหนึ่งใช้เวลา 165 ปี') },
  { id: 'ganymede', q: L('What is the largest moon in the Solar System?', 'ดวงจันทร์บริวารที่ใหญ่ที่สุดในระบบสุริยะคือดวงใด?'), answers: ['Ganymede', 'แกนีมีด', 'แกนิมีด'], show: L('Ganymede', 'แกนีมีด'), explain: L('Jupiter’s Ganymede is bigger than Mercury and has its own magnetic field.', 'แกนีมีดของดาวพฤหัสบดีใหญ่กว่าดาวพุธ และมีสนามแม่เหล็กของตัวเอง') },
  { id: 'halley', q: L('About how many years does Halley’s Comet take to come back?', 'ดาวหางฮัลเลย์กลับมาให้เห็นทุก ๆ ประมาณกี่ปี?'), answers: ['76', 'seventy six', 'เจ็ดสิบหก'], num: { value: 76, tol: 3 }, show: L('About 76 years', 'ราว 76 ปี'), explain: L('It last passed in 1986 and returns in 2061.', 'ผ่านมาครั้งล่าสุดปี 1986 และจะกลับมาอีกในปี 2061') },
  { id: 'europa', q: L('What is hidden under the ice of Jupiter’s moon Europa?', 'ใต้เปลือกน้ำแข็งของดวงจันทร์ยูโรปามีอะไรซ่อนอยู่?'), answers: ['ocean', 'salt water', 'water', 'an ocean', 'มหาสมุทร', 'น้ำ', 'น้ำเค็ม', 'ทะเล'], show: L('A salty ocean', 'มหาสมุทรน้ำเค็ม'), explain: L('A global ocean with about twice the water of all Earth’s oceans.', 'มหาสมุทรทั่วดาวที่มีน้ำมากกว่ามหาสมุทรทั้งหมดบนโลกราว 2 เท่า') },
  { id: 'iontail', q: L('A comet’s blue ion tail always points … ? (toward / away from the Sun)', 'หางไอออนสีฟ้าของดาวหางชี้ไปทางไหนเสมอ? (เข้าหา / ออกจากดวงอาทิตย์)'), answers: ['away from the Sun', 'away', 'ออกจากดวงอาทิตย์', 'ชี้ออกจากดวงอาทิตย์', 'ตรงข้ามดวงอาทิตย์', 'ออก'], show: L('Away from the Sun', 'ออกจากดวงอาทิตย์'), explain: L('The solar wind blows it straight back, so it can even lead the comet.', 'ลมสุริยะเป่ามันตรงออกไป มันจึงชี้ออกจากดวงอาทิตย์เสมอ แม้ตอนดาวหางกำลังเคลื่อนออกก็ตาม') },
  { id: 'redspot', q: L('Jupiter’s Great Red Spot is a giant … ?', 'จุดแดงใหญ่บนดาวพฤหัสบดีคืออะไร?'), answers: ['storm', 'hurricane', 'cyclone', 'พายุ', 'พายุหมุน', 'พายุยักษ์'], show: L('Storm', 'พายุ'), explain: L('A storm wider than Earth that has been raging for at least 190 years.', 'พายุที่กว้างกว่าโลก และโหมกระหน่ำมาอย่างน้อย 190 ปี') },
];

/** The four moods of the mascot, by score out of 3. */
export const CHEERS: L10n[] = [
  L('It’s okay — this isn’t a failure. Just thank yourself for answering; that is already enough. Let’s learn again together!', 'ไม่เป็นไรนะ นี่ไม่ใช่ความล้มเหลวของเธอ อย่างน้อย ๆ ก็ขอบคุณตัวเองที่ได้ตอบคำถามนี้ก็พอแล้ว มาเรียนรู้ใหม่ด้วยกันนะ'),
  L('Well done! The answer you got right came from your own ability — stay happy!', 'เก่งมาก อย่างน้อยคำตอบที่เธอตอบถูกก็มาจากความสามารถของเธอ แฮปปี้เข้าไว้นะ'),
  L('Great job! See? You’ve just learned something new.', 'เก่งมาก เห็นมั้ย ได้ความรู้เพิ่มแล้ว'),
  L('Amazing! Don’t forget to thank yourself, too.', 'เก่งมาก อย่าลืมขอบคุณตัวเองด้วยนะ'),
];
