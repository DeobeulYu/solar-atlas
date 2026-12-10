import type { Lang } from '../data/bodies';
import { BODY_BY_ID } from '../data/bodies';
import { classifyColour, colourKey, type ColourEntry } from '../data/colours';

/**
 * "Where is this colour?" — take the world's own painted map, keep only the pixels that
 * belong to one colour of the key (the rest goes grey), outline them, and show the result
 * twice: as a little globe turned toward where that colour is most common, and as the
 * flat map. Also returns how much of the surface it covers and its hot spot.
 */
const MW = 360, MH = 180;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export interface ColourSpot {
  lat: number;
  lon: number;
  share: number;
}

function analyse(bodyId: string, src: CanvasImageSource, key: string) {
  const c = document.createElement('canvas');
  c.width = MW;
  c.height = MH;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(src, 0, 0, MW, MH);
  const img = ctx.getImageData(0, 0, MW, MH);
  const d = img.data;
  const mask = new Uint8Array(MW * MH);
  const GX = 24, GY = 12;
  const grid = new Float32Array(GX * GY);
  let hit = 0, total = 0;
  for (let y = 0; y < MH; y++) {
    const w = Math.cos(((y + 0.5) / MH - 0.5) * Math.PI); // area weight
    for (let x = 0; x < MW; x++) {
      const i = (y * MW + x) * 4;
      const e = classifyColour(bodyId, [d[i], d[i + 1], d[i + 2]]);
      total += w;
      if (e?.key === key) {
        mask[y * MW + x] = 1;
        hit += w;
        grid[Math.floor((y / MH) * GY) * GX + Math.floor((x / MW) * GX)] += w;
      }
    }
  }
  // highlighted map: the colour keeps its paint, everything else fades to grey, edges inked
  const out = ctx.createImageData(MW, MH);
  const o = out.data;
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const k = y * MW + x, i = k * 4;
      if (mask[k]) {
        const edge = (x > 0 && !mask[k - 1]) || (x < MW - 1 && !mask[k + 1]) || (y > 0 && !mask[k - MW]) || (y < MH - 1 && !mask[k + MW]);
        if (edge) {
          o[i] = 255;
          o[i + 1] = 43;
          o[i + 2] = 214;
        } else {
          o[i] = d[i];
          o[i + 1] = d[i + 1];
          o[i + 2] = d[i + 2];
        }
      } else {
        const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) * 0.32 + 22;
        o[i] = l;
        o[i + 1] = l;
        o[i + 2] = l + 8;
      }
      o[i + 3] = 255;
    }
  let best = 0;
  for (let i = 1; i < grid.length; i++) if (grid[i] > grid[best]) best = i;
  const spot: ColourSpot = {
    lat: 90 - ((Math.floor(best / GX) + 0.5) / GY) * 180,
    lon: ((best % GX) + 0.5) / GX * 360 - 180,
    share: total ? hit / total : 0,
  };
  return { out, spot };
}

/** Orthographic globe centred on (lat0, lon0), sampled from the highlighted map. */
function drawGlobe(cv: HTMLCanvasElement, map: ImageData, lat0: number, lon0: number): void {
  const S = cv.width;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(S, S);
  const p0 = (lat0 * Math.PI) / 180, l0 = (lon0 * Math.PI) / 180;
  const sp = Math.sin(p0), cp = Math.cos(p0);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / (S / 2) - 1, v = 1 - (y + 0.5) / (S / 2);
      const rho = Math.hypot(u, v);
      const i = (y * S + x) * 4;
      if (rho > 1) continue;
      const c = Math.asin(rho);
      const sc = Math.sin(c), cc = Math.cos(c);
      const lat = rho < 1e-6 ? p0 : Math.asin(cc * sp + (v * sc * cp) / rho);
      const lon = l0 + Math.atan2(u * sc, rho * cc * cp - v * sc * sp);
      let mx = Math.floor((((lon * 180) / Math.PI + 180) / 360) * MW) % MW;
      if (mx < 0) mx += MW;
      const my = Math.min(MH - 1, Math.max(0, Math.floor(((90 - (lat * 180) / Math.PI) / 180) * MH)));
      const j = (my * MW + mx) * 4;
      const shade = 0.55 + 0.45 * Math.sqrt(1 - rho * rho);
      img.data[i] = map.data[j] * shade;
      img.data[i + 1] = map.data[j + 1] * shade;
      img.data[i + 2] = map.data[j + 2] * shade;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0b0a14';
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2 - 1.5, 0, Math.PI * 2);
  ctx.stroke();
}

/** Build the dialog content into `host`. Returns the colour's hot spot (for "show on the 3-D world"). */
export function renderColourPreview(host: HTMLElement, bodyId: string, key: string, src: CanvasImageSource, lang: Lang): ColourSpot | null {
  const legend = colourKey(bodyId);
  const e: ColourEntry | undefined = legend.find((x) => x.key === key);
  if (!e) return null;
  const { out, spot } = analyse(bodyId, src, key);
  const th = lang === 'th';
  const world = BODY_BY_ID[bodyId]?.name[lang] ?? bodyId;
  const pct = spot.share * 100;
  const pctTxt = pct < 1 ? '< 1' : pct.toFixed(pct < 10 ? 1 : 0);
  const ns = spot.lat >= 0 ? (th ? 'เหนือ' : 'N') : th ? 'ใต้' : 'S';
  const ew = spot.lon >= 0 ? (th ? 'ตะวันออก' : 'E') : th ? 'ตะวันตก' : 'W';
  host.innerHTML = `
    <p class="modal__kind">${th ? 'สีนี้อยู่ตรงไหน?' : 'Where is this colour?'}</p>
    <h3 class="modal__title" id="modal-title"><i class="swatch swatch--big" style="--sw:${e.hex}"></i><span>${esc(e.name[lang])}</span></h3>
    <p class="modal__alt">${esc(e.name[th ? 'en' : 'th'])} · ${esc(world)}</p>
    <p class="modal__lead">${esc(e.what[lang])}</p>
    <div class="cprev">
      <figure class="cprev__globe"><canvas width="240" height="240" aria-hidden="true"></canvas><figcaption>${th ? 'หมุนไปยังจุดที่สีนี้หนาแน่นที่สุด' : 'Turned to where it is most common'}</figcaption></figure>
      <figure class="cprev__map"><canvas width="${MW}" height="${MH}" aria-hidden="true"></canvas><figcaption>${th ? 'แผนที่ทั้งดวง (ขอบสีชมพู = บริเวณที่เป็นสีนี้)' : 'Whole-world map (pink edge = this colour)'}</figcaption></figure>
    </div>
    <dl class="cprev__facts">
      <div><dt>${th ? 'ครอบคลุมพื้นผิว' : 'Covers'}</dt><dd>${th ? `ราว ${pctTxt}% ของพื้นผิว` : `about ${pctTxt}% of the surface`}</dd></div>
      <div><dt>${th ? 'จุดที่พบมากที่สุด' : 'Most common near'}</dt><dd>${Math.abs(spot.lat).toFixed(0)}°${ns}, ${Math.abs(spot.lon).toFixed(0)}°${ew}</dd></div>
    </dl>
    <div class="modal__actions"><button type="button" class="btn" data-show-colour autofocus>${th ? 'ชี้ให้ดูบนดาว 3 มิติ' : 'Show me on the 3-D world'}</button></div>
    <p class="colour__note">${th ? 'แผนที่นี้ทำจากพื้นผิวที่วาดไว้ในเว็บ (สีแบบการ์ตูน) จึงบอกตำแหน่งโดยประมาณของภูมิประเทศชนิดนั้น' : 'Made from the painted surface used on this site (stylised colours), so it shows roughly where that kind of terrain lies.'}</p>`;
  const [globe, map] = host.querySelectorAll('canvas');
  map.getContext('2d')!.putImageData(out, 0, 0);
  drawGlobe(globe, out, spot.lat, spot.lon);
  return spot;
}
