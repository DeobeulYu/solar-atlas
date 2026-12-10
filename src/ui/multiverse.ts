import { gsap } from 'gsap';
import { getLang, onLangChange, t } from '../i18n';
import { reducedMotion } from './scroll';

const KEY = 'solar-atlas.style';
type StyleListener = (v: number) => void;
export type Mode = 'comic' | 'punk' | 'real';
/** order the header button cycles through */
const MODES: Mode[] = ['comic', 'punk', 'real'];
type SfxKind = 'handover' | 'tap' | 'big-in' | 'big-out' | 'warp' | 'punk';

/**
 * Multiverse style state + glitch bursts.
 *  style: 1 = comic/painterly multiverse (default), 0 = realistic render.
 *  punk: 0..1 — the third universe, a cut-and-paste punk zine collage (on top of style 1).
 *  glitch: short bursts on chapter hand-overs (≈0.8 / 450ms) and taps (≈0.4 / 250ms).
 */
class Multiverse {
  style = 1;
  punk = 0;
  mode: Mode = 'comic';
  glitch = 0;
  /** stepped clock for jitter (changes ~12×/s, like animating on twos) */
  step = 0;
  private styleListeners = new Set<StyleListener>();
  private proxy = { g: 0 };
  private sfxHost: HTMLElement | null = null;

  constructor() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'real') this.style = 0;
      if (saved === 'punk') this.punk = 1;
      this.mode = saved === 'real' ? 'real' : saved === 'punk' ? 'punk' : 'comic';
    } catch {
      /* storage unavailable */
    }
  }

  get on(): boolean {
    return this.style > 0.5;
  }

  onStyle(fn: StyleListener): void {
    this.styleListeners.add(fn);
    fn(this.style);
  }

  private emit(): void {
    this.styleListeners.forEach((fn) => fn(this.style));
  }

  get next(): Mode {
    return MODES[(MODES.indexOf(this.mode) + 1) % MODES.length];
  }

  /** Root classes: .realistic / .punk */
  syncClasses(): void {
    const root = document.documentElement;
    root.classList.toggle('realistic', this.mode === 'real');
    root.classList.toggle('punk', this.mode === 'punk');
  }

  setMode(mode: Mode, animate = true): void {
    this.mode = mode;
    try {
      localStorage.setItem(KEY, mode === 'comic' ? 'multi' : mode);
    } catch {
      /* ignore */
    }
    const style = mode === 'real' ? 0 : 1;
    const punk = mode === 'punk' ? 1 : 0;
    if (!animate || reducedMotion) {
      this.syncClasses();
      this.style = style;
      this.punk = punk;
      this.emit();
      return;
    }
    // dramatic glitch in/out, the look snaps mid-burst
    this.burst(1, 0.75, mode === 'real' ? 'big-out' : mode === 'punk' ? 'punk' : 'big-in');
    window.setTimeout(() => this.syncClasses(), 160);
    gsap.to(this, {
      style,
      punk,
      duration: 0.5,
      delay: 0.12,
      ease: 'steps(4)',
      onUpdate: () => this.emit(),
    });
  }

  setStyle(on: boolean, animate = true): void {
    this.setMode(on ? 'comic' : 'real', animate);
  }

  /** Fire a glitch burst. */
  burst(peak: number, seconds: number, sfx: SfxKind | null = null, at?: { x: number; y: number }): void {
    if (reducedMotion) return;
    gsap.killTweensOf(this.proxy);
    this.proxy.g = Math.max(this.proxy.g, 0);
    gsap
      .timeline({ onUpdate: () => (this.glitch = this.proxy.g) })
      .to(this.proxy, { g: peak, duration: seconds * 0.22, ease: 'steps(3)' })
      .to(this.proxy, { g: 0, duration: seconds * 0.78, ease: 'power2.in' });
    if (sfx) this.sfx(sfx, at);
  }

  /** sound hooks (the music engine plays a riser / blip) */
  readonly onSfx: ((kind: SfxKind) => void)[] = [];

  private sfx(kind: SfxKind, at?: { x: number; y: number }): void {
    this.onSfx.forEach((f) => f(kind));
    if (!this.sfxHost) this.sfxHost = document.getElementById('sfx');
    if (!this.sfxHost) return;
    const words: Record<string, string[]> = {
      handover: ['sfx.whoosh', 'sfx.zoom', 'sfx.fwoom'],
      tap: ['sfx.pop', 'sfx.tap'],
      'big-in': ['sfx.multiverse'],
      'big-out': ['sfx.real'],
      warp: ['sfx.warp'],
      punk: ['sfx.punk'],
    };
    const list = words[kind];
    const word = t(list[Math.floor(Math.random() * list.length)]);
    const el = document.createElement('div');
    el.className = `sfx sfx--${kind}`;
    el.setAttribute('aria-hidden', 'true');
    el.lang = getLang();
    el.innerHTML = `<span>${word}</span>`;
    const x = at?.x ?? window.innerWidth * (kind === 'warp' ? 0.5 : 0.25 + Math.random() * 0.5);
    const y = at?.y ?? window.innerHeight * (kind === 'warp' ? 0.45 : 0.25 + Math.random() * 0.35);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--rot', `${(Math.random() - 0.5) * 24}deg`);
    this.sfxHost.appendChild(el);
    gsap.fromTo(
      el,
      { scale: 0.2, opacity: 1 },
      {
        scale: kind === 'tap' ? 1 : kind === 'warp' ? 1.6 : 1.15,
        duration: 0.22,
        ease: 'back.out(3)',
        onComplete: () => {
          gsap.to(el, { opacity: 0, scale: 1.35, duration: 0.35, delay: kind === 'tap' ? 0.15 : 0.3, onComplete: () => el.remove() });
        },
      },
    );
  }

  /** Called every frame. Advances the stepped clock (12 fps). */
  tick(elapsed: number): void {
    this.step = Math.floor(elapsed * 12);
  }
}

export const multiverse = new Multiverse();

/** Header toggle button. */
export function initMultiverseToggle(): void {
  const btn = document.getElementById('mv-toggle') as HTMLButtonElement | null;
  if (!btn) return;
  const label: Record<Mode, string> = { comic: 'mv.on', punk: 'mv.punk', real: 'mv.off' };
  const to: Record<Mode, string> = { comic: 'mv.toMulti', punk: 'mv.toPunk', real: 'mv.toReal' };
  const sync = () => {
    btn.setAttribute('aria-pressed', String(multiverse.mode !== 'real'));
    btn.dataset.mode = multiverse.mode;
    btn.querySelector('.mv__label')!.textContent = t(label[multiverse.mode]);
    btn.title = t(to[multiverse.next]);
    btn.setAttribute('aria-label', `${t('mv.style')}: ${t(label[multiverse.mode])}. ${t(to[multiverse.next])}`);
  };
  btn.addEventListener('click', () => {
    multiverse.setMode(multiverse.next);
    sync();
  });
  onLangChange(sync);
  multiverse.syncClasses();
  sync();
}
