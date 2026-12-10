# Solar Atlas

เว็บไซต์ระบบสุริยะแบบเลื่อนยาวหน้าเดียว สไตล์การ์ตูนมัลติเวิร์ส ภาษาไทย/อังกฤษ
A one-page, long-scroll Solar System site in a comic "multiverse" style (Thai / English).

## เริ่มใช้งาน / Getting started

ต้องมี [Node.js](https://nodejs.org/) เวอร์ชัน 20 ขึ้นไป (Requires Node.js 20+)

```bash
npm install      # ติดตั้งไลบรารี / install dependencies
npm run dev      # เปิดเว็บแบบแก้แล้วเห็นผลทันที → http://localhost:5173
npm run build    # สร้างไฟล์เว็บจริงไว้ในโฟลเดอร์ dist/
npm run preview  # เปิดดูผลจาก dist/
```

โฟลเดอร์ `dist/` คือเว็บที่ build แล้ว อัปขึ้นโฮสต์แบบ static ได้เลย (Netlify, Vercel, GitHub Pages, Cloudflare Pages)
`dist/` is the built site — upload it to any static host.

## โครงสร้าง / Layout

| ที่ / Path | คืออะไร / What |
|---|---|
| `index.html` | โครงหน้าเว็บ, หน้าแรก (วงโคจร), footer |
| `src/main.ts` | จุดเริ่มต้น: ฉาก 3D, วาร์ป, การ์ดข้อมูล |
| `src/styles.css` | สไตล์ทั้งหมด (ฟอนต์อยู่ที่ตัวแปร `--font-*` บนสุด) |
| `src/data/bodies.ts` | ข้อมูลดาว (อ้างอิง NASA Planetary Fact Sheet) และลำดับบท |
| `src/i18n/th.json`, `en.json` | ข้อความภาษาไทย / อังกฤษ |
| `src/scene/` | กล้อง, ฉาก, เอฟเฟกต์การ์ตูน |
| `src/bodies/` | ดาวแต่ละดวง, การหมุน 360°, ผ่าดูข้างใน |
| `src/picking/` | คลิกระบุสถานที่บนดาว / บนโลก |
| `src/ui/` | แถบนำทาง, แผงข้อมูล, ป้ายบนวงโคจร |
| `public/geo/earth.topo.json` | แผนที่โลก (สร้างจาก Natural Earth ด้วย `scripts/build-geo.mjs`) |

## เครดิต / Credits

- ข้อมูล: NASA Planetary Fact Sheet, NASA Science, IAU/USGS Gazetteer of Planetary Nomenclature
- แผนที่: Natural Earth (public domain), world-countries
- ฟอนต์: Chakra Petch, Anton, Bangers, Space Grotesk (SIL Open Font License)
- ไลบรารี: Three.js, postprocessing, GSAP, Lenis, d3-geo, topojson, Vite, TypeScript
