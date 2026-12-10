/**
 * Interior structure ("what it is made of") for the cutaway view.
 * Radii are fractions of the body's radius (outer edge of each layer), inner → outer.
 * Sources: NASA Science body pages ("Structure" sections), NASA InSight (Mars core),
 * Juno (Jupiter), Cassini (Saturn, Titan, Enceladus), Dawn (Ceres), New Horizons (Pluto).
 */
import type { L10n } from './bodies';

export interface Layer {
  to: number;
  color: string;
  name: L10n;
  stuff: L10n;
}

export interface Composition {
  summary: L10n;
  layers: Layer[];
}

const L = (to: number, color: string, name: [string, string], stuff: [string, string]): Layer => ({
  to,
  color,
  name: { en: name[0], th: name[1] },
  stuff: { en: stuff[0], th: stuff[1] },
});

const C = {
  innerCore: '#FFE27A',
  core: '#FFB547',
  outerCore: '#FF7A2F',
  mantle: '#C8442B',
  mantle2: '#8E2F2A',
  crust: '#6E5644',
  rock: '#8B6B4A',
  metallicH: '#7B5CFF',
  liquidH: '#3E7BFF',
  ice: '#BDEBFF',
  ocean: '#1F6FE0',
  slush: '#5AA7C9',
};

export const COMPOSITION: Record<string, Composition> = {
  sun: {
    summary: { en: 'A ball of hot plasma: about 73% hydrogen and 25% helium by mass.', th: 'ลูกบอลพลาสมาร้อน ประกอบด้วยไฮโดรเจนราว 73% และฮีเลียม 25% โดยมวล' },
    layers: [
      L(0.25, '#FFF4C2', ['Core', 'แกนกลาง'], ['Nuclear fusion turns hydrogen into helium at ~15 million °C.', 'ปฏิกิริยานิวเคลียร์ฟิวชันเปลี่ยนไฮโดรเจนเป็นฮีเลียมที่ ~15 ล้าน °C']),
      L(0.7, '#FFC24A', ['Radiative zone', 'เขตการแผ่รังสี'], ['Light takes up to 170,000 years to random-walk through this layer.', 'แสงใช้เวลาถึง 170,000 ปีกว่าจะผ่านชั้นนี้']),
      L(0.985, '#FF8A2E', ['Convective zone', 'เขตการพาความร้อน'], ['Hot plasma rises and sinks like boiling water.', 'พลาสมาร้อนลอยขึ้นและจมลงเหมือนน้ำเดือด']),
      L(1, '#E0521F', ['Photosphere', 'โฟโตสเฟียร์'], ['The visible “surface”, about 5,500 °C.', '“พื้นผิว” ที่มองเห็นได้ ราว 5,500 °C']),
    ],
  },
  mercury: {
    summary: { en: 'A rocky planet with a gigantic iron core — about 85% of its radius.', th: 'ดาวหินที่มีแกนเหล็กขนาดมหึมา ราว 85% ของรัศมี' },
    layers: [
      L(0.85, C.core, ['Iron core', 'แกนเหล็ก'], ['Partly molten iron, generating a weak magnetic field.', 'เหล็กหลอมเหลวบางส่วน สร้างสนามแม่เหล็กอ่อน ๆ']),
      L(0.985, C.mantle, ['Rocky mantle', 'เนื้อดาวหิน'], ['Silicate rock about 400 km thick.', 'หินซิลิเกตหนาราว 400 กม.']),
      L(1, C.crust, ['Crust', 'เปลือก'], ['About 35 km of cratered rock.', 'หินที่มีหลุมอุกกาบาตหนาราว 35 กม.']),
    ],
  },
  venus: {
    summary: { en: 'Rock and metal like Earth, under a crushing CO₂ atmosphere and sulfuric-acid clouds.', th: 'หินและโลหะคล้ายโลก ใต้บรรยากาศ CO₂ ที่หนักอึ้งและเมฆกรดกำมะถัน' },
    layers: [
      L(0.54, C.core, ['Iron–nickel core', 'แกนเหล็ก–นิกเกิล'], ['About 3,200 km across, probably partly liquid.', 'กว้างราว 3,200 กม. อาจเป็นของเหลวบางส่วน']),
      L(0.99, C.mantle, ['Rocky mantle', 'เนื้อดาวหิน'], ['Hot silicate rock that feeds Venus’ many volcanoes.', 'หินซิลิเกตร้อนที่ป้อนภูเขาไฟจำนวนมากบนดาวศุกร์']),
      L(1, C.crust, ['Basalt crust', 'เปลือกบะซอลต์'], ['Young volcanic rock, about 30 km thick.', 'หินภูเขาไฟอายุน้อย หนาราว 30 กม.']),
    ],
  },
  earth: {
    summary: { en: 'Layers of iron, rock and a thin crust — wrapped in liquid oceans and a nitrogen–oxygen atmosphere.', th: 'ชั้นของเหล็ก หิน และเปลือกบาง ๆ ห่อหุ้มด้วยมหาสมุทรของเหลวและบรรยากาศไนโตรเจน–ออกซิเจน' },
    layers: [
      L(0.19, C.innerCore, ['Inner core', 'แก่นโลกชั้นใน'], ['Solid iron–nickel, as hot as the Sun’s surface (~5,400 °C).', 'เหล็ก–นิกเกิลของแข็ง ร้อนเท่าผิวดวงอาทิตย์ (~5,400 °C)']),
      L(0.55, C.outerCore, ['Outer core', 'แก่นโลกชั้นนอก'], ['Liquid iron whose flow generates Earth’s magnetic field.', 'เหล็กเหลวที่ไหลวนจนเกิดสนามแม่เหล็กโลก']),
      L(0.99, C.mantle, ['Mantle', 'เนื้อโลก'], ['Hot rock that creeps slowly, driving plate tectonics.', 'หินร้อนที่ไหลอย่างช้า ๆ ขับเคลื่อนแผ่นเปลือกโลก']),
      L(1, C.crust, ['Crust', 'เปลือกโลก'], ['5–70 km thick: oceanic basalt and continental granite.', 'หนา 5–70 กม. บะซอลต์ใต้มหาสมุทรและแกรนิตบนทวีป']),
    ],
  },
  moon: {
    summary: { en: 'A rocky world with a small iron core, probably formed from debris after a giant impact on early Earth.', th: 'โลกหินที่มีแกนเหล็กเล็ก ๆ น่าจะเกิดจากเศษซากหลังการชนครั้งใหญ่กับโลกยุคแรก' },
    layers: [
      L(0.14, C.innerCore, ['Inner core', 'แกนชั้นใน'], ['Solid iron, about 480 km across.', 'เหล็กของแข็ง กว้างราว 480 กม.']),
      L(0.2, C.outerCore, ['Outer core', 'แกนชั้นนอก'], ['A thin shell of liquid iron.', 'เปลือกบาง ๆ ของเหล็กเหลว']),
      L(0.29, '#E0663A', ['Partial-melt layer', 'ชั้นหลอมบางส่วน'], ['Slightly molten rock above the core.', 'หินที่หลอมเหลวเล็กน้อยเหนือแกน']),
      L(0.975, C.mantle2, ['Mantle', 'เนื้อดวงจันทร์'], ['Dense rock, the source of the dark mare lavas.', 'หินหนาแน่น ต้นกำเนิดลาวาสีเข้มของทะเลจันทร์']),
      L(1, '#9C9488', ['Crust', 'เปลือก'], ['About 30–50 km of bright anorthosite.', 'หินแอนอร์โทไซต์สีสว่างหนาราว 30–50 กม.']),
    ],
  },
  mars: {
    summary: { en: 'A rocky planet with an iron-sulfur core; its red colour is rust (iron oxide) in the dust.', th: 'ดาวหินที่มีแกนเหล็ก-กำมะถัน สีแดงมาจากสนิม (เหล็กออกไซด์) ในฝุ่น' },
    layers: [
      L(0.54, C.core, ['Liquid iron-sulfur core', 'แกนเหล็ก-กำมะถันเหลว'], ['About 1,830 km in radius, measured by NASA’s InSight lander.', 'รัศมีราว 1,830 กม. วัดโดยยานอินไซต์ของ NASA']),
      L(0.985, C.mantle, ['Rocky mantle', 'เนื้อดาวหิน'], ['Silicate rock that once fed giant volcanoes.', 'หินซิลิเกตที่เคยป้อนภูเขาไฟยักษ์']),
      L(1, '#A84A2A', ['Crust', 'เปลือก'], ['About 24–72 km thick, covered in red iron-oxide dust.', 'หนาราว 24–72 กม. ปกคลุมด้วยฝุ่นเหล็กออกไซด์สีแดง']),
    ],
  },
  ceres: {
    summary: { en: 'A dwarf planet of rock and ice with salty brine below the surface.', th: 'ดาวเคราะห์แคระที่ทำจากหินและน้ำแข็ง มีน้ำเกลืออยู่ใต้ผิว' },
    layers: [
      L(0.8, C.rock, ['Rocky interior', 'ภายในที่เป็นหิน'], ['Hydrated rock and clay.', 'หินและดินเหนียวที่มีน้ำผสม']),
      L(0.93, C.slush, ['Muddy brine layer', 'ชั้นน้ำเกลือข้นโคลน'], ['A possible reservoir of salty water.', 'อาจเป็นแหล่งน้ำเค็มใต้ดิน']),
      L(1, '#6A6460', ['Icy-rock crust', 'เปลือกหินผสมน้ำแข็ง'], ['About 40 km of rock, salts and ice.', 'หิน เกลือ และน้ำแข็งหนาราว 40 กม.']),
    ],
  },
  jupiter: {
    summary: { en: 'A gas giant of hydrogen and helium — it has no solid surface to stand on.', th: 'ดาวก๊าซยักษ์ที่ทำจากไฮโดรเจนและฮีเลียม ไม่มีพื้นผิวแข็งให้ยืน' },
    layers: [
      L(0.3, C.core, ['Dilute core', 'แกนเจือจาง'], ['A fuzzy mix of rock, ice and metal (Juno data).', 'ส่วนผสมไม่ชัดเจนของหิน น้ำแข็ง และโลหะ (ข้อมูลยานจูโน)']),
      L(0.78, C.metallicH, ['Metallic hydrogen', 'ไฮโดรเจนโลหะ'], ['Hydrogen squeezed until it conducts electricity — the source of Jupiter’s huge magnetic field.', 'ไฮโดรเจนถูกบีบอัดจนนำไฟฟ้าได้ ต้นกำเนิดสนามแม่เหล็กมหาศาล']),
      L(0.97, C.liquidH, ['Liquid hydrogen', 'ไฮโดรเจนเหลว'], ['Hydrogen and helium that gradually thin into gas.', 'ไฮโดรเจนและฮีเลียมที่ค่อย ๆ เจือจางเป็นก๊าซ']),
      L(1, '#D8B48A', ['Cloud layers', 'ชั้นเมฆ'], ['Ammonia, ammonium hydrosulfide and water clouds.', 'เมฆแอมโมเนีย แอมโมเนียมไฮโดรซัลไฟด์ และน้ำ']),
    ],
  },
  saturn: {
    summary: { en: 'Mostly hydrogen and helium, less dense than water, with rings of water ice.', th: 'ส่วนใหญ่เป็นไฮโดรเจนและฮีเลียม ความหนาแน่นน้อยกว่าน้ำ มีวงแหวนเป็นน้ำแข็ง' },
    layers: [
      L(0.22, C.core, ['Rocky-icy core', 'แกนหินผสมน้ำแข็ง'], ['Perhaps 10–20 Earth masses of rock, metal and ice.', 'อาจหนัก 10–20 เท่าของมวลโลก ทั้งหิน โลหะ และน้ำแข็ง']),
      L(0.5, C.metallicH, ['Metallic hydrogen', 'ไฮโดรเจนโลหะ'], ['Electrically conducting hydrogen that makes the magnetic field.', 'ไฮโดรเจนที่นำไฟฟ้าได้ สร้างสนามแม่เหล็ก']),
      L(0.97, C.liquidH, ['Liquid hydrogen', 'ไฮโดรเจนเหลว'], ['Grades smoothly into the atmosphere.', 'ค่อย ๆ กลายเป็นชั้นบรรยากาศ']),
      L(1, '#E6D3A3', ['Cloud layers', 'ชั้นเมฆ'], ['Hazy ammonia clouds.', 'เมฆแอมโมเนียขุ่นมัว']),
    ],
  },
  uranus: {
    summary: { en: 'An “ice giant”: a hot, dense fluid of water, methane and ammonia around a small rocky core.', th: '“ดาวยักษ์น้ำแข็ง” ของไหลร้อนหนาแน่นของน้ำ มีเทน และแอมโมเนีย รอบแกนหินเล็ก ๆ' },
    layers: [
      L(0.2, C.rock, ['Rocky core', 'แกนหิน'], ['Silicates and iron-nickel, about Earth’s mass.', 'ซิลิเกตและเหล็ก-นิกเกิล มวลพอ ๆ กับโลก']),
      L(0.75, C.slush, ['Icy mantle', 'เนื้อดาวน้ำแข็ง'], ['A hot, slushy ocean of water, ammonia and methane “ices”.', 'มหาสมุทรร้อนข้นของ “น้ำแข็ง” น้ำ แอมโมเนีย และมีเทน']),
      L(1, '#7FE3E8', ['Atmosphere', 'บรรยากาศ'], ['Hydrogen, helium and methane.', 'ไฮโดรเจน ฮีเลียม และมีเทน']),
    ],
  },
  neptune: {
    summary: { en: 'An ice giant like Uranus, with the strongest winds in the Solar System.', th: 'ดาวยักษ์น้ำแข็งคล้ายยูเรนัส มีลมแรงที่สุดในระบบสุริยะ' },
    layers: [
      L(0.25, C.rock, ['Rocky core', 'แกนหิน'], ['Rock and metal, about 1.2 Earth masses.', 'หินและโลหะ ราว 1.2 เท่าของมวลโลก']),
      L(0.8, C.slush, ['Icy mantle', 'เนื้อดาวน้ำแข็ง'], ['Hot dense water, ammonia and methane.', 'น้ำ แอมโมเนีย และมีเทนร้อนหนาแน่น']),
      L(1, '#3F5BFF', ['Atmosphere', 'บรรยากาศ'], ['Hydrogen, helium and methane clouds.', 'ไฮโดรเจน ฮีเลียม และเมฆมีเทน']),
    ],
  },
  pluto: {
    summary: { en: 'A rocky core under an icy shell — maybe hiding a liquid water ocean.', th: 'แกนหินใต้เปลือกน้ำแข็ง อาจซ่อนมหาสมุทรน้ำของเหลวไว้' },
    layers: [
      L(0.7, C.rock, ['Rocky core', 'แกนหิน'], ['About 850 km in radius.', 'รัศมีราว 850 กม.']),
      L(0.85, C.ocean, ['Possible ocean', 'มหาสมุทรที่อาจมีอยู่'], ['A layer of liquid water may persist under the ice.', 'อาจมีชั้นน้ำของเหลวอยู่ใต้น้ำแข็ง']),
      L(1, C.ice, ['Ice shell', 'เปลือกน้ำแข็ง'], ['Water ice topped with frozen nitrogen, methane and CO.', 'น้ำแข็งที่ปกคลุมด้วยไนโตรเจน มีเทน และ CO แข็ง']),
    ],
  },
  io: { summary: { en: 'Rock and iron, heated by Jupiter’s tides into the most volcanic place known.', th: 'หินและเหล็ก ถูกแรงไทดัลของดาวพฤหัสบดีทำให้ร้อนจนมีภูเขาไฟมากที่สุด' }, layers: [L(0.52, C.core, ['Iron core', 'แกนเหล็ก'], ['Iron and iron sulfide.', 'เหล็กและเหล็กซัลไฟด์']), L(0.98, C.mantle, ['Partly molten mantle', 'เนื้อดาวหลอมบางส่วน'], ['Magma feeding 400+ active volcanoes.', 'แมกมาที่ป้อนภูเขาไฟคุกรุ่นกว่า 400 ลูก']), L(1, '#E8D26A', ['Sulfur crust', 'เปลือกกำมะถัน'], ['Rock coated in sulfur and SO₂ frost.', 'หินเคลือบด้วยกำมะถันและน้ำค้างแข็ง SO₂'])] },
  europa: { summary: { en: 'An ice shell over a salty ocean holding twice the water of Earth’s oceans.', th: 'เปลือกน้ำแข็งเหนือมหาสมุทรน้ำเค็มที่มีน้ำมากกว่ามหาสมุทรโลกสองเท่า' }, layers: [L(0.4, C.core, ['Iron core', 'แกนเหล็ก'], ['Metallic iron–nickel.', 'เหล็ก–นิกเกิล']), L(0.88, C.rock, ['Rocky mantle', 'เนื้อดาวหิน'], ['Silicate rock.', 'หินซิลิเกต']), L(0.97, C.ocean, ['Global ocean', 'มหาสมุทรทั่วดาว'], ['Liquid salt water, 60–150 km deep.', 'น้ำเค็มของเหลวลึก 60–150 กม.']), L(1, C.ice, ['Ice shell', 'เปลือกน้ำแข็ง'], ['15–25 km of water ice.', 'น้ำแข็งหนา 15–25 กม.'])] },
  ganymede: { summary: { en: 'The largest moon: rock, iron and ice, with its own magnetic field and a buried ocean.', th: 'ดวงจันทร์ใหญ่ที่สุด หิน เหล็ก และน้ำแข็ง มีสนามแม่เหล็กของตัวเองและมหาสมุทรใต้ดิน' }, layers: [L(0.25, C.core, ['Iron core', 'แกนเหล็ก'], ['Liquid iron makes a magnetic field.', 'เหล็กเหลวสร้างสนามแม่เหล็ก']), L(0.55, C.rock, ['Rocky mantle', 'เนื้อดาวหิน'], ['Silicate rock.', 'หินซิลิเกต']), L(0.88, C.slush, ['Ice & ocean layers', 'ชั้นน้ำแข็งและมหาสมุทร'], ['High-pressure ice sandwiching salty water.', 'น้ำแข็งความดันสูงประกบน้ำเค็ม']), L(1, C.ice, ['Ice crust', 'เปลือกน้ำแข็ง'], ['About 150 km of ice.', 'น้ำแข็งหนาราว 150 กม.'])] },
  callisto: { summary: { en: 'A mix of rock and ice that never fully separated into layers.', th: 'ส่วนผสมของหินและน้ำแข็งที่ไม่เคยแยกเป็นชั้นอย่างสมบูรณ์' }, layers: [L(0.8, '#6E6258', ['Rock–ice mixture', 'หินผสมน้ำแข็ง'], ['Rock and ice, partly separated.', 'หินและน้ำแข็งที่แยกตัวบางส่วน']), L(0.92, C.ocean, ['Possible ocean', 'มหาสมุทรที่อาจมีอยู่'], ['Salty water may lie here.', 'อาจมีน้ำเค็มอยู่']), L(1, '#7D7468', ['Icy crust', 'เปลือกน้ำแข็ง'], ['Dark, ancient cratered ice.', 'น้ำแข็งสีเข้มเก่าแก่เต็มไปด้วยหลุม'])] },
  titan: { summary: { en: 'Rock and ice beneath a thick nitrogen atmosphere with methane rain.', th: 'หินและน้ำแข็งใต้บรรยากาศไนโตรเจนหนาที่มีฝนมีเทน' }, layers: [L(0.7, C.rock, ['Rocky core', 'แกนหิน'], ['Hydrated silicate rock.', 'หินซิลิเกตที่มีน้ำผสม']), L(0.8, '#9CC9E0', ['High-pressure ice', 'น้ำแข็งความดันสูง'], ['Exotic dense ice phases.', 'น้ำแข็งความหนาแน่นสูงชนิดพิเศษ']), L(0.88, C.ocean, ['Subsurface ocean', 'มหาสมุทรใต้ผิว'], ['Salty water, possibly ammonia-rich.', 'น้ำเค็ม อาจมีแอมโมเนียมาก']), L(1, '#D9A55B', ['Ice shell', 'เปลือกน้ำแข็ง'], ['Water ice coated in organic haze fallout.', 'น้ำแข็งเคลือบด้วยฝุ่นสารอินทรีย์จากหมอก'])] },
  enceladus: { summary: { en: 'A small rocky core, a global ocean, and an ice shell that sprays water into space.', th: 'แกนหินเล็ก ๆ มหาสมุทรทั่วดาว และเปลือกน้ำแข็งที่พ่นน้ำออกสู่อวกาศ' }, layers: [L(0.75, C.rock, ['Porous rocky core', 'แกนหินพรุน'], ['Water circulates through hot rock — like hydrothermal vents.', 'น้ำไหลเวียนผ่านหินร้อน คล้ายปล่องน้ำพุร้อนใต้ทะเล']), L(0.88, C.ocean, ['Global ocean', 'มหาสมุทรทั่วดาว'], ['Salty, with organic molecules.', 'น้ำเค็มที่มีโมเลกุลอินทรีย์']), L(1, '#E9F2F7', ['Ice shell', 'เปลือกน้ำแข็ง'], ['Thin at the south pole, where the geysers erupt.', 'บางที่ขั้วใต้ซึ่งเป็นที่น้ำพุปะทุ'])] },
  triton: { summary: { en: 'Probably a captured Kuiper-belt world: rock and metal under nitrogen ice.', th: 'น่าจะเป็นวัตถุจากแถบไคเปอร์ที่ถูกจับไว้ หินและโลหะใต้น้ำแข็งไนโตรเจน' }, layers: [L(0.7, C.rock, ['Rock–metal core', 'แกนหิน–โลหะ'], ['About two-thirds of its mass.', 'ราวสองในสามของมวล']), L(1, '#D6C8C4', ['Ice mantle & crust', 'เนื้อและเปลือกน้ำแข็ง'], ['Water ice with frozen nitrogen on top.', 'น้ำแข็งที่มีไนโตรเจนแข็งอยู่ด้านบน'])] },
};

/** Generic fallback for small bodies without a detailed model. */
export function compositionFor(id: string): Composition {
  return (
    COMPOSITION[id] ?? {
      summary: { en: 'A small world of rock and ice.', th: 'โลกเล็ก ๆ ที่ทำจากหินและน้ำแข็ง' },
      layers: [
        L(0.7, C.rock, ['Rocky interior', 'ภายในที่เป็นหิน'], ['Silicate rock.', 'หินซิลิเกต']),
        L(1, C.ice, ['Icy crust', 'เปลือกน้ำแข็ง'], ['Water ice and frozen gases.', 'น้ำแข็งและก๊าซแช่แข็ง']),
      ],
    }
  );
}
