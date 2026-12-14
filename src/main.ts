import '@fontsource/anton/400.css';
import '@fontsource/bangers/400.css';
import '@fontsource/chakra-petch/400.css';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/chakra-petch/700-italic.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/700.css';
import './styles.css';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { applyI18n, getLang } from './i18n';
import { CHAPTERS } from './data/bodies';
import { buildChapters, CHAPTER_BODY } from './ui/chapters';
import { initSideNav } from './ui/sideNav';
import { initLangToggles } from './ui/langToggle';
import { getLenis, initScroll, jumpToId, reducedMotion, setNavigator } from './ui/scroll';
import { hasWebGL, renderFallback } from './ui/fallback';
import { onAccent, setAccent } from './ui/accent';
import { initMultiverseToggle, multiverse } from './ui/multiverse';
import { initCursor } from './ui/cursor';
import { initMusicToggle, music } from './ui/music';
import { initGlitchText } from './ui/glitchText';
import { initRansom } from './ui/ransom';
import { CollageTexture } from './scene/punkCollage';
import { FRAME, inksFor, tearTexture } from './scene/punkFrames';
import { PunkOrbits } from './scene/punkOrbits';
import { closeModal, openModal } from './ui/modal';
import { renderColourPreview } from './ui/colourPreview';
import { gasHtml } from './ui/gasPanel';
import { initQuiz } from './ui/quiz';
import { Popup } from './ui/Popup';
import { Markers } from './ui/markers';
import { initExplore } from './ui/explore';
import { buildSizes } from './ui/sizes';
import { Stage } from './scene/Stage';
import { Starfield } from './scene/Starfield';
import { SolarSystem } from './scene/SolarSystem';
import { CameraRig } from './scene/CameraRig';
import { BODY_CHAPTER, Picker } from './picking/Picker';
import { bodyInfo } from './picking/info';
import type { Body } from './bodies/Body';

document.documentElement.classList.toggle('reduced-motion', reducedMotion);

const main = document.getElementById('content')!;
buildChapters(main);
const sizesHost = document.querySelector<HTMLElement>('.sizes-host');
if (sizesHost) buildSizes(sizesHost);
setAccent('#FFB347');
initScroll();
const nav = initSideNav();
initLangToggles();
initMultiverseToggle();
initCursor();
initMusicToggle();
initGlitchText();
initQuiz();
multiverse.onSfx.push((k) => (k === 'warp' ? music.riser() : k === 'tap' ? music.blip() : undefined));
applyI18n(); // after every data-i18n node exists (chapters + nav)
initRansom(); // after the titles have their text

// ---------- 3D ----------
const canvas = document.getElementById('stage') as HTMLCanvasElement;
if (!hasWebGL()) {
  document.documentElement.classList.add('no-webgl');
  canvas.remove();
  renderFallback(document.getElementById('fallback')!);
} else {
  start3d();
}

function start3d(): void {
  const stage = new Stage(canvas);
  const mobile = window.innerWidth < 900;
  const stars = new Starfield(stage.pixelRatio, stage.qualityLevel, reducedMotion);
  stage.scene.add(stars.group);
  const sys = new SolarSystem(stage.pixelRatio, stage.qualityLevel, reducedMotion);
  stage.scene.add(sys.group);
  const rig = new CameraRig(stage, sys, reducedMotion);
  const popup = new Popup();
  const picker = new Picker(canvas, stage.camera, sys, popup);
  const allBodies: Body[] = [...sys.bodies, sys.comet.nucleus];
  const bodyById = (id: string) => (id === 'halley' ? sys.comet.nucleus : sys.byId.get(id));

  // ----- style: comic multiverse ⇄ realistic -----
  multiverse.onStyle((v) => {
    allBodies.forEach((b) => b.setToon(v));
    stars.setStyle(v);
    stage.comic.u('uStyle').value = v;
    stage.comic.u('uPunk').value = multiverse.punk;
  });
  onAccent((hex) => (stage.comic.u('uAccent').value as THREE.Color).set(hex));
  (stage.comic.u('uAccent').value as THREE.Color).set('#FFB347');

  // ----- lazy painted textures: the current chapter first, then outward -----
  const texWidth = (id: string) => {
    if (id === 'earth') return mobile ? 2048 : 4096;
    const b = bodyById(id)!;
    if (b.cfg.parent || b.radius < 0.3) return 512;
    return mobile ? 1024 : 2048;
  };
  const order = CHAPTERS.map((c) => CHAPTER_BODY[c.id]).filter((x): x is string => !!x && x !== 'sun');
  const queue = [...new Set([...order, ...allBodies.map((b) => b.id)])];
  let loading = false;
  const pump = (prefer?: string) => {
    if (prefer) {
      const related = allBodies.filter((b) => BODY_CHAPTER[b.id] === prefer).map((b) => b.id);
      for (const id of related.reverse()) {
        const i = queue.indexOf(id);
        if (i > 0) queue.unshift(...queue.splice(i, 1));
      }
    }
    if (loading || !queue.length) return;
    loading = true;
    const id = queue.shift()!;
    bodyById(id)!
      .load(texWidth(id))
      .catch((e) => console.warn('texture', id, e))
      .finally(() => {
        loading = false;
        pump();
      });
  };

  // ----- chapter hand-over: glitch burst + accent + popup reset -----
  let active = CHAPTERS[0].id;
  const onChapter = (id: string) => {
    if (id === active) return;
    active = id;
    nav.setActive(id);
    picker.reset();
    for (const b of allBodies) if (b.cutOpen > 0) b.setCutaway(false, stage.camera);
    picker.setFocus(allBodies.filter((b) => BODY_CHAPTER[b.id] === id).map((b) => b.id).concat(id === 'sun' ? ['sun'] : []));
    pump(id);
  };
  picker.setFocus([]); // orbit map: tapping any body flies there
  rig.onHandover = (_from, to) => {
    const id = CHAPTERS[to]?.id;
    if (!id) return;
    if (performance.now() > 1500) multiverse.burst(0.8, 0.45, 'handover');
    onChapter(id);
  };

  // ----- warp: tap a planet (orbit map, chips, nav rail) → appear at that planet at once,
  // never flying through the chapters in between -----
  const warpEl = document.getElementById('warp')!;
  let warping = false;
  const warpTo = (id: string) => {
    const i = rig.indexOf(id);
    if (i < 0 || warping) return;
    if (rig.exploring) setExplore(false);
    gsap.killTweensOf(rig.offset);
    rig.offset.set(0, 0, 0);
    popup.hide();
    if (reducedMotion) {
      jumpToId(id);
      rig.jumpTo(i);
      return;
    }
    warping = true;
    warpEl.style.setProperty('--c', CHAPTERS[i].accent);
    warpEl.classList.remove('is-on');
    void warpEl.offsetWidth; // restart the CSS animation
    warpEl.classList.add('is-on');
    multiverse.burst(1, 0.95, 'warp');
    gsap.killTweensOf(rig, 'zoom');
    gsap
      .timeline({ onComplete: () => (warping = false) })
      .to(rig, { zoom: 0.4, duration: 0.3, ease: 'power3.in' }) // rush into the current view…
      .add(() => {
        jumpToId(id); // …cut…
        rig.jumpTo(i);
        rig.zoom = 2.8;
        pump(id);
      })
      .to(rig, { zoom: 1, duration: 1.1, ease: 'expo.out' }); // …and drop in on the new world
  };
  setNavigator(warpTo);
  picker.onNavigate = warpTo;

  // ----- buttons in the captions -----
  const setExplore = initExplore(rig, stage.camera, (x, y) => picker.probe(x, y), (pan) => (picker.onPan = pan), (on) => {
    if (!on) {
      flyTween?.kill();
      flyTween = null;
      for (const b of allBodies) if (b.cutOpen > 0 && !popup.panelOpen) b.setCutaway(false, stage.camera);
    }
    picker.enabled = true;
    if (on) multiverse.burst(0.5, 0.35, null);
  }, () => picker.cancelPress());
  document.addEventListener('click', (e) => {
    const info = (e.target as HTMLElement).closest<HTMLElement>('[data-info]');
    if (!info) return;
    const id = info.dataset.info!;
    multiverse.burst(0.4, 0.3, 'tap', { x: e.clientX, y: e.clientY });
    bodyById(id)?.bounce();
    popup.openPanel(bodyInfo(id));
  });
  main.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    const inside = el.closest<HTMLElement>('[data-inside]');
    if (inside) {
      const id = inside.dataset.inside!;
      const b = bodyById(id);
      multiverse.burst(0.55, 0.35, 'tap', { x: e.clientX, y: e.clientY });
      b?.setCutaway(true, stage.camera);
      popup.openPanel(bodyInfo(id), () => b?.setCutaway(false, stage.camera));
      return;
    }
    const ex = el.closest<HTMLElement>('[data-explore]');
    if (ex) {
      if (rig.activeId !== ex.dataset.explore) {
        jumpToId(ex.dataset.explore!);
        rig.jumpTo(rig.indexOf(ex.dataset.explore!));
      }
      setExplore(true);
    }
  });
  // ----- fly up close to any world (moons too) and optionally open it up -----
  let flyTween: gsap.core.Tween | null = null;
  const flyTo = (id: string, inside: boolean) => {
    const b = bodyById(id);
    if (!b) return;
    const chapter = BODY_CHAPTER[id];
    if (chapter && rig.activeId !== chapter) {
      jumpToId(chapter);
      rig.jumpTo(rig.indexOf(chapter));
    }
    setExplore(true);
    rig.setFollow(null);
    flyTween?.kill();
    multiverse.burst(0.6, 0.4, 'warp');
    requestAnimationFrame(() => {
      const cam = stage.camera;
      const start = rig.offset.clone();
      const z0 = rig.zoom;
      const T = rig.lookAt.clone().add(rig.offset);
      const D = cam.position.distanceTo(T) / Math.max(0.01, rig.zoom);
      const z1 = Math.min(1, Math.max(0.01, (b.radius * (inside ? 4.6 : 4.2)) / D));
      const proxy = { t: 0 };
      flyTween = gsap.to(proxy, {
        t: 1,
        duration: reducedMotion ? 0.01 : 1.5,
        ease: 'power3.inOut',
        onUpdate: () => {
          rig.offset.copy(start).lerp(b.root.position.clone().sub(rig.lookAt), proxy.t);
          rig.zoom = z0 + (z1 - z0) * proxy.t;
        },
        onComplete: () => {
          flyTween = null;
          rig.setFollow({ position: b.root.position, radius: b.radius });
          if (inside) b.setCutaway(true, cam);
        },
      });
    });
  };

  // ----- the drawer's own buttons: fly / inside / layers / colour key / gases -----
  let lockedLayer = -1;
  const markLayer = (i: number) => {
    document.querySelectorAll('#panel [data-layer]').forEach((n) => n.classList.toggle('is-on', Number((n as HTMLElement).dataset.layer) === i));
  };
  const panelEl = document.getElementById('panel')!;
  panelEl.addEventListener('pointerover', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-layer]');
    const b = popup.current ? bodyById(popup.current.bodyId) : null;
    b?.highlightLayer(li ? Number(li.dataset.layer) : lockedLayer);
  });
  const panelAct = (e: Event) => {
    const el = e.target as HTMLElement;
    const fly = el.closest<HTMLElement>('[data-fly]');
    if (fly) {
      flyTo(fly.dataset.fly!, false);
      return;
    }
    const ins = el.closest<HTMLElement>('[data-inside]');
    if (ins) {
      const id = ins.dataset.inside!;
      flyTo(id, true);
      const b = bodyById(id);
      popup.openPanel(bodyInfo(id), () => b?.setCutaway(false, stage.camera));
      return;
    }
    const layer = el.closest<HTMLElement>('[data-layer]');
    if (layer && popup.current) {
      const i = Number(layer.dataset.layer);
      lockedLayer = lockedLayer === i ? -1 : i;
      markLayer(lockedLayer);
      const b = bodyById(popup.current.bodyId);
      if (b && b.cutOpen < 0.5 && lockedLayer >= 0) b.setCutaway(true, stage.camera);
      b?.highlightLayer(lockedLayer);
      return;
    }
    const ck = el.closest<HTMLElement>('[data-colour-key]');
    if (ck) {
      const id = ck.dataset.body!;
      const cv = bodyById(id)?.paintCanvas();
      if (!cv) return;
      const host = openModal('', 'colour');
      const spot = renderColourPreview(host, id, ck.dataset.colourKey!, cv, getLang());
      const show = host.querySelector<HTMLElement>('[data-show-colour]');
      show?.focus({ preventScroll: true });
      show?.addEventListener('click', () => {
        closeModal();
        popup.closePanel();
        if (spot) picker.pin(id, spot.lat, spot.lon);
      });
      return;
    }
    const open = el.closest<HTMLElement>('[data-open]');
    if (open?.dataset.open?.startsWith('gas:')) openModal(gasHtml(open.dataset.open.slice(4), getLang()), 'gas');
  };
  panelEl.addEventListener('click', panelAct);
  panelEl.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).matches('[data-layer]')) {
      e.preventDefault();
      panelAct(e);
    }
  });
  popup.onRender = () => {
    lockedLayer = -1;
  };

  // ----- planet chips on the orbit map / moon chips in planet chapters -----
  const markers = new Markers(
    sys,
    rig,
    (id) => warpTo(BODY_CHAPTER[id] ?? 'overview'),
    (id) => {
      popup.openPanel(bodyInfo(id));
      bodyById(id)?.bounce();
    },
  );

  // ----- star parallax -----
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => stars.setProgress(self.progress) });

  stage.onQualityChange(() => {
    stars.setPixelRatio(stage.pixelRatio);
    allBodies.forEach((b) => b.setPixelRatio(stage.pixelRatio));
    sys.comet.setPixelRatio(stage.pixelRatio);
  });

  // ----- cards & badges are fixed overlays, faded by the camera rig -----
  const chapterEls = CHAPTERS.map((c) => {
    const el = document.getElementById(c.id)!;
    return { el, card: el.querySelector<HTMLElement>('.chapter__inner'), badge: el.querySelector<HTMLElement>('.badge'), played: false };
  });
  // a card that scrolls on its own fades its text out at the edge it scrolls past, instead of
  // slicing lines in half at the box edge (--fade-t / --fade-b feed a CSS mask)
  const edgeFade = (el: HTMLElement) => {
    const above = el.scrollTop;
    const below = el.scrollHeight - el.clientHeight - el.scrollTop;
    el.style.setProperty('--fade-t', `${Math.round(Math.min(1, Math.max(0, above) / 48) * 56)}px`);
    el.style.setProperty('--fade-b', `${Math.round(Math.min(1, Math.max(0, below) / 48) * 56)}px`);
  };
  for (const { card } of chapterEls) {
    if (!card) continue;
    card.addEventListener('scroll', () => edgeFade(card), { passive: true });
    new ResizeObserver(() => edgeFade(card)).observe(card);
  }
  const visCache = new WeakMap<HTMLElement, number>();
  const setVis = (el: HTMLElement | null, v: number) => {
    if (!el) return;
    const q = Math.round(v * 100) / 100;
    if (visCache.get(el) === q) return;
    visCache.set(el, q);
    el.style.setProperty('--vis', String(q));
    el.classList.toggle('is-shown', q > 0.5);
    el.toggleAttribute('inert', q < 0.5);
    // a card taller than the screen scrolls on its own under the wheel; otherwise the wheel moves the page
    el.toggleAttribute('data-lenis-prevent', q > 0.5 && el.scrollHeight > el.clientHeight + 2);
  };

  // ----- punk: layer 1 = background collage texture, layer 2 = per-body torn paper frame -----
  const collage = new CollageTexture();
  stage.comic.u('uCollage').value = collage.texture;
  stage.comic.u('uTear').value = tearTexture('earth');
  const setInks = (id: string) => {
    const ink = inksFor(id);
    (stage.comic.u('uInkA').value as THREE.Color).copy(ink.a);
    (stage.comic.u('uInkB').value as THREE.Color).copy(ink.b);
    (stage.comic.u('uInkC').value as THREE.Color).copy(ink.c);
  };
  setInks('earth');
  // punk orbits: bold neon paths drawn in screen space, composited behind the framed planet
  const punkOrbits = new PunkOrbits(sys);
  stage.comic.u('uOrbits').value = punkOrbits.texture;
  stage.comic.u('uCollageGain').value = FRAME.collageGain;
  stage.comic.u('uCalm').value = FRAME.calm;
  const fv = new THREE.Vector3();
  const wp = new THREE.Vector3();
  let focusId = '';
  const pointer = { x: -1, y: -1, pulse: 0 };
  let hover = 0;
  const toUv = (e: PointerEvent) => {
    pointer.x = e.clientX / window.innerWidth;
    pointer.y = 1 - e.clientY / window.innerHeight;
  };
  window.addEventListener('pointermove', toUv, { passive: true });
  // touch has no hover: a tap on the planet plays the paper shuffle for a moment
  window.addEventListener('pointerdown', (e) => {
    toUv(e);
    if (e.pointerType !== 'mouse') pointer.pulse = performance.now() + 1600;
  }, { passive: true });
  document.addEventListener('pointerleave', () => (pointer.x = pointer.y = -1));
  const focusFrame = (dt: number) => {
    const fu = stage.comic.u('uFocus').value as THREE.Vector3;
    const fr = stage.comic.u('uFocusR');
    if (multiverse.punk < 0.01) {
      fu.set(0, 0, 0);
      stage.comic.u('uHover').value = hover = 0;
      return;
    }
    collage.ensure();
    const cam = stage.camera;
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    let best = 0;
    let outer = 0;
    let bestId = '';
    const consider = (id: string, pos: THREE.Vector3, r: number, ringOuter: number) => {
      const d = pos.distanceTo(cam.position);
      if (d <= r * 1.01) return;
      fv.copy(pos).project(cam);
      if (fv.z > 1 || Math.abs(fv.x) > 1.5 || Math.abs(fv.y) > 1.5) return;
      const rh = (r / Math.sqrt(d * d - r * r) / tanH) * 0.5;
      if (rh > best) {
        best = rh;
        bestId = id;
        outer = rh * Math.max(1.06, ringOuter);
        fu.set((fv.x + 1) / 2, (fv.y + 1) / 2, rh * 1.04);
      }
    };
    for (const b of allBodies) consider(b.id, b.root.getWorldPosition(wp), b.radius, b.cfg.rings?.outer ?? 1);
    consider('sun', sys.sun.group.getWorldPosition(wp), sys.sun.radius, 1.12);
    if (bestId && bestId !== focusId) {
      focusId = bestId;
      stage.comic.u('uTear').value = tearTexture(focusId);
      setInks(focusId);
    }
    if (best < 0.045) fu.set(0, 0, 0);
    fr.value = outer;
    const aspect = window.innerWidth / window.innerHeight;
    const over =
      fu.z > 0 && Math.hypot((pointer.x - fu.x) * aspect, pointer.y - fu.y) < fu.z && !popup.panelOpen;
    const want = over && (pointer.pulse === 0 || performance.now() < pointer.pulse || matchMedia('(hover: hover)').matches) ? 1 : 0;
    hover += (want - hover) * Math.min(1, dt * (want ? 10 : 5));
    stage.comic.u('uHover').value = reducedMotion ? 0 : hover;
  };

  // ----- the frame -----
  let simT = 0;
  let vel = 0;
  stage.onTick((dt, elapsed) => {
    multiverse.tick(elapsed);
    const speed = reducedMotion ? 0.15 : rig.exploring ? 0.35 : 1;
    simT += dt * speed;
    // multiverse: the world animates "on twos" (12 fps) while the camera stays smooth
    // comic animates "on twos" (12 fps); the punk collage stutters "on threes" (8 fps)
    const fps = multiverse.punk > 0.5 ? 8 : 12;
    const t = multiverse.on && !reducedMotion ? Math.floor(simT * fps) / fps : simT;
    sys.update(t);
    rig.update(dt);
    sys.sun.update(dt, stage.camera);
    const vh = window.innerHeight;
    for (const b of allBodies) b.update(dt, t, stage.camera, vh, multiverse.style);
    stars.update(dt, elapsed, stage.camera);

    const ov = rig.weight('overview');
    const orbitW = Math.max(ov, rig.weight('sun') * 0.4);
    // punk swaps the thin glowing trails for bold poster orbits (punkOrbits.ts)
    sys.setOrbitOpacity((0.28 + 0.72 * orbitW) * (1 - Math.min(1, multiverse.punk * 2)));
    if (multiverse.punk > 0.01) {
      punkOrbits.draw(stage.camera, Math.min(1, multiverse.punk * 1.2) * (0.62 + 0.38 * orbitW), Math.floor(multiverse.step / 3));
      stage.comic.u('uOrbitOn').value = 1;
    } else {
      punkOrbits.clear();
      stage.comic.u('uOrbitOn').value = 0;
    }

    // scroll velocity → streaks (signed: up vs down look different)
    const lv = getLenis()?.velocity ?? 0;
    vel += (THREE.MathUtils.clamp(lv / 40, -1, 1) - vel) * Math.min(1, dt * 8);
    const c = stage.comic;
    c.u('uGlitch').value = multiverse.glitch;
    c.u('uStep').value = multiverse.step;
    c.u('uVel').value = reducedMotion ? 0 : vel;
    stage.holdOnTwos = multiverse.glitch > 0.15 && multiverse.on;
    focusFrame(dt);

    // planet-first layout: the corner badge while the planet is alone, the card once you scroll on
    rig.panel += ((popup.panelOpen ? 1 : 0) - rig.panel) * Math.min(1, dt * 6);
    const presence = (i: number) => Math.max(0, 1 - Math.abs(rig.f - i) * 3);
    for (let i = 1; i < chapterEls.length; i++) {
      const ch = chapterEls[i];
      const pr = presence(i);
      const info = i === rig.infoIndex ? rig.info : 0;
      setVis(ch.card, pr * info);
      setVis(ch.badge, pr * (1 - Math.min(1, info * 2)) * (rig.exploring ? 0 : 1));
      if (ch.card && info > 0.35 && !ch.played) {
        ch.played = true;
        playCard(ch.el);
      } else if (info < 0.02 && ch.played) ch.played = false;
    }

    picker.update(performance.now());
    popup.update(stage.camera);
    markers.update(stage.camera, rig.exploring);
  });

  // test hook: screen position of a lat/lon on a body (used by the screenshot checks)
  (window as unknown as Record<string, unknown>).__atlas = {
    face(id: string, lat: number, lon: number) {
      const b = bodyById(id)!;
      const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon);
      b.faceToward(new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)), stage.camera);
    },
    screen(id: string, lat: number, lon: number) {
      const b = bodyById(id)!;
      const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon);
      const w = b.localToWorld(new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)), 1);
      const p = w.project(stage.camera);
      return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
    },
    active: () => rig.activeId,
    /** screen position of a world point (ring radius r in planet radii at angle a; belt rock i) */
    ring(id: string, r: number, a: number) {
      const b = sys.byId.get(id)!;
      const w = b.rings!.localToWorld(new THREE.Vector3(Math.cos(a) * r * b.radius, Math.sin(a) * r * b.radius, 0));
      const p = w.project(stage.camera);
      return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
    },
    rock(i: number) {
      const m = new THREE.Matrix4();
      sys.asteroidsNear.getMatrixAt(i, m);
      const p = new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(sys.asteroidsNear.matrixWorld).project(stage.camera);
      return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
    },
    world(id: string) {
      const p = bodyById(id)!.root.position.clone().project(stage.camera);
      return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
    },
    zoom: () => rig.zoom,
    probe: (x: number, y: number) => {
      const h = picker.probe(x, y);
      return h ? { body: h.body?.id ?? null, d: h.point.distanceTo(stage.camera.position) } : null;
    },
  };

  // the orbit-map hero is chapter 0
  nav.setActive(CHAPTERS[0].id);
  pump();

  if (!reducedMotion) {
    gsap.from(sys.sun.group.scale, { x: 0.6, y: 0.6, z: 0.6, duration: 2.4, ease: 'power3.out' });
  }
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    rig.measure();
  });
  ScrollTrigger.addEventListener('refresh', () => rig.measure());
}

// ---------- text: comic panel slam + count-ups when a card arrives ----------
function playCard(sec: HTMLElement): void {
  if (reducedMotion) return;
  const tl = gsap.timeline();
  tl.from(sec.querySelectorAll('.chapter__title, .chapter__tagline, .chapter__comp, .stat, .hint, .card__src, .actions'), {
    y: 18,
    opacity: 0,
    duration: 0.4,
    ease: 'steps(3)',
    stagger: 0.05,
    clearProps: 'opacity,transform',
  });
  sec.querySelectorAll<HTMLElement>('.stat__num').forEach((n) => {
    const v = Number(n.dataset.value), d = Number(n.dataset.decimals);
    const o = { v: 0 };
    const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    tl.to(o, { v, duration: 0.9, ease: 'power2.out', onUpdate: () => (n.textContent = fmt.format(o.v)) }, 0.1);
  });
}

if (!reducedMotion) {
  gsap.from('.hero__title .char', { yPercent: 120, rotate: () => gsap.utils.random(-14, 14), opacity: 0, duration: 0.9, ease: 'back.out(2)', stagger: 0.05, delay: 0.3 });
  gsap.from('.hero .eyebrow, .hero__lede, .hero .hint, .hero .actions, .scroll-cue, .site-header', { opacity: 0, y: 16, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.9 });
  // captions lean with the scroll direction — like panels whipping past
  const skew = gsap.quickTo('.caption', 'skewY', { duration: 0.4, ease: 'power3' });
  const settle = gsap.delayedCall(0.12, () => skew(0)).pause();
  ScrollTrigger.create({
    onUpdate: (self) => {
      skew(gsap.utils.clamp(-4, 4, self.getVelocity() / -400));
      settle.restart(true);
    },
  });
  // hero lifts away
  gsap.to('.hero__inner', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#overview', start: 'top top', end: 'bottom top', scrub: true } });
}
