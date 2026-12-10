import * as THREE from 'three';
import { gsap } from 'gsap';
import { BODY_BY_ID, type L10n, type Lang } from '../data/bodies';
import { getLang, onLangChange, t } from '../i18n';
import { reducedMotion } from './scroll';
import type { ColourEntry } from '../data/colours';

export interface InfoRow {
  label: L10n;
  value: L10n;
  /** makes the cell a button that opens more detail (`gas:<bodyId>`) */
  open?: string;
}

/** What the picker found — rendered by the tag (level 1) and the panel (level 2). */
export interface PickInfo {
  uid: string;
  bodyId: string;
  icon: IconName;
  kind: L10n;
  name: L10n;
  /** land / water / mountain summary */
  surface?: L10n;
  rows: InfoRow[];
  fact?: L10n;
  /** extra HTML block (composition layers etc.) — built per language */
  extra?: (lang: Lang) => string;
  /** the painted colour under the pointer and what it means */
  colour?: { hex: string; key: string; name: L10n; what: L10n };
  /** every colour of this world, for the colour-key legend */
  legend?: ColourEntry[];
  /** source line override (rings, belts, comet) */
  source?: L10n;
  /** ring zone to outline, in planet radii */
  ring?: { from: number; to: number };
}

export type IconName =
  | 'country'
  | 'ocean'
  | 'lake'
  | 'river'
  | 'mountain'
  | 'desert'
  | 'land'
  | 'crater'
  | 'volcano'
  | 'storm'
  | 'landing'
  | 'ice'
  | 'region'
  | 'planet'
  | 'ring'
  | 'rock'
  | 'comet'
  | 'colour';

const ICONS: Record<IconName, string> = {
  country: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  ocean: '<path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/>',
  lake: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  river: '<path d="M6 3c4 3-4 6 0 9s-4 6 0 9M14 3c4 3-4 6 0 9s-4 6 0 9"/>',
  mountain: '<path d="M2 20l7-12 4 6 3-4 6 10z"/><path d="M9 8l1.6 2.7"/>',
  desert: '<circle cx="17" cy="7" r="3"/><path d="M2 19c4-5 8-5 12 0M10 19c3-3 7-3 12 0"/>',
  land: '<path d="M3 17l5-6 4 3 4-6 5 9z"/>',
  crater: '<circle cx="12" cy="12" r="8"/><circle cx="10" cy="10" r="3"/>',
  volcano: '<path d="M3 21l6-10h6l6 10z"/><path d="M10 7l-1-3M14 7l1-3M12 6V2"/>',
  storm: '<path d="M20 12a8 8 0 1 1-8-8"/><path d="M16 12a4 4 0 1 1-4-4"/>',
  landing: '<path d="M6 21V3l12 5-12 5"/>',
  ice: '<path d="M12 2v20M3 7l18 10M21 7L3 17"/>',
  region: '<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  planet: '<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="3.5" transform="rotate(-20 12 12)"/>',
  ring: '<ellipse cx="12" cy="12" rx="10.5" ry="4"/><ellipse cx="12" cy="12" rx="6" ry="2"/>',
  rock: '<path d="M4 14l3-7 6-3 6 4 1 7-5 5-8-1z"/><path d="M9 11l2 2M14 9l1 3"/>',
  comet: '<circle cx="17" cy="7" r="3.2"/><path d="M14.5 9.5L3 21M13 7L5 15M17 10l-6 8"/>',
  colour: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
};

export const icon = (name: IconName) =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

interface Anchor {
  getWorld: () => THREE.Vector3;
  /** world centre of the body, to test whether the point faces the camera */
  center: () => THREE.Vector3;
  /** world radius of the body — the tag is kept outside its disc */
  radius?: number;
  /** a point in space (ring particle, asteroid, tail) — no far-side test */
  free?: boolean;
}

/** "Colour here" block + colour key of the whole world, the picked shade highlighted. */
function colourHtml(info: PickInfo, lang: Lang): string {
  const c = info.colour!;
  const th = lang === 'th';
  const b = info.bodyId;
  return `<div class="colour" style="--sw:${c.hex}">
    <p class="colour__title">${th ? 'สีตรงจุดที่คลิก' : 'Colour where you clicked'}</p>
    <div class="colour__here"><i class="swatch swatch--big"></i><div><b>${esc(c.name[lang])}</b><span>${esc(c.what[lang])}</span></div></div>
    <button type="button" class="btn btn--small colour__where" data-colour-key="${c.key}" data-body="${b}">${th ? 'สีนี้อยู่ตรงไหนอีกบ้าง? ›' : 'Where else is this colour? ›'}</button>
    ${info.legend?.length ? `<p class="colour__title">${th ? 'คีย์สีของดาวดวงนี้ (แตะเพื่อดูตำแหน่ง)' : 'Colour key — tap one to see where it is'}</p>
    <ul class="colour__key">${info.legend
      .map((e) => `<li class="${e.key === c.key ? 'is-on' : ''}"><button type="button" class="colour__btn" data-colour-key="${e.key}" data-body="${b}"><i class="swatch" style="--sw:${e.hex}"></i><span><b>${esc(e.name[lang])}</b>${esc(e.what[lang])}</span><em aria-hidden="true">›</em></button></li>`)
      .join('')}</ul>
    <p class="colour__note">${th ? 'สีในเว็บนี้ถูกวาดแบบการ์ตูนให้เห็นชัด แต่ละเฉดบอกชนิดของพื้นผิว/เมฆ/น้ำแข็ง ตามข้อมูลภารกิจของ NASA' : 'Colours here are stylised for clarity; each shade stands for a kind of ground, cloud or ice, based on NASA mission data.'}</p>` : ''}
  </div>`;
}

export class Popup {
  private tag = document.getElementById('tag') as HTMLDivElement;
  private leader = document.getElementById('leader') as unknown as SVGSVGElement;
  private line: SVGLineElement;
  private dot: SVGCircleElement;
  private panel = document.getElementById('panel') as HTMLElement;
  private panelBody: HTMLElement;
  private info: PickInfo | null = null;
  private anchor: Anchor | null = null;
  private lastFocus: HTMLElement | null = null;
  private onCloseCb: (() => void) | null = null;
  private v = new THREE.Vector3();
  panelOpen = false;

  constructor() {
    this.line = this.leader.querySelector('line')!;
    this.dot = this.leader.querySelector('circle')!;
    this.panelBody = this.panel.querySelector('.panel__body') as HTMLElement;
    this.tag.addEventListener('click', () => this.info && this.openPanel());
    this.tag.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && this.info) {
        e.preventDefault();
        this.openPanel();
      }
    });
    this.panel.querySelector('.panel__close')!.addEventListener('click', () => this.closePanel());
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.panelOpen) this.closePanel();
      else if (this.info) this.hide();
    });
    // swipe down to close
    const grip = this.panel.querySelector('.panel__grip') as HTMLElement;
    let y0 = 0;
    let dragging = false;
    const down = (e: PointerEvent) => {
      dragging = true;
      y0 = e.clientY;
      grip.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dy = Math.max(0, e.clientY - y0);
      this.panel.style.transform = `translateY(${dy}px)`;
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      const dy = e.clientY - y0;
      this.panel.style.transform = '';
      if (dy > 70) this.closePanel();
    };
    grip.addEventListener('pointerdown', down);
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
    onLangChange(() => {
      if (this.info) this.renderTag();
      if (this.panelOpen && this.info) this.renderPanel(this.info);
    });
  }

  get current(): PickInfo | null {
    return this.info;
  }

  /** Level 1: floating label anchored to a 3-D point. */
  show(info: PickInfo, anchor: Anchor | null): void {
    this.info = info;
    this.anchor = anchor;
    this.renderTag();
    this.tag.hidden = false;
    this.leader.style.display = anchor ? '' : 'none';
    if (!reducedMotion) gsap.fromTo(this.tag, { scale: 0.6, rotate: -6, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' });
  }

  hide(): void {
    this.info = null;
    this.anchor = null;
    this.tag.hidden = true;
    this.leader.style.display = 'none';
    if (this.panelOpen) this.closePanel();
  }

  private renderTag(): void {
    const info = this.info!;
    const lang = getLang();
    const other: Lang = lang === 'en' ? 'th' : 'en';
    this.tag.setAttribute('aria-label', `${info.name[lang]} — ${t('popup.more')}`);
    this.tag.innerHTML = `<span class="tag__kind">${icon(info.icon)}<span>${esc(info.kind[lang])}</span></span>
      <span class="tag__name">${info.colour ? `<i class="swatch" style="--sw:${info.colour.hex}"></i>` : ''}${esc(info.name[lang])}</span>
      <span class="tag__alt" lang="${other}">${esc(info.name[other])}</span>
      ${info.surface ? `<span class="tag__surface">${esc(info.surface[lang])}</span>` : ''}
      <span class="tag__hint">${esc(t('popup.more'))} ›</span>`;
  }

  /** Level 2: the info panel. */
  openPanel(info: PickInfo | null = this.info, onClose?: () => void): void {
    if (!info) return;
    if (info !== this.info) {
      this.info = info;
      if (!this.anchor) this.tag.hidden = true;
    }
    this.onCloseCb = onClose ?? null;
    this.lastFocus = document.activeElement as HTMLElement;
    this.renderPanel(info);
    this.panel.hidden = false;
    this.panelOpen = true;
    document.documentElement.classList.add('panel-open');
    if (!reducedMotion) {
      gsap.fromTo(this.panel, this.hiddenPose(), { xPercent: 0, yPercent: 0, duration: 0.55, ease: 'power3.out' });
      // glitch slices as the page lands
      this.panel.classList.remove('is-glitch');
      void this.panel.offsetWidth;
      this.panel.classList.add('is-glitch');
    }
    this.panel.scrollTop = 0;
    (this.panel.querySelector('.panel__close') as HTMLElement).focus({ preventScroll: true });
  }

  closePanel(): void {
    if (!this.panelOpen) return;
    this.panelOpen = false;
    document.documentElement.classList.remove('panel-open');
    const done = () => {
      this.panel.hidden = true;
      gsap.set(this.panel, { xPercent: 0, yPercent: 0 });
    };
    if (reducedMotion) done();
    else gsap.to(this.panel, { ...this.hiddenPose(), duration: 0.35, ease: 'power2.in', onComplete: done });
    this.onCloseCb?.();
    this.onCloseCb = null;
    this.lastFocus?.focus?.({ preventScroll: true });
  }

  /** Desktop: drawer slides in from the right. Phones: sheet from the bottom. */
  private hiddenPose(): gsap.TweenVars {
    return window.innerWidth > 760 ? { xPercent: 115, yPercent: 0 } : { xPercent: 0, yPercent: 105 };
  }

  /** called after every drawer render (main resets per-drawer state) */
  onRender: () => void = () => {};

  private renderPanel(info: PickInfo): void {
    this.onRender();
    const lang = getLang();
    const other: Lang = lang === 'en' ? 'th' : 'en';
    this.panel.setAttribute('aria-label', info.name[lang]);
    this.panelBody.innerHTML = `
      <p class="panel__kind">${icon(info.icon)}<span>${esc(info.kind[lang])}</span>${info.surface ? `<span class="panel__surface">${esc(info.surface[lang])}</span>` : ''}</p>
      <span class="dim-tag" aria-hidden="true"><b>DIM-${esc(info.bodyId.slice(0, 3).toUpperCase())}</b><span>${esc(t('card.dim'))}</span><i></i></span>
      <h3 class="panel__title" id="panel-title"><span class="ttl">${esc(info.name[lang])}</span></h3>
      <p class="panel__alt" lang="${other}">${esc(info.name[other])}</p>
      ${info.rows.length ? `<dl class="panel__rows">${info.rows
        .map((r) =>
          r.open
            ? `<div class="is-btn"><dt>${esc(r.label[lang])}</dt><dd><button type="button" data-open="${r.open}">${esc(r.value[lang])}<span class="row-more">${esc(t('popup.tapGas'))} ›</span></button></dd></div>`
            : `<div><dt>${esc(r.label[lang])}</dt><dd>${esc(r.value[lang])}</dd></div>`,
        )
        .join('')}</dl>` : ''}
      ${info.colour ? colourHtml(info, lang) : ''}
      ${info.fact ? `<p class="panel__fact"><span class="panel__fact-k">${esc(t('popup.fact'))}</span>${esc(info.fact[lang])}</p>` : ''}
      ${info.extra ? info.extra(lang) : ''}
      ${info.uid.startsWith('body:') ? '' : `<button type="button" class="btn btn--small panel__whole" data-info="${info.bodyId}">${esc(t('popup.wholeBody'))}</button>`}
      <p class="card__src">${info.source ? esc(info.source[lang]) : esc(t(info.uid.startsWith('earth:') ? 'src.earth' : info.uid.startsWith('body:') ? 'src.label' : 'src.features'))}${
        info.uid.startsWith('body:') ? ` <a href="${BODY_BY_ID[info.bodyId]?.source ?? 'https://science.nasa.gov/'}" target="_blank" rel="noopener">NASA Planetary Fact Sheet</a> · <a href="https://science.nasa.gov/solar-system/" target="_blank" rel="noopener">NASA Science</a>` : ''
      }</p>`;
  }

  /** Per frame: keep the label glued to its 3-D point; hide it on the far side. */
  update(camera: THREE.Camera): void {
    if (!this.info || !this.anchor || this.tag.hidden) return;
    const w = this.anchor.getWorld();
    const c = this.anchor.center();
    const normal = this.v.copy(w).sub(c).normalize();
    const toCam = w.clone().sub(camera.position).negate().normalize();
    const facing = this.anchor.free || normal.dot(toCam) > 0.06;
    const p = w.clone().project(camera);
    const x = (p.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-p.y * 0.5 + 0.5) * window.innerHeight;
    const onScreen = p.z < 1 && x > -40 && x < window.innerWidth + 40 && y > -40 && y < window.innerHeight + 40;
    const vis = facing && onScreen;
    this.tag.classList.toggle('is-away', !vis);
    this.leader.style.opacity = vis ? '1' : '0';
    // keep the label OFF the planet: push it out along the centre→point direction
    const W = window.innerWidth, H = window.innerHeight;
    const cp = c.clone().project(camera);
    const cx = (cp.x * 0.5 + 0.5) * W, cy = (-cp.y * 0.5 + 0.5) * H;
    let R = 0;
    if (this.anchor.radius) {
      const up = this.v.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(this.anchor.radius).add(c).project(camera);
      R = Math.hypot((up.x * 0.5 + 0.5) * W - cx, (-up.y * 0.5 + 0.5) * H - cy);
    }
    let dx = x - cx, dy = y - cy;
    const len = Math.hypot(dx, dy);
    if (len < 1) {
      dx = 1;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }
    const gap = 26;
    const ax = cx + dx * (Math.max(R, len) + gap), ay = cy + dy * (Math.max(R, len) + gap);
    const tw = this.tag.offsetWidth, th = this.tag.offsetHeight;
    let tx: number, ty: number;
    if (Math.abs(dy) > 0.8) {
      tx = ax - tw / 2;
      ty = dy > 0 ? ay : ay - th;
    } else {
      tx = dx >= 0 ? ax : ax - tw;
      ty = ay - th / 2;
    }
    const railW = W > 760 ? 80 : 0;
    tx = Math.min(Math.max(8, tx), W - tw - 8 - railW);
    ty = Math.min(Math.max(64, ty), H - th - (W > 760 ? 12 : 80));
    this.tag.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    const lx = Math.min(Math.max(x, tx), tx + tw);
    const ly = Math.min(Math.max(y, ty), ty + th);
    this.line.setAttribute('x1', String(x));
    this.line.setAttribute('y1', String(y));
    this.line.setAttribute('x2', String(lx));
    this.line.setAttribute('y2', String(ly));
    this.dot.setAttribute('cx', String(x));
    this.dot.setAttribute('cy', String(y));
  }
}
