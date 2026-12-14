import * as THREE from 'three';
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing';

/**
 * The "multiverse" look as one screen-space pass. General comic-print and painterly
 * techniques only (no film's characters, logos or artwork):
 *  - ink edge lines (Sobel on luminance)
 *  - posterised, punchier colour
 *  - Ben-Day halftone dots in the mid-tones
 *  - misregistered colour plates (RGB offset) that jitter in steps
 *  - glitch: slice displacement + radial speed-line bursts
 *  - scroll: direction-aware streaks that follow scroll velocity
 *  - paper grain
 * uStyle = persistent Multiverse look (0 realistic … 1 full), uGlitch = burst intensity 0..1.
 * uPunk = the third universe: a hand-made punk zine collage (0 off … 1 full). Generic
 *   cut-and-paste techniques only — torn paper scraps, photocopy, riso duotone, newsprint
 *   dots, misaligned and slightly rotated pieces that re-cut at a jerky frame rate.
 */
const fragment = /* glsl */ `
uniform float uStyle;
uniform float uGlitch;
uniform float uStep;
uniform float uVel;
uniform vec3 uAccent;
uniform float uPx;
uniform float uPunk;
uniform vec3 uFocus;   // punk: framed body — centre (uv) + core radius (fraction of height); z = 0 → none
uniform float uFocusR; // radius that also holds its rings
uniform float uHover;  // 0..1 pointer resting on the framed body
// multiverse plate inks (linear): #2ee6ff cyan, #ff2fa8 magenta, #ffe21a yellow
const vec3 MV_CYAN = vec3(0.027, 0.79, 1.0);
const vec3 MV_MAGENTA = vec3(1.0, 0.028, 0.39);
const vec3 MV_YELLOW = vec3(1.0, 0.76, 0.01);
uniform sampler2D uCollage; // LAYER 1: the background collage (punkCollage.ts)
uniform sampler2D uTear;    // LAYER 2: the framed body's sticker contour + organic paper pieces, polar profiles (punkFrames.ts)
uniform vec3 uInkA;         // front sheet A ink
uniform vec3 uInkB;         // middle sheet B ink (neon)
uniform vec3 uInkC;         // back sheet C ink
uniform sampler2D uOrbits;  // punk orbit graphics, drawn in screen space (punkOrbits.ts)
uniform float uOrbitOn;
uniform float uCollageGain;
uniform float uCalm;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// edge distance (× planet radius) of one paper sheet of the stack, along the direction of q
float sheetEdge(vec2 q, vec4 m){
  float u = atan(q.y, q.x) / 6.2832 + 0.5;
  return 0.6 + dot(texture2D(uTear, vec2(u, 0.25)), m) * 2.8;
}
float sheetRim(vec2 q, vec4 m){
  float u = atan(q.y, q.x) / 6.2832 + 0.5;
  return dot(texture2D(uTear, vec2(u, 0.75)), m) * 0.3;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  float g = uGlitch;
  float S = uStyle;
  float P = uPunk;
  vec2 st = uv;

  // ---- punk: framed body = one torn paper cut-out, everything else = poster collage ----
  float aspect = resolution.x / resolution.y;
  float boil = floor(uStep / 3.0);            // the collage "boils" ~4 times a second
  vec2 dq = (uv - uFocus.xy) * vec2(aspect, 1.0);
  float hasF = step(0.0001, uFocus.z);
  float fd = length(dq) / max(uFocus.z, 1e-4);
  vec2 rq = dq / max(uFocus.z, 1e-4);
  // the planet stays a true sphere; one radius unit in screen pixels (for anti-aliasing)
  float aaR = 1.5 * uPx / max(uFocus.z * resolution.y, 1.0);
  // protect the disc and anything lit (rings) inside the ring radius
  float inRings = 1.0 - smoothstep(0.98, 1.04, length(dq) / max(uFocusR, 1e-4));
  float prot = hasF * max(1.0 - smoothstep(1.0, 1.06, fd), inRings * smoothstep(0.02, 0.07, luma(inputColor.rgb)));
  float inCore = hasF * (1.0 - smoothstep(0.985, 1.0, fd));
  // hover: the whole cut-out swaps paper stock / medium every ~0.3 s
  float hph = floor(time * 3.4);

  // slice displacement (glitch)
  float rows = 18.0 + 30.0 * hash(vec2(uStep, 3.0));
  float row = floor(uv.y * rows);
  float pickRow = step(1.0 - g * 0.4, hash(vec2(row, uStep)));
  st.x += pickRow * (hash(vec2(row + 4.1, uStep)) - 0.5) * 0.14 * g;
  // scroll smear: rows shift slightly in scroll direction
  st.y += uVel * 0.0025 * S * hash(vec2(row, 9.0));

  // misregistered colour plates
  float jit = hash(vec2(uStep, 7.0)) - 0.5;
  vec2 dir = normalize(vec2(1.0, 0.55 + uVel * 2.0));
  vec2 off = dir * texelSize * uPx * (S * 1.6 + g * (10.0 + 22.0 * jit) + abs(uVel) * 5.0 * S);
  vec4 base = texture2D(inputBuffer, st);
  float r = texture2D(inputBuffer, st + off).r;
  float b = texture2D(inputBuffer, st - off).b;
  vec3 col = vec3(r, base.g, b);

  // ink edges
  vec2 e = texelSize * uPx;
  float tl = luma(texture2D(inputBuffer, st + vec2(-e.x,  e.y)).rgb);
  float  t = luma(texture2D(inputBuffer, st + vec2( 0.0,  e.y)).rgb);
  float tr = luma(texture2D(inputBuffer, st + vec2( e.x,  e.y)).rgb);
  float  l = luma(texture2D(inputBuffer, st + vec2(-e.x,  0.0)).rgb);
  float  rr = luma(texture2D(inputBuffer, st + vec2( e.x,  0.0)).rgb);
  float bl = luma(texture2D(inputBuffer, st + vec2(-e.x, -e.y)).rgb);
  float  bb = luma(texture2D(inputBuffer, st + vec2( 0.0, -e.y)).rgb);
  float br = luma(texture2D(inputBuffer, st + vec2( e.x, -e.y)).rgb);
  float gx = -tl - 2.0 * l - bl + tr + 2.0 * rr + br;
  float gy = -tl - 2.0 * t - tr + bl + 2.0 * bb + br;
  float edge = sqrt(gx * gx + gy * gy);
  float ink = smoothstep(0.16, 0.42, edge) * (S * 0.75 + g * 0.6);

  // posterise + saturate (punchy print colour)
  float levels = mix(48.0, 6.0, S);
  vec3 post = floor(col * levels + 0.5) / levels;
  col = mix(col, post, clamp(S * 0.75 + g * 0.3, 0.0, 1.0));
  float L = luma(col);
  col = mix(vec3(L), col, 1.0 + 0.4 * S);

  // Ben-Day halftone in the mid-tones (45° screen, CSS-pixel sized)
  vec2 fc = uv * resolution / uPx;
  mat2 rot = mat2(0.7071, -0.7071, 0.7071, 0.7071);
  vec2 gp = rot * fc / 5.5;
  vec2 cell = fract(gp) - 0.5;
  float dotR = sqrt(clamp(1.0 - L, 0.0, 1.0)) * 0.56;
  float dotMask = 1.0 - smoothstep(dotR - 0.07, dotR + 0.07, length(cell));
  float mid = smoothstep(0.025, 0.1, L) * (1.0 - smoothstep(0.62, 0.9, L));
  col *= 1.0 - dotMask * mid * 0.42 * clamp(S + g * 0.5, 0.0, 1.0);
  // magenta/cyan plate dots in deep shadows (print feel)
  vec2 gp2 = rot * (fc + 2.0) / 7.0;
  float dot2 = 1.0 - smoothstep(0.18, 0.26, length(fract(gp2) - 0.5));
  float shadowZone = smoothstep(0.012, 0.05, L) * (1.0 - smoothstep(0.08, 0.2, L));
  col += vec3(0.16, 0.02, 0.14) * dot2 * shadowZone * S;

  col = mix(col, vec3(0.015, 0.012, 0.04), ink);

  // speed-line burst (transitions)
  vec2 c = uv - 0.5;
  c.x *= resolution.x / resolution.y;
  float ang = atan(c.y, c.x);
  float rad = length(c);
  float sl = step(0.965 - g * 0.05, hash(vec2(floor(ang * 110.0), uStep)));
  float lines = sl * smoothstep(0.22, 0.8, rad) * g;
  col = mix(col, vec3(1.0, 0.98, 0.92), lines * 0.85);

  // scroll streaks — fall when scrolling down, rise when scrolling up
  float sv = clamp(abs(uVel), 0.0, 1.0);
  float colId = floor(fc.x / 2.0);
  float pickCol = step(0.986 - sv * 0.03, hash(vec2(colId, 1.7)));
  float seg = fract(uv.y * 1.6 + time * sign(uVel) * 2.2 + hash(vec2(colId, 2.0)) * 4.0);
  float streak = pickCol * smoothstep(0.0, 0.25, seg) * (1.0 - smoothstep(0.35, 0.75, seg));
  col += uAccent * streak * sv * 0.75 * S;

  // ---- punk ----
  if (P > 0.001) {
    float baseL = luma(base.rgb);
    float Lc = luma(col);
    vec3 paperT = vec3(0.86, 0.79, 0.62);
    vec3 fib = vec3(0.92 + 0.16 * vnoise(fc * 0.35));

    // ===== LAYER 1 — background collage (its own texture, drawn by punkCollage.ts) =====
    vec2 cuv = uv + (vec2(hash(vec2(boil, 1.0)), hash(vec2(boil, 2.0))) - 0.5) * texelSize * uPx * 3.0;
    vec3 bg = texture2D(uCollage, cuv).rgb * uCollageGain;
    // multiverse: a few blocks of the wall are torn out of another dimension — shifted sideways,
    // re-printed in one cyan or magenta plate with scanlines, re-picked on every boil
    vec2 bc = floor(vec2(uv.x * 9.0, uv.y * 26.0));
    float pickBlk = step(0.962, hash(bc + boil * 1.7));
    vec3 bgG = texture2D(uCollage, cuv + vec2((hash(bc + 5.0 + boil) - 0.5) * 0.12, 0.0)).rgb;
    vec3 plate = hash(bc + 9.0 + boil) < 0.5 ? MV_CYAN : MV_MAGENTA;
    bg = mix(bg, (0.25 + bgG) * plate * (0.7 + 0.3 * step(0.5, fract(fc.y / 3.0))), pickBlk);
    // hierarchy: the collage quiets down around the subject so the planet reads first
    if (hasF > 0.5) bg *= mix(uCalm, 1.0, smoothstep(1.2, 2.4, fd));
    else bg *= 0.62;  // overview: the orbit map is the subject
    // lit things (moons, orbits, the Sun's corona) stay visible on top of the collage
    float keep = smoothstep(0.05, 0.22, Lc);
    col = mix(col, mix(bg, col, keep), P);
    // punk orbits: bold neon strokes on top of the collage (behind the framed planet)
    vec4 ob = texture2D(uOrbits, uv);
    float oa = ob.a * uOrbitOn * P;
    if (hasF < 0.5) col = mix(col, ob.rgb, oa);

    // ---- the framed body: its own natural colours, printed on paper (poster steps, halftone) ----
    if (hasF > 0.5) {
      float Lo = Lc;
      vec3 inkA = uAccent * 0.04 + vec3(0.004, 0.003, 0.006);
      float tone = smoothstep(0.012, 0.7, Lo);
      vec2 gq2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / 6.0;
      float midT = tone * (1.0 - tone) * 4.0;
      float hd = 1.0 - smoothstep(0.22, 0.34, length(fract(gq2) - 0.5));
      // the real planet colour (with the slight plate offset), a touch more saturated, in print steps
      vec3 nat = vec3(r, base.g, b);
      float Ln = luma(nat);
      nat = mix(vec3(Ln), nat, 1.2);
      nat = floor(nat * 10.0 + 0.5) / 10.0;
      nat = max(nat, vec3(0.012, 0.01, 0.018));          // night side: deep ink, never a hole
      vec3 mono = clamp(nat, 0.0, 1.0) * (1.0 - hd * midT * 0.28) * fib;
      vec3 hov = mono;
      if (uHover > 0.001) {
        // the whole cut-out is re-made in another medium
        float kind = floor(hash(vec2(hph, 4.0)) * 6.0);
        float gr = hash(fc + hph);
        if (kind < 1.0) {
          // coloured pencil: hatching that gets denser in the shadows, on white paper
          float hatch1 = step(0.5, fract((fc.x + fc.y * 0.35) / 4.0 + vnoise(fc * 0.08) * 0.6));
          float hatch2 = step(0.55, fract((fc.x * 0.4 - fc.y) / 5.0 + vnoise(fc * 0.07 + 5.0) * 0.6));
          float dark = 1.0 - tone;
          float stroke = max(hatch1 * step(0.25, dark), hatch2 * step(0.6, dark)) * (0.6 + 0.4 * gr);
          hov = mix(vec3(0.93, 0.9, 0.84), mix(uAccent, inkA * 3.0, dark), stroke);
        } else if (kind < 2.0) {
          // watercolour: soft blooms of pigment with darker dried edges, cold-press grain
          float bloom = vnoise(rq * 3.0 + hph) * 0.6 + vnoise(rq * 9.0 - hph) * 0.4;
          float t2 = clamp(tone + (bloom - 0.5) * 0.35, 0.0, 1.0);
          float pool = smoothstep(0.45, 0.5, bloom) - smoothstep(0.5, 0.58, bloom);
          vec3 wash = mix(uAccent * 0.55, vec3(0.95, 0.93, 0.88), t2 * 0.85);
          hov = wash * (1.0 - pool * 0.25) * (0.94 + 0.1 * vnoise(fc * 0.5));
        } else if (kind < 3.0) {
          // cardboard: kraft brown with corrugation ribs, printed in one dark ink
          float rib = 0.9 + 0.1 * sin(fc.y * 0.9 + vnoise(fc * 0.05) * 3.0);
          vec3 kraft = vec3(0.42, 0.25, 0.11) * rib * (0.9 + 0.2 * vnoise(fc * 0.3));
          hov = mix(kraft * 0.25, kraft, smoothstep(0.08, 0.6, tone));
        } else if (kind < 4.0) {
          // photocopy: hard threshold, toner speckle
          hov = mix(vec3(0.04), paperT, step(0.32 + (gr - 0.5) * 0.25, Lo));
        } else if (kind < 5.0) {
          // riso: two loud inks, slightly off register
          vec3 d2 = vec3(0.03, 0.02, 0.22);
          vec3 l2 = vec3(1.0, 0.1, 0.42);
          hov = mix(d2, l2, smoothstep(0.05, 0.6, Lo + (gr - 0.5) * 0.1));
        } else {
          // punk filter: posterised to three steps, mint + pink, scratchy marks
          float q = floor(tone * 3.0) / 2.0;
          hov = mix(vec3(0.01), mix(vec3(0.11, 0.75, 0.47), vec3(1.0, 0.1, 0.42), step(0.75, q)), q);
          float scratch = step(0.985, hash(vec2(floor((fc.x + fc.y * 0.6) / 2.0), hph)));
          hov = mix(hov, vec3(0.95), scratch);
        }
      }
      vec3 obj = mix(mono, hov, uHover);

      // ===== MULTIVERSE EDGE — the cut-out leaks into other dimensions =====
      // glitch slices: a few horizontal bands of the paper frame jump sideways (re-picked on the boil)
      float band = floor(rq.y * 7.0 + hash(vec2(boil, 11.0)) * 7.0);
      float pickB = step(0.78, hash(vec2(band, boil + 13.0)));
      vec2 fq = rq + vec2((hash(vec2(band, boil + 17.0)) - 0.5) * 0.3 * pickB, 0.0);
      // colour-plate ghosts: the whole back sheet printed again in cyan and magenta, off register
      vec2 gOff = vec2(0.075, 0.045) + (vec2(hash(vec2(boil, 21.0)), hash(vec2(boil, 22.0))) - 0.5) * 0.06;
      vec4 mBack = vec4(0.0, 1.0, 0.0, 0.0);
      vec2 qM = fq - gOff, qC = fq + gOff;
      float inGM = 1.0 - smoothstep(sheetEdge(qM, mBack) - aaR, sheetEdge(qM, mBack) + aaR, length(qM));
      float inGC = 1.0 - smoothstep(sheetEdge(qC, mBack) - aaR, sheetEdge(qC, mBack) + aaR, length(qC));
      float dG = 1.0 - smoothstep(0.24, 0.34, length(fract(rot * fc / 4.5) - 0.5));
      float scan = 0.82 + 0.18 * step(0.5, fract(fc.y / 3.0));
      col = mix(col, MV_CYAN * (0.62 + 0.38 * dG) * scan, P * inGC * 0.9);
      col = mix(col, MV_MAGENTA * (0.62 + 0.38 * dG) * scan, P * inGM * 0.9);
      col = mix(col, MV_YELLOW * scan, P * inGC * inGM * 0.75); // where both plates overlap: a yellow misprint

      // ===== LAYER 2 — organic torn-paper pieces behind the sticker: C (back), B, A (front) =====
      vec2 shOff = vec2(0.05, -0.075);            // every sheet casts a shadow down-right
      vec3 white = fib * vec3(0.97, 0.95, 0.9);   // the torn white core of the paper
      for (int k = 0; k < 3; k++) {
        vec4 m = k == 0 ? vec4(0.0, 1.0, 0.0, 0.0) : k == 1 ? vec4(0.0, 0.0, 1.0, 0.0) : vec4(0.0, 0.0, 0.0, 1.0);
        float eS = sheetEdge(fq, m);
        float d = length(fq);
        float inS = 1.0 - smoothstep(eS - aaR, eS + aaR, d);
        vec2 qs = fq - shOff;
        float es = sheetEdge(qs, m);
        float sh = (1.0 - smoothstep(es - 0.04, es + 0.04, length(qs))) * (1.0 - inS);
        col *= 1.0 - 0.6 * P * sh;
        float rw = sheetRim(fq, m) * (0.7 + 0.6 * vnoise(fq * 40.0 + float(k) * 7.0));
        float core = smoothstep(eS - rw - aaR, eS - rw, d);
        vec3 ink = k == 0 ? uInkC : k == 1 ? uInkB : uInkA;
        float Li = luma(ink);
        vec3 paper;
        if (k == 0) {
          // back sheet: a loud or black stock with photocopy speckle and white scratches
          float scr = step(0.992, hash(vec2(floor((fc.x * 0.8 + fc.y) / 2.0), 3.0 + boil)));
          float spk = step(0.93, hash(floor(fc / 2.0) + boil));
          paper = mix(ink, vec3(0.9), max(scr * 0.7, spk * 0.25 * step(Li, 0.1))) * fib;
        } else if (k == 1) {
          // middle sheet: neon with coarse halftone dots
          vec2 gB = mat2(0.94, -0.34, 0.34, 0.94) * fc / 9.0;
          float dotB = 1.0 - smoothstep(0.2, 0.3, length(fract(gB) - 0.5));
          paper = ink * (1.0 - dotB * 0.35) * fib;
        } else {
          // front sheet: off-white / newsprint with fine dots and ruled news lines
          vec2 gA = mat2(0.97, 0.26, -0.26, 0.97) * fc / 5.0;
          float dotA = 1.0 - smoothstep(0.15, 0.24, length(fract(gA) - 0.5));
          float rule = step(0.78, fract(fc.y / 6.0)) * step(0.35, vnoise(vec2(fc.x / 40.0, floor(fc.y / 6.0))));
          paper = ink * (1.0 - dotA * 0.18) * (1.0 - rule * 0.22 * step(0.5, Li)) * fib;
        }
        col = mix(col, mix(paper, white, core), P * inS);
      }
      // orbits run over the paper but pass behind the planet
      col = mix(col, ob.rgb, oa);

      // the planet: a clean sphere inside a white die-cut sticker contour (width wanders per body)
      float notRing = 1.0 - smoothstep(0.05, 0.12, baseL);
      float kw = texture2D(uTear, vec2(atan(rq.y, rq.x) / 6.2832 + 0.5, 0.25)).r * 0.3;
      float shP = (1.0 - smoothstep(1.0 + kw, 1.0 + kw + 0.06, length(rq - shOff * 0.6))) * step(1.0 + kw, fd);
      col *= 1.0 - shP * 0.55 * P * notRing;
      float key = smoothstep(1.0 - aaR, 1.0, fd) * (1.0 - smoothstep(1.0 + kw, 1.0 + kw + aaR, fd));
      col = mix(col, white, key * P * notRing);
      // RGB-split fringe: cyan and magenta copies of the sticker edge peek out on either side
      vec2 ca = vec2(0.045, 0.012) * (0.8 + 0.6 * hash(vec2(boil, 31.0)));
      float kOut = 1.0 + kw;
      float outK = smoothstep(kOut, kOut + aaR, fd);
      float fC = outK * (1.0 - smoothstep(kOut, kOut + aaR, length(rq + ca)));
      float fM = outK * (1.0 - smoothstep(kOut, kOut + aaR, length(rq - ca)));
      col = mix(col, MV_CYAN, fC * P * notRing);
      col = mix(col, MV_MAGENTA, fM * P * notRing);
      float coreT = hasF * (1.0 - smoothstep(1.0 - aaR, 1.0, fd));
      float objMask = max(coreT, prot * smoothstep(0.03, 0.09, baseL) * (1.0 - step(1.0, fd)));
      objMask = max(objMask, inRings * smoothstep(0.03, 0.09, baseL));
      col = mix(col, obj, P * objMask);
    }
  }

  // paper grain + inked frame vignette
  col += (hash(fc + uStep * 13.0) - 0.5) * (0.05 * S + 0.06 * P);
  float vig = smoothstep(0.95, 0.55, rad);
  col *= mix(1.0, 0.55 + 0.45 * vig, S * 0.6);

  outputColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class ComicEffect extends Effect {
  constructor() {
    super('ComicEffect', fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([
        ['uStyle', new THREE.Uniform(1)],
        ['uGlitch', new THREE.Uniform(0)],
        ['uStep', new THREE.Uniform(0)],
        ['uVel', new THREE.Uniform(0)],
        ['uAccent', new THREE.Uniform(new THREE.Color('#ffb347'))],
        ['uPx', new THREE.Uniform(1)],
        ['uPunk', new THREE.Uniform(0)],
        ['uFocus', new THREE.Uniform(new THREE.Vector3())],
        ['uFocusR', new THREE.Uniform(0)],
        ['uHover', new THREE.Uniform(0)],
        ['uCollage', new THREE.Uniform(null)],
        ['uTear', new THREE.Uniform(null)],
        ['uInkA', new THREE.Uniform(new THREE.Color('#f2ecdc'))],
        ['uInkB', new THREE.Uniform(new THREE.Color('#ff2fa8'))],
        ['uInkC', new THREE.Uniform(new THREE.Color('#0b0a0c'))],
        ['uOrbits', new THREE.Uniform(null)],
        ['uOrbitOn', new THREE.Uniform(0)],
        ['uCollageGain', new THREE.Uniform(0.82)],
        ['uCalm', new THREE.Uniform(0.5)],
      ]),
    });
  }
  u(name: string): THREE.Uniform {
    return this.uniforms.get(name)!;
  }
}
