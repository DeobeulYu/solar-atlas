import * as THREE from 'three';
import { BODY_BY_ID } from '../data/bodies';
import { getLang, onLangChange } from '../i18n';
import type { SolarSystem } from '../scene/SolarSystem';
import type { CameraRig } from '../scene/CameraRig';

interface Marker {
  id: string;
  el: HTMLButtonElement;
  pos: () => THREE.Vector3;
  /** chapters in which this marker is shown (with its weight) */
  show: string[];
  action: 'go' | 'info';
  radius: number;
  /** planet this moon circles — the chip hides while it would sit on that planet */
  parent?: { pos: () => THREE.Vector3; radius: number };
}

const OVERVIEW = ['sun', 'mercury', 'venus', 'earth', 'mars', 'ceres', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'eris', 'halley'];
const LOCAL: Record<string, string[]> = {
  earth: ['moon'],
  moon: ['earth'],
  mars: ['phobos', 'deimos'],
  jupiter: ['io', 'europa', 'ganymede', 'callisto'],
  saturn: ['titan', 'enceladus'],
  uranus: ['miranda', 'titania'],
  neptune: ['triton'],
  kuiper: ['pluto', 'charon', 'haumea', 'makemake', 'eris'],
  belt: ['ceres'],
};

/**
 * HTML labels pinned to 3-D bodies: on the orbit overview every planet gets a "visit" chip;
 * in a planet's chapter its moons get chips that open their info card.
 */
export class Markers {
  private host = document.getElementById('markers')!;
  private list: Marker[] = [];
  private v = new THREE.Vector3();

  constructor(
    sys: SolarSystem,
    private rig: CameraRig,
    onGo: (bodyId: string) => void,
    onInfo: (bodyId: string) => void,
  ) {
    const add = (id: string, show: string[], action: 'go' | 'info') => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `marker marker--${action}`;
      el.style.setProperty('--c', BODY_BY_ID[id]?.accent ?? '#fff');
      el.dataset.body = id;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        (action === 'go' ? onGo : onInfo)(id);
      });
      this.host.appendChild(el);
      const b = id === 'sun' ? null : id === 'halley' ? sys.comet.nucleus : sys.byId.get(id)!;
      const pos = b ? () => b.root.position : () => sys.sun.group.position;
      const pb = b?.cfg.parent ? sys.byId.get(b.cfg.parent) : undefined;
      const parent = pb ? { pos: () => pb.root.position, radius: pb.radius } : undefined;
      this.list.push({ id, el, pos, show, action, radius: b ? b.radius : sys.sun.radius, parent });
    };
    OVERVIEW.forEach((id) => add(id, ['overview'], 'go'));
    for (const [chapter, ids] of Object.entries(LOCAL)) ids.forEach((id) => add(id, [chapter], 'info'));
    this.label();
    onLangChange(() => this.label());
  }

  private label(): void {
    const lang = getLang();
    for (const m of this.list) {
      const name = BODY_BY_ID[m.id]?.name[lang] ?? m.id;
      m.el.innerHTML = `<i aria-hidden="true"></i><span>${name}</span>`;
      m.el.setAttribute('aria-label', m.action === 'go' ? `${name} — ${lang === 'th' ? 'ไปเยี่ยมชม' : 'visit'}` : `${name} — ${lang === 'th' ? 'ข้อมูล' : 'info'}`);
    }
  }

  update(camera: THREE.PerspectiveCamera, hidden: boolean): void {
    const W = window.innerWidth, H = window.innerHeight;
    for (const m of this.list) {
      let w = 0;
      for (const c of m.show) w = Math.max(w, this.rig.weight(c));
      if (hidden) w = 0;
      if (w < 0.05) {
        if (!m.el.hidden) m.el.hidden = true;
        continue;
      }
      const p = this.v.copy(m.pos()).project(camera);
      if (p.z > 1 || p.x < -1.1 || p.x > 1.1 || p.y < -1.1 || p.y > 1.1) {
        m.el.hidden = true;
        continue;
      }
      // keep chips off tiny overlapping moons: offset by the body's on-screen radius
      const dist = camera.position.distanceTo(m.pos());
      const rPx = (m.radius / (dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * (H / 2);
      const sx = (p.x * 0.5 + 0.5) * W, sy = (-p.y * 0.5 + 0.5) * H - Math.max(6, rPx) - 4;
      if (m.parent) {
        // never let a moon's chip cover its planet
        const c = this.v.copy(m.parent.pos()).project(camera);
        const cx = (c.x * 0.5 + 0.5) * W, cy = (-c.y * 0.5 + 0.5) * H;
        const pd = camera.position.distanceTo(m.parent.pos());
        const pr = (m.parent.radius / (pd * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * (H / 2);
        if (Math.hypot(sx - cx, sy - cy) < pr + 30) {
          m.el.hidden = true;
          continue;
        }
      }
      m.el.hidden = false;
      m.el.style.opacity = String(Math.min(1, (w - 0.05) * 2));
      // position lives in `translate` (not `transform`): the hover `scale` is applied after
      // `translate` but before `transform`, so scaling would multiply a transform-based position
      // and fling the chip ~170 px off the pointer, which un-hovers it — an endless flicker
      m.el.style.translate = `calc(${sx.toFixed(1)}px - 50%) calc(${sy.toFixed(1)}px - 100%)`;
    }
  }
}
