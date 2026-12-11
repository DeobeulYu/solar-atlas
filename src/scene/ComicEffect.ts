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

  // ---- punk: framed body = one torn paper cut-out, everything else = poster collage ----
  float aspect = resolution.x / resolution.y;
  float boil = floor(uStep / 3.0);            // the collage "boils" ~4 times a second
  vec2 dq = (uv - uFocus.xy) * vec2(aspect, 1.0);
  float hasF = step(0.0001, uFocus.z);
  float fd = length(dq) / max(uFocus.z, 1e-4);
  vec2 rq = dq / max(uFocus.z, 1e-4);
  // a real tear is lopsided: the outline wanders and the white edge is wide on one side,
  // almost gone on another (periodic noise around the angle, so there is no seam)
  float tAng = atan(rq.y, rq.x);
  vec2 ac = vec2(cos(tAng), sin(tAng));
  float tearLow = vnoise(ac * 1.6 + 11.0);                 // big lopsided lobes
  float tearMid = vnoise(ac * 5.0 + 3.0);
  float tearHi = vnoise(ac * 34.0 + boil * 0.15);          // fibres
  float outline = 1.0 + (tearMid - 0.5) * 0.05 + (tearHi - 0.5) * 0.012;  // the paper edge
  float rimW = 0.004 + pow(tearLow, 2.6) * 0.16 + tearHi * 0.018 * tearLow;
  float fdT = fd / outline;
  // protect the disc + its paper rim, and anything lit (rings) inside the ring radius
  float inRings = 1.0 - smoothstep(0.98, 1.04, length(dq) / max(uFocusR, 1e-4));
  float prot = hasF * max(1.0 - smoothstep(1.0 + rimW + 0.06, 1.0 + rimW + 0.1, fdT), inRings * smoothstep(0.02, 0.07, luma(inputColor.rgb)));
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

    // poster collage background: jagged starburst shards fanning out behind the subject
    vec2 bc = hasF > 0.5 ? uFocus.xy : vec2(0.5);
    vec2 bp = (uv - bc) * vec2(aspect, 1.0);
    float br0 = length(bp);
    float ba = atan(bp.y, bp.x);
    vec3 bg = vec3(0.008, 0.007, 0.01);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float K = 5.0 + fk * 3.0;
      float rotk = hash(vec2(fk, 3.0)) * 6.2832 + (hash(vec2(boil, fk)) - 0.5) * 0.015;
      float x = fract((ba + rotk) / 6.2832) * K;
      float id = floor(x);
      float fr = fract(x);
      float len = (0.45 + 0.9 * hash(vec2(id, fk + 1.0))) * (1.25 - fk * 0.22) + (hash(vec2(id + boil, fk)) - 0.5) * 0.015;
      float skew = (hash(vec2(id, fk + 7.0)) - 0.5) * 0.5;
      float jag = (vnoise(vec2(br0 * 18.0, id * 3.1 + fk * 9.0)) - 0.5) * 0.14;
      float w = 1.0 - abs(fr - 0.5 - skew * (1.0 - br0 / max(len, 0.01)) + jag) * 2.0;
      float m = w - br0 / len;                       // > 0 inside the spike
      float on = step(0.28, hash(vec2(id + 5.0, fk)));
      if (on > 0.5 && m > -0.035) {
        float h = hash(vec2(id, fk + 13.0));
        vec3 c;
        if (h < 0.17) c = vec3(1.0, 0.08, 0.42);                     // hot pink
        else if (h < 0.4) c = vec3(0.11, 0.75, 0.47);               // mint
        else if (h < 0.52) c = vec3(0.88, 0.85, 0.02);              // acid yellow
        else if (h < 0.74) {                                        // newspaper with text
          float row = floor(fc.y / 7.0);
          float word = floor((fc.x + hash(vec2(row, id)) * 60.0) / (14.0 + 18.0 * hash(vec2(row, id + 1.0))));
          float txt = step(2.0, mod(fc.y, 7.0)) * step(mod(fc.y, 7.0), 5.0)
                    * step(0.25, hash(vec2(word, row))) * step(0.3, fract(fc.x / 4.3)) * step(0.35, hash(floor(fc / 3.0)));
          c = mix(vec3(0.78, 0.74, 0.62), vec3(0.06), txt * 0.85);
        } else if (h < 0.88) {                                      // black with white halftone
          float dm = 1.0 - smoothstep(0.18, 0.26, length(fract(mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / 7.0) - 0.5));
          c = mix(vec3(0.01), vec3(0.85), dm * 0.8);
        } else {                                                    // pink halftone
          float dm = 1.0 - smoothstep(0.25, 0.33, length(fract(fc / 6.0) - 0.5));
          c = mix(vec3(0.35, 0.02, 0.18), vec3(1.0, 0.25, 0.6), dm);
        }
        c *= 0.62;                                                  // keep it behind the subject
        // ink outline, then a ragged white torn edge on the inside
        float edgeIn = 1.0 - smoothstep(0.0, 0.03 + vnoise(vec2(br0 * 40.0, id + fk)) * 0.03, m);
        vec3 layer = mix(c, fib * vec3(0.85, 0.82, 0.74), edgeIn * step(0.0, m) * 0.9);
        layer = mix(layer, vec3(0.005), step(m, 0.0));
        bg = layer;
      }
    }
    // stars and scratchy marks dropped on top
    vec2 sg = fc / 90.0;
    vec2 sid = floor(sg);
    vec2 sp = fract(sg) - 0.5 - (vec2(hash(sid + 2.0), hash(sid + 4.0)) - 0.5) * 0.5;
    float sa = atan(sp.y, sp.x) + hash(sid) * 6.28;
    float sr = length(sp);
    float star = step(0.82, hash(sid + 9.0)) * (1.0 - smoothstep(0.0, 0.015, sr - (0.06 + 0.07 * pow(abs(cos(sa * 2.5)), 6.0))));
    bg = mix(bg, hash(sid + 1.0) < 0.5 ? vec3(0.8, 0.85, 0.85) : vec3(1.0, 0.1, 0.45), star * 0.8);
    // lit things (moons, orbits, the Sun's corona) stay visible on top of the poster
    float keep = smoothstep(0.08, 0.3, Lc);
    col = mix(col, mix(bg, col, keep), P * (1.0 - prot));

    // ---- the framed body: one paper stock, printed in a single hue (the chapter accent) ----
    if (hasF > 0.5) {
      float Lo = Lc;
      vec3 inkA = uAccent * 0.04 + vec3(0.004, 0.003, 0.006);
      vec3 liteA = mix(uAccent, paperT, 0.42);
      float tone = smoothstep(0.012, 0.7, Lo);
      vec2 gq2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / 6.0;
      float midT = tone * (1.0 - tone) * 4.0;
      float hd = 1.0 - smoothstep(0.22, 0.34, length(fract(gq2) - 0.5));
      vec3 mono = mix(inkA, liteA, tone) * (1.0 - hd * midT * 0.32) * fib;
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
      float coreT = hasF * (1.0 - smoothstep(0.985, 1.0, fdT));
      float objMask = max(coreT, prot * smoothstep(0.03, 0.09, baseL) * (1.0 - step(1.0, fdT)));
      objMask = max(objMask, inRings * smoothstep(0.03, 0.09, baseL));
      col = mix(col, obj, P * objMask);

      // torn by hand: lopsided white rim (wide on one side), fibres, and a cast shadow
      float notRing = 1.0 - smoothstep(0.05, 0.12, baseL);
      float rim = smoothstep(0.995, 1.004, fdT) * (1.0 - smoothstep(1.0 + rimW, 1.0 + rimW + 0.006, fdT));
      float fdS = length(rq - vec2(0.025, -0.035)) / outline;
      float shadow = (1.0 - smoothstep(1.0 + rimW, 1.0 + rimW + 0.05, fdS)) * step(1.0 + rimW, fdT);
      col *= 1.0 - shadow * 0.7 * P * notRing;
      vec3 paperEdge = fib * mix(vec3(0.97, 0.95, 0.9), vec3(0.85, 0.8, 0.7), tearHi * 0.6);
      col = mix(col, paperEdge, rim * P * notRing);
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
