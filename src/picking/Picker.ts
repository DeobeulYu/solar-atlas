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
  private down: { x: number; y: number; lx: number; ly: number; target: Pickable | null; dragging: boolean; id: number } | null = null;
  private geo: EarthGeo | null = null;
  private lastIdentify = 0;
  private hoverUid = '';
  private outline: THREE.LineSegments | null = null;
  private outlineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: true });
  private outlineHalo = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6, depthTest: true });
  enabled = true;
  onNavigate: (chapter: string) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private camera: THREE.PerspectiveCamera, sys: SolarSystem, private popup: Popup) {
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
    this.down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, target: hit?.p ?? null, dragging: false, id: e.pointerId };
  };

  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    document.documentElement.classList.remove('is-dragging');
    if (!d || !this.enabled) return;
    if (d.dragging) {
      d.target?.body?.release();
      if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
      return;
    }
    const hit = this.cast(e.clientX, e.clientY);
    if (!hit) {
      if (!this.popup.panelOpen) this.popup.hide();
      return;
    }
    this.tap(hit.p, hit.point, e.clientX, e.clientY);
  };

  private cast(x: number, y: number): { p: Pickable; point: THREE.Vector3 } | null {
    this.ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const hits = this.ray.intersectObjects(
      this.pickables.map((p) => p.surface),
      false,
    );
    for (const h of hits) {
      const p = this.byMesh.get(h.object);
      if (p && h.object.visible) return { p, point: h.point };
    }
    return null;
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
    return featureInfo(p.id, lat, lon);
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
    const p = hit.p;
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

  /** Clear transient state when the chapter changes. */
  reset(): void {
    this.popup.hide();
    this.hoverUid = '';
    this.clearOutline();
  }
}
