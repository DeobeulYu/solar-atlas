import * as THREE from 'three';
import type { Feature, Geometry, Position } from 'geojson';
import type { SolarSystem } from '../scene/SolarSystem';
import type { Body } from '../bodies/Body';
import { identify, loadEarthGeo, type EarthGeo } from './geo';
import { earthInfo, featureAt, featureInfo } from './info';
import type { PickInfo, Popup } from '../ui/Popup';
import { BODY_BY_ID } from '../data/bodies';
import { getLang } from '../i18n';
import { multiverse } from '../ui/multiverse';
import { setCursor } from '../ui/cursor';
import { classifyPatch, colourKey } from '../data/colours';
import { beltInfo, cometInfo, ringInfo } from './orbiters';

/** Something that orbits but is not a sphere: a ring zone, a belt rock, a comet part. */
type Special =
  | { kind: 'ring'; body: Body; r: number }
  | { kind: 'belt'; belt: 'asteroids' | 'kuiper'; mesh: THREE.InstancedMesh; index: number; hex: string }
  | { kind: 'comet'; part: 'coma' | 'ion' | 'dust' };
interface Hit {
  p: Pickable | null;
  point: THREE.Vector3;
  special?: Special;
  dist: number;
}
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();
const hexOf = (c: THREE.Color) => '#' + c.getHexString();

export const BODY_CHAPTER: Record<string, string> = {
  sun: 'sun', mercury: 'mercury', venus: 'venus', earth: 'earth', moon: 'moon', mars: 'mars', phobos: 'mars', deimos: 'mars',
  ceres: 'belt', jupiter: 'jupiter', io: 'jupiter', europa: 'jupiter', ganymede: 'jupiter', callisto: 'jupiter',
  saturn: 'saturn', titan: 'saturn', enceladus: 'saturn', uranus: 'uranus', miranda: 'uranus', titania: 'uranus',
  neptune: 'neptune', triton: 'neptune', pluto: 'kuiper', charon: 'kuiper', haumea: 'kuiper', makemake: 'kuiper', eris: 'kuiper',
  halley: 'comet',
};

/** Minimal shape the picker needs from Body and the Sun. */
interface Pickable {
  id: string;
  surface: THREE.Mesh;
  center: () => THREE.Vector3;
  radius: number;
  toLatLon: (w: THREE.Vector3) => { lat: number; lon: number; local: THREE.Vector3 };
  localToWorld: (l: THREE.Vector3, lift?: number) => THREE.Vector3;
  bounce: () => void;
  setHover: (on: boolean) => void;
  outlineParent: THREE.Object3D;
  body?: Body;
}

function lonLatToLocal(lon: number, lat: number, r = 1.006): THREE.Vector3 {
  const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, -Math.cos(la) * Math.sin(lo) * r);
}

/** GeoJSON geometry → line-segment positions on the unit sphere (densified). */
function geometryToSegments(g: Geometry): number[] {
  const out: number[] = [];
  const ring = (pts: Position[]) => {
    for (let i = 1; i < pts.length; i++) {
      const [lon0, lat0] = pts[i - 1];
      const [lon1, lat1] = pts[i];
      if (Math.abs(lon1 - lon0) > 180) continue; // antimeridian cut
      const steps = Math.max(1, Math.ceil(Math.hypot(lon1 - lon0, lat1 - lat0) / 1.2));
      let prev = lonLatToLocal(lon0, lat0);
      for (let s = 1; s <= steps; s++) {
        const k = s / steps;
        const cur = lonLatToLocal(lon0 + (lon1 - lon0) * k, lat0 + (lat1 - lat0) * k);
        out.push(prev.x, prev.y, prev.z, cur.x, cur.y, cur.z);
        prev = cur;
      }
    }
  };
  switch (g.type) {
    case 'Polygon':
      g.coordinates.forEach(ring);
      break;
    case 'MultiPolygon':
      g.coordinates.forEach((p) => p.forEach(ring));
      break;
    case 'LineString':
      ring(g.coordinates);
      break;
    case 'MultiLineString':
      g.coordinates.forEach(ring);
      break;
    default:
      break;
  }
  return out;
}

export class Picker {
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private pickables: Pickable[] = [];
  private byMesh = new Map<THREE.Object3D, Pickable>();
  private focus = new Set<string>();
  private hover: Pickable | null = null;
  private pointer = { x: 0, y: 0, moved: false, inside: false };
  private down: { x: number; y: number; lx: number; ly: number; target: Pickable | null; dragging: boolean; id: number; pan: boolean } | null = null;
  /** explore mode: dragging empty space pans the view */
  onPan: ((dx: number, dy: number) => void) | null = null;
  private beltLocal = new Map<THREE.InstancedMesh, Float32Array>();
  private geo: EarthGeo | null = null;
  private lastIdentify = 0;
  private hoverUid = '';
  private outline: THREE.LineSegments | null = null;
  private outlineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: true });
  private outlineHalo = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6, depthTest: true });
  enabled = true;
  onNavigate: (chapter: string) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private camera: THREE.PerspectiveCamera, private sys: SolarSystem, private popup: Popup) {
    for (const b of [...sys.bodies, sys.comet.nucleus]) {
      const p: Pickable = {
        id: b.id,
        surface: b.surface,
        center: () => b.root.position,
        radius: b.radius,
        toLatLon: (w) => b.toLatLon(w),
        localToWorld: (l, lift) => b.localToWorld(l, lift),
        bounce: () => b.bounce(),
        setHover: (on) => b.setHover(on),
        outlineParent: b.shapeGroup,
        body: b,
      };
      this.pickables.push(p);
      this.byMesh.set(b.surface, p);
    }
    const sun = sys.sun;
    const sunP: Pickable = {
      id: 'sun',
      surface: sun.surface,
      center: () => sun.group.position,
      radius: sun.radius,
      toLatLon: (w) => {
        const local = sun.surface.worldToLocal(w.clone()).normalize();
        return { lat: THREE.MathUtils.radToDeg(Math.asin(local.y)), lon: THREE.MathUtils.radToDeg(Math.atan2(-local.z, local.x)), local };
      },
      localToWorld: (l, lift = 1) => sun.surface.localToWorld(l.clone().multiplyScalar(sun.radius * lift)),
      bounce: () => sun.bounce(),
      setHover: () => {},
      outlineParent: sun.surface,
    };
    this.pickables.push(sunP);
    this.byMesh.set(sun.surface, sunP);

    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', () => {
      this.down?.target?.body?.release();
      this.down = null;
      document.documentElement.classList.remove('is-dragging');
    });
    canvas.addEventListener('pointerleave', () => {
      this.pointer.inside = false;
      this.setHover(null);
    });
    loadEarthGeo().then((g) => (this.geo = g)).catch(() => {});
  }

  setFocus(ids: string[]): void {
    this.focus = new Set(ids);
  }

  private onMove = (e: PointerEvent) => {
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.moved = true;
    this.pointer.inside = true;
    const d = this.down;
    if (d && d.pan && e.pointerId === d.id && this.onPan) {
      if (!d.dragging && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
        d.dragging = true;
        this.canvas.setPointerCapture(e.pointerId);
        document.documentElement.classList.add('is-dragging');
      }
      if (d.dragging) this.onPan(e.clientX - d.lx, e.clientY - d.ly);
      d.lx = e.clientX;
      d.ly = e.clientY;
      return;
    }
    if (d && d.target?.body && e.pointerId === d.id) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.dragging && Math.hypot(dx, dy) > 6) {
        d.dragging = true;
        this.canvas.setPointerCapture(e.pointerId);
        document.documentElement.classList.add('is-dragging');
        d.target.body.grab();
      }
      if (d.dragging) {
        // trackball: left/right and up/down (and every diagonal), no limits — a full 360° any way
        const k = 3.4 / (this.canvas.clientHeight || 800);
        d.target.body.drag((e.clientX - d.lx) * k, (e.clientY - d.ly) * k, this.camera);
      }
      d.lx = e.clientX;
      d.ly = e.clientY;
    }
  };

  private onDown = (e: PointerEvent) => {
    if (!this.enabled || e.button > 0) return;
    const hit = this.cast(e.clientX, e.clientY);
    const target = hit?.special ? null : (hit?.p ?? null);
    this.down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, target, dragging: false, id: e.pointerId, pan: !target && !!this.onPan && e.pointerType !== 'touch' };
  };

  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    document.documentElement.classList.remove('is-dragging');
    if (!d || !this.enabled) return;
    if (d.dragging) {
      d.target?.body?.release();
      if (d.pan) this.hoverUid = '';
      if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
      return;
    }
    const hit = this.cast(e.clientX, e.clientY);
    if (!hit) {
      if (!this.popup.panelOpen) this.popup.hide();
      return;
    }
    if (hit.special) this.tapSpecial(hit, e.clientX, e.clientY);
    else if (hit.p) this.tap(hit.p, hit.point, e.clientX, e.clientY);
  };

  /** Pin a label on (lat, lon) of a world and turn that spot to the camera (used by "show me"). */
  pin(bodyId: string, lat: number, lon: number): void {
    const p = this.pickables.find((x) => x.id === bodyId);
    if (!p) return;
    const local = lonLatToLocal(lon, lat, 1);
    const info = this.identifyAt(p, lat, lon);
    if (!info) return;
    p.body?.faceToward(local, this.camera);
    this.popup.show(info, { getWorld: () => p.localToWorld(local, 1.0), center: () => p.center(), radius: p.radius });
    this.hoverUid = '';
    this.drawOutline(p, info, lat, lon);
  }

  /** Public probe for zoom-to-cursor: the 3-D point under the pointer and the world there. */
  probe(x: number, y: number): { point: THREE.Vector3; body?: Body } | null {
    const h = this.cast(x, y);
    return h ? { point: h.point, body: h.special ? undefined : h.p?.body } : null;
  }

  private cast(x: number, y: number): Hit | null {
    this.ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    let best: Hit | null = null;
    const hits = this.ray.intersectObjects(
      this.pickables.map((p) => p.surface),
      false,
    );
    for (const h of hits) {
      const p = this.byMesh.get(h.object);
      if (p && h.object.visible) {
        best = { p, point: h.point, dist: h.distance };
        break;
      }
    }
    const sp = this.castSpecial(x, y);
    if (sp && (!best || sp.dist < best.dist)) best = sp;
    return best;
  }

  /** Rings, belt rocks and comet parts — only in their own chapters. */
  private castSpecial(x: number, y: number): Hit | null {
    if (!this.focus.size) return null;
    const ray = this.ray.ray;
    let best: Hit | null = null;
    const take = (h: Hit) => {
      if (!best || h.dist < best.dist) best = h;
    };
    // ring planes
    for (const id of ['saturn', 'uranus'] as const) {
      if (!this.focus.has(id)) continue;
      const b = this.sys.byId.get(id);
      const ring = b?.rings;
      if (!b || !ring || !ring.visible) continue;
      ring.updateWorldMatrix(true, false);
      const n = _v.set(0, 0, 1).transformDirection(ring.matrixWorld);
      const o = _w.setFromMatrixPosition(ring.matrixWorld);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, o);
      const hit = ray.intersectPlane(plane, new THREE.Vector3());
      if (!hit) continue;
      const local = ring.worldToLocal(hit.clone());
      const r = Math.hypot(local.x, local.y) / b.radius;
      const { inner, outer } = b.cfg.rings!;
      if (r >= inner && r <= outer) take({ p: null, point: hit, dist: hit.distanceTo(ray.origin), special: { kind: 'ring', body: b, r } });
    }
    // belt rocks (screen-space nearest instance)
    const belts: ['asteroids' | 'kuiper', THREE.InstancedMesh][] = [];
    if (this.focus.has('ceres')) belts.push(['asteroids', this.sys.asteroids], ['asteroids', this.sys.asteroidsNear]);
    if (this.focus.has('pluto')) belts.push(['kuiper', this.sys.kuiper], ['kuiper', this.sys.kuiperNear]);
    const W = window.innerWidth, H = window.innerHeight;
    for (const [name, mesh] of belts) {
      let loc = this.beltLocal.get(mesh);
      if (!loc) {
        loc = new Float32Array(mesh.count * 4);
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, _m);
          const sc = _v.setFromMatrixColumn(_m, 0).length();
          _w.setFromMatrixPosition(_m);
          loc.set([_w.x, _w.y, _w.z, sc], i * 4);
        }
        this.beltLocal.set(mesh, loc);
      }
      mesh.updateWorldMatrix(true, false);
      let bi = -1, bd = Infinity, bz = 0;
      const pxPerUnit = H / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2));
      for (let i = 0; i < mesh.count; i++) {
        _v.set(loc[i * 4], loc[i * 4 + 1], loc[i * 4 + 2]).applyMatrix4(mesh.matrixWorld);
        const dist = _v.distanceTo(ray.origin);
        _v.project(this.camera);
        if (_v.z > 1 || _v.z < -1) continue;
        const sx = (_v.x * 0.5 + 0.5) * W, sy = (-_v.y * 0.5 + 0.5) * H;
        const rad = Math.max(12, (loc[i * 4 + 3] * pxPerUnit) / dist + 6);
        const d = Math.hypot(sx - x, sy - y);
        if (d < rad && d / rad < bd) {
          bd = d / rad;
          bi = i;
          bz = dist;
        }
      }
      if (bi >= 0) {
        mesh.getColorAt(bi, _c);
        const point = new THREE.Vector3(loc[bi * 4], loc[bi * 4 + 1], loc[bi * 4 + 2]).applyMatrix4(mesh.matrixWorld);
        // a rock must win over the empty belt plane but lose to a planet in front of it
        take({ p: null, point, dist: bz, special: { kind: 'belt', belt: name, mesh, index: bi, hex: hexOf(_c) } });
      }
    }
    // comet coma + tails (tails are drawn on the GPU, so test them in screen space)
    if (this.focus.has('halley')) {
      const c = this.sys.comet;
      const head = c.pos;
      const toScreen = (v: THREE.Vector3) => {
        const p = v.clone().project(this.camera);
        return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z };
      };
      const hs = toScreen(head);
      const dHead = head.distanceTo(ray.origin);
      const comaR = (c.coma.scale.x * 0.25 * H) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * dHead);
      const segDist = (pts: { x: number; y: number }[]) => {
        let m = Infinity;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const abx = b.x - a.x, aby = b.y - a.y;
          const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / Math.max(1e-6, abx * abx + aby * aby)));
          m = Math.min(m, Math.hypot(a.x + abx * t - x, a.y + aby * t - y));
        }
        return m;
      };
      const tail = (pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>) => {
        const u = pts.material.uniforms;
        const out: { x: number; y: number }[] = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          const dir = u.uAway.value.clone().addScaledVector(u.uBack.value, (u.uCurve?.value ?? 0) * t).normalize();
          out.push(toScreen(head.clone().addScaledVector(dir, t * u.uLen.value)));
        }
        return out;
      };
      if (hs.z < 1) {
        const dc = Math.hypot(hs.x - x, hs.y - y);
        if (dc < Math.max(16, comaR)) take({ p: null, point: head.clone(), dist: dHead - 0.5, special: { kind: 'comet', part: 'coma' } });
        else {
          const di = segDist(tail(c.ion)), dd = segDist(tail(c.dust));
          const lim = 22;
          if (Math.min(di, dd) < lim) take({ p: null, point: head.clone(), dist: dHead, special: { kind: 'comet', part: di <= dd ? 'ion' : 'dust' } });
        }
      }
    }
    return best;
  }

  /** Where on screen the tail picks land — re-projected per frame for the tag. */
  private specialAnchor(h: Hit): { getWorld: () => THREE.Vector3; center: () => THREE.Vector3; free: true } {
    const sp = h.special!;
    if (sp.kind === 'ring') {
      const local = sp.body.rings!.worldToLocal(h.point.clone());
      const ring = sp.body.rings!;
      return { getWorld: () => ring.localToWorld(local.clone()), center: () => ring.localToWorld(local.clone()), free: true };
    }
    if (sp.kind === 'belt') {
      const mesh = sp.mesh;
      const loc = this.beltLocal.get(mesh)!;
      const i = sp.index;
      const w = () => new THREE.Vector3(loc[i * 4], loc[i * 4 + 1], loc[i * 4 + 2]).applyMatrix4(mesh.matrixWorld);
      return { getWorld: w, center: w, free: true };
    }
    const c = this.sys.comet;
    const off = h.point.clone().sub(c.pos);
    if (sp.part !== 'coma') {
      // pin the label a little way down the tail
      const u = (sp.part === 'ion' ? c.ion : c.dust).material.uniforms;
      return { getWorld: () => c.pos.clone().addScaledVector(u.uAway.value, u.uLen.value * 0.35), center: () => c.pos.clone(), free: true };
    }
    return { getWorld: () => c.pos.clone().add(off), center: () => c.pos.clone(), free: true };
  }

  private specialInfo(sp: Special): PickInfo {
    if (sp.kind === 'ring') return ringInfo(sp.body.id as 'saturn' | 'uranus', sp.r);
    if (sp.kind === 'belt') return beltInfo(sp.belt, sp.hex, sp.index + (sp.mesh.count < 200 ? 100000 : 0));
    return cometInfo(sp.part);
  }

  private tapSpecial(h: Hit, sx: number, sy: number): void {
    multiverse.burst(0.4, 0.25, 'tap', { x: sx, y: sy });
    const info = this.specialInfo(h.special!);
    if (this.popup.current?.uid === info.uid && !this.popup.panelOpen) {
      this.popup.openPanel();
      return;
    }
    this.popup.show(info, this.specialAnchor(h));
    this.hoverUid = '';
    this.drawSpecialOutline(h.special!, info);
  }

  /** Ring zone: two accent circles at its inner and outer edge. */
  private drawSpecialOutline(sp: Special, info: PickInfo): void {
    if (info.uid === this.hoverUid && this.outline) return;
    this.hoverUid = info.uid;
    this.clearOutline();
    if (sp.kind !== 'ring' || !info.ring) return;
    const R = sp.body.radius;
    const segs: number[] = [];
    for (const rr of [info.ring.from, info.ring.to]) {
      for (let i = 0; i < 160; i++) {
        const a0 = (i / 160) * Math.PI * 2, a1 = ((i + 1) / 160) * Math.PI * 2;
        segs.push(Math.cos(a0) * rr * R, Math.sin(a0) * rr * R, 0.002, Math.cos(a1) * rr * R, Math.sin(a1) * rr * R, 0.002);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    this.outlineMat.color.set(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffffff');
    const line = new THREE.LineSegments(geo, this.outlineMat);
    line.renderOrder = 6;
    line.raycast = () => {};
    sp.body.rings!.add(line);
    this.outline = line;
  }

  /** Tap: identify (level 1) → same region again opens details (level 2). Non-focus bodies navigate. */
  private tap(p: Pickable, point: THREE.Vector3, sx: number, sy: number): void {
    p.bounce();
    multiverse.burst(0.4, 0.25, 'tap', { x: sx, y: sy });
    if (!this.focus.has(p.id)) {
      this.onNavigate(BODY_CHAPTER[p.id] ?? 'overview');
      return;
    }
    const { lat, lon, local } = p.toLatLon(point);
    const info = this.identifyAt(p, lat, lon);
    if (!info) return;
    if (this.popup.current?.uid === info.uid && !this.popup.panelOpen) {
      this.popup.openPanel();
      return;
    }
    const anchorLocal = local.clone();
    this.popup.show(info, {
      getWorld: () => p.localToWorld(anchorLocal, 1.0),
      center: () => p.center(),
      radius: p.radius,
    });
    this.drawOutline(p, info, lat, lon);
    p.body?.faceToward(anchorLocal, this.camera);
  }

  private identifyAt(p: Pickable, lat: number, lon: number): PickInfo | null {
    if (p.id === 'earth') {
      if (!this.geo) return null;
      return earthInfo(identify(this.geo, lat, lon, window.innerWidth < 700 ? 1.1 : 0.7), lat, lon);
    }
    const info = featureInfo(p.id, lat, lon);
    const px = p.body?.sampleColour(lat, lon);
    const c = px ? classifyPatch(p.id, px) : null;
    if (!c) return info;
    const colour = { hex: c.hex, key: c.entry.key, name: c.entry.name, what: c.entry.what };
    const legend = colourKey(p.id);
    if (info.uid.includes(':zone:')) {
      // no named landmark here — the colour itself is the answer; keep the zone as a row
      return {
        ...info,
        uid: `${info.uid}:c:${c.entry.key}`,
        icon: 'colour',
        kind: { en: 'Colour here', th: 'สีตรงนี้' },
        name: c.entry.name,
        rows: [{ label: { en: 'Area', th: 'บริเวณ' }, value: info.name }, ...info.rows],
        colour,
        legend,
      };
    }
    return { ...info, uid: `${info.uid}:c:${c.entry.key}`, colour, legend };
  }

  private clearOutline(): void {
    if (this.outline) {
      this.outline.parent?.remove(this.outline);
      this.outline.geometry.dispose();
      this.outline = null;
    }
  }

  /** Accent outline of the hovered / tapped region, drawn just above the surface. */
  private drawOutline(p: Pickable, info: PickInfo, lat: number, lon: number): void {
    if (info.uid === this.hoverUid && this.outline?.parent === p.outlineParent) return;
    this.hoverUid = info.uid;
    this.clearOutline();
    let segs: number[] = [];
    if (p.id === 'earth' && this.geo) {
      const place = identify(this.geo, lat, lon);
      const g = (place.feature as Feature).geometry;
      if (g && g.type !== 'Point') segs = geometryToSegments(g);
    } else if (p.id !== 'sun') {
      const f = featureAt(p.id, lat, lon);
      if (f) {
        const pts: Position[] = [];
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          if (f.kind === 'cap') pts.push([-180 + (i / 64) * 360, f.lat > 0 ? 90 - f.r : -90 + f.r]);
          else pts.push([f.lon + (Math.cos(a) * (f.rx ?? f.r)) / Math.max(0.2, Math.cos((f.lat * Math.PI) / 180)), f.lat + Math.sin(a) * f.r]);
        }
        segs = geometryToSegments({ type: 'LineString', coordinates: pts });
      }
    }
    if (!segs.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    this.outlineMat.color.set(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffffff');
    const line = new THREE.LineSegments(geo, this.outlineMat);
    const halo = new THREE.LineSegments(geo, this.outlineHalo);
    halo.scale.setScalar(0.997);
    line.add(halo);
    line.renderOrder = 5;
    line.raycast = () => {};
    p.outlineParent.add(line);
    this.outline = line;
  }

  private setHover(p: Pickable | null, label = ''): void {
    if (this.hover !== p) {
      this.hover?.setHover(false);
      p?.setHover(true);
      this.hover = p;
    }
    setCursor(p ? 'target' : 'default', label);
  }

  /** Per-frame hover handling (raycast only when the pointer moved). */
  update(now: number): void {
    if (!this.enabled || !this.pointer.inside || !this.pointer.moved || this.down?.dragging) return;
    this.pointer.moved = false;
    const hit = this.cast(this.pointer.x, this.pointer.y);
    if (!hit) {
      this.setHover(null);
      if (!this.popup.current) {
        this.hoverUid = '';
        this.clearOutline();
      }
      return;
    }
    const lang = getLang();
    if (hit.special) {
      if (now - this.lastIdentify < 70) return;
      this.lastIdentify = now;
      const info = this.specialInfo(hit.special);
      this.setHover(null);
      setCursor('target', info.name[lang]);
      if (!this.popup.current) this.drawSpecialOutline(hit.special, info);
      return;
    }
    const p = hit.p!;
    if (!this.focus.has(p.id)) {
      this.setHover(p, `${BODY_BY_ID[p.id]?.name[lang] ?? p.id} →`);
      return;
    }
    if (now - this.lastIdentify < 70) {
      this.setHover(p, undefined);
      return;
    }
    this.lastIdentify = now;
    const { lat, lon } = p.toLatLon(hit.point);
    const info = this.identifyAt(p, lat, lon);
    this.setHover(p, info ? info.name[lang] : BODY_BY_ID[p.id]?.name[lang]);
    if (info && !this.popup.current) this.drawOutline(p, info, lat, lon);
  }

  /** Drop the press in progress (a second finger landed): no spin, no tap when it lifts. */
  cancelPress(): void {
    const d = this.down;
    this.down = null;
    document.documentElement.classList.remove('is-dragging');
    if (!d) return;
    if (d.dragging) d.target?.body?.release();
    if (this.canvas.hasPointerCapture(d.id)) this.canvas.releasePointerCapture(d.id);
  }

  /** Clear transient state when the chapter changes. */
  reset(): void {
    this.popup.hide();
    this.hoverUid = '';
    this.clearOutline();
  }
}
