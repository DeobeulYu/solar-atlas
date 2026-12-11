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

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  float g = uGlitch;
  float S = uStyle;
  float P = uPunk;
  vec2 st = uv;

  // ---- punk collage: the screen is cut into paper scraps (Voronoi cells) ----
  float aspect = resolution.x / resolution.y;
  vec2 cp = uv * vec2(aspect, 1.0) * 2.6;
  float boil = floor(uStep / 3.0);            // scraps re-cut ~4 times a second
  vec2 cid = vec2(0.0), cnb = vec2(0.0);
  vec2 ca = vec2(0.0), cb = vec2(0.0);
  float d1 = 9.0, d2 = 9.0;
  // the framed body stays one clean cut-out: no scraps, no seams across it
  vec2 dq = (uv - uFocus.xy) * vec2(aspect, 1.0);
  float hasF = step(0.0001, uFocus.z);
  float fd = length(dq) / max(uFocus.z, 1e-4);
  // protect the disc + its paper rim, and anything lit (rings) inside the ring radius
  float inRings = 1.0 - smoothstep(0.98, 1.04, length(dq) / max(uFocusR, 1e-4));
  float prot = hasF * max(1.0 - smoothstep(1.08, 1.14, fd), inRings * smoothstep(0.02, 0.07, luma(inputColor.rgb)));
  float inCore = hasF * (1.0 - smoothstep(0.985, 1.0, fd));
  // hover: the cut-out is re-cut into torn bands that slide like universes stacked on each other
  float hph = floor(time * 7.0);
  vec2 rq = dq / max(uFocus.z, 1e-4);
  float bandC = (rq.y * 0.8 + rq.x * 0.5 + (vnoise(rq * 5.0 + hph) - 0.5) * 0.16) * 1.7 + hash(vec2(hph, 1.0));
  float band = floor(bandC);
  float bandEdge = min(fract(bandC), 1.0 - fract(bandC));
  if (P > 0.001) {
    vec2 ip = floor(cp);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 id = ip + vec2(float(i), float(j));
      vec2 o = vec2(hash(id), hash(id + 17.3)) * 0.8 + 0.1
             + (vec2(hash(id + boil), hash(id + boil + 5.1)) - 0.5) * 0.05;
      vec2 q = id + o;
      float d = dot(cp - q, cp - q);
      if (d < d1) { d2 = d1; cb = ca; cnb = cid; d1 = d; ca = q; cid = id; }
      else if (d < d2) { d2 = d; cb = q; cnb = id; }
    }
    // every scrap is pasted a little off and a little turned
    float hc = hash(cid + 3.7);
    float an = (hc - 0.5) * 0.09 * P;
    vec2 cuv = ca / 2.6 / vec2(aspect, 1.0);
    vec2 rel = (uv - cuv) * vec2(aspect, 1.0);
    rel = mat2(cos(an), -sin(an), sin(an), cos(an)) * rel;
    st = cuv + rel / vec2(aspect, 1.0);
    st += (vec2(hash(cid + 1.0), hash(cid + 2.0)) - 0.5) * 0.022 * P
        + (vec2(hash(cid + boil * 1.3), hash(cid + boil * 2.1)) - 0.5) * 0.003 * P;
    st = mix(st, uv, prot);
    // hovering: each torn band of the cut-out is pasted a little off
    st += (vec2(hash(vec2(band, hph)), hash(vec2(band + 7.0, hph))) - 0.5) * 0.012 * uHover * inCore * P;
  }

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

  // ---- punk collage treatments, one per scrap ----
  if (P > 0.001) {
    float h = hash(cid + 9.1);
    float Lc = luma(col);
    vec3 paperC = vec3(0.95, 0.92, 0.84);
    vec3 pk = col;
    float grain = hash(fc + boil * 7.0);
    if (h < 0.22) {
      // photocopy: hard threshold, toner speckle, a dark copier streak
      float th = 0.3 + (grain - 0.5) * 0.22;
      float v = step(th, Lc);
      float streak = step(0.93, hash(vec2(floor(fc.x / 3.0), cid.x + boil)));
      pk = mix(vec3(0.06), paperC, v) * (1.0 - streak * 0.35);
    } else if (h < 0.44) {
      // riso duotone in loud inks
      float k = hash(cid + 4.4);
      // (linear light — these land as deep navy / near-black / plum on screen)
      vec3 dark = k < 0.33 ? vec3(0.008, 0.014, 0.12) : k < 0.66 ? vec3(0.006, 0.004, 0.01) : vec3(0.05, 0.006, 0.08);
      vec3 lite = k < 0.33 ? vec3(1.0, 0.24, 0.55) : k < 0.66 ? vec3(0.78, 1.0, 0.12) : vec3(1.0, 0.86, 0.1);
      pk = mix(dark, lite, smoothstep(0.08, 0.65, Lc + (grain - 0.5) * 0.08));
    } else if (h < 0.62) {
      // newsprint: coarse grey dot screen on yellowed paper
      vec2 gq = mat2(0.866, -0.5, 0.5, 0.866) * fc / 8.0;
      float rr = sqrt(clamp(1.0 - Lc * 1.15, 0.0, 1.0)) * 0.62;
      float dm = 1.0 - smoothstep(rr - 0.08, rr + 0.08, length(fract(gq) - 0.5));
      pk = mix(vec3(0.9, 0.86, 0.74), vec3(0.1, 0.09, 0.1), dm) * mix(0.22, 1.0, smoothstep(0.02, 0.2, Lc));
    } else if (h < 0.72) {
      // magazine cut-out: neon stripes printed under the picture
      float stripe = step(0.5, fract((fc.x + fc.y) / 14.0));
      vec3 neon = hash(cid + 6.0) < 0.5 ? vec3(0.1, 0.85, 1.0) : vec3(1.0, 0.2, 0.5);
      pk = mix(col, neon * (0.3 + 0.7 * stripe), (1.0 - smoothstep(0.04, 0.25, Lc)) * 0.18);
    } else {
      // plain scrap: the comic print, punched up
      pk = mix(vec3(Lc), col, 1.5);
    }
    float baseL = luma(base.rgb);
    col = mix(col, pk, P * (1.0 - prot));

    // torn paper seams between scraps: ragged white fibre edge + a cast shadow
    vec2 nab = normalize(cb - ca);
    float bd = dot(cp - 0.5 * (ca + cb), -nab);          // distance to the cut, in cell units
    float rag = vnoise(cp * 38.0 + boil * 0.7) * 0.016 + vnoise(cp * 9.0) * 0.009;
    float w = 0.005 + rag;
    float seam = 1.0 - smoothstep(w, w + 0.004, bd);
    vec3 fibre = mix(paperC, vec3(1.0), vnoise(fc * 0.6));
    float under = step(hash(cid + 9.9), hash(cnb + 9.9));   // the lower scrap gets the shadow
    float shade = under * (1.0 - smoothstep(w, w + 0.05, bd)) * 0.55;
    col *= 1.0 - shade * P * (1.0 - prot);
    col = mix(col, fibre, seam * P * (1.0 - prot));

    // ---- the framed body: one paper stock, printed in a single hue (the chapter accent) ----
    if (hasF > 0.5) {
      float Lo = luma(col);
      vec3 paperT = vec3(0.86, 0.79, 0.62);
      vec3 inkA = uAccent * 0.04 + vec3(0.004, 0.003, 0.006);
      vec3 liteA = mix(uAccent, paperT, 0.42);
      float tone = smoothstep(0.012, 0.7, Lo);
      vec2 gq2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / 6.0;
      float midT = tone * (1.0 - tone) * 4.0;
      float hd = 1.0 - smoothstep(0.22, 0.34, length(fract(gq2) - 0.5));
      vec3 fib = vec3(0.92 + 0.16 * vnoise(fc * 0.35));
      vec3 mono = mix(inkA, liteA, tone) * (1.0 - hd * midT * 0.32) * fib;
      vec3 hov = mono;
      if (uHover > 0.001) {
        float bh = hash(vec2(band, hph));
        float k2 = hash(vec2(band + 3.0, hph));
        float gr = hash(fc + hph);
        if (bh < 0.2) {
          hov = mix(vec3(0.05), paperT, step(0.3 + (gr - 0.5) * 0.25, Lo));
        } else if (bh < 0.4) {
          vec3 d2 = k2 < 0.5 ? vec3(0.02, 0.03, 0.2) : vec3(0.06, 0.005, 0.09);
          vec3 l2 = k2 < 0.5 ? vec3(1.0, 0.12, 0.3) : vec3(0.7, 1.0, 0.05);
          hov = mix(d2, l2, tone);
        } else if (bh < 0.6) {
          vec2 gq3 = mat2(0.866, -0.5, 0.5, 0.866) * fc / 7.0;
          float rr = sqrt(clamp(1.0 - Lo * 1.2, 0.0, 1.0)) * 0.6;
          hov = mix(vec3(0.82, 0.76, 0.6), vec3(0.06), 1.0 - smoothstep(rr - 0.08, rr + 0.08, length(fract(gq3) - 0.5)));
        } else if (bh < 0.8) {
          float stp = step(0.5, fract((fc.x - fc.y) / 10.0));
          hov = mix(inkA, mix(liteA, uAccent, stp), tone);
        } else {
          hov = mix(liteA, inkA, tone) * fib;
        }
        // a torn white edge where two bands meet
        float bw = 0.035 + vnoise(rq * 30.0 + hph) * 0.05;
        hov = mix(hov, fib * vec3(0.95, 0.92, 0.84), 1.0 - smoothstep(bw, bw + 0.02, bandEdge));
      }
      vec3 obj = mix(mono, hov, uHover);
      float objMask = max(inCore, prot * smoothstep(0.03, 0.09, baseL));
      col = mix(col, obj, P * objMask);

      // cut out with scissors: ragged white paper rim + a cast shadow (not across the rings)
      float notRing = 1.0 - smoothstep(0.05, 0.12, baseL);
      float rimW = 0.03 + vnoise(rq * 9.0) * 0.035 + vnoise(rq * 40.0 + boil) * 0.012;
      float rim = smoothstep(0.995, 1.005, fd) * (1.0 - smoothstep(1.0 + rimW, 1.0 + rimW + 0.008, fd));
      float fdS = length(dq - vec2(0.022, -0.03) * uFocus.z) / max(uFocus.z, 1e-4);
      float shadow = (1.0 - smoothstep(1.0 + rimW, 1.0 + rimW + 0.05, fdS)) * step(1.0 + rimW, fd);
      col *= 1.0 - shadow * 0.6 * P * notRing;
      col = mix(col, fib * vec3(0.95, 0.92, 0.84), rim * P * notRing);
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
      ]),
    });
  }
  u(name: string): THREE.Uniform {
    return this.uniforms.get(name)!;
  }
}
