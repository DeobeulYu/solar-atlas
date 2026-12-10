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
 */
const fragment = /* glsl */ `
uniform float uStyle;
uniform float uGlitch;
uniform float uStep;
uniform float uVel;
uniform vec3 uAccent;
uniform float uPx;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  float g = uGlitch;
  float S = uStyle;
  vec2 st = uv;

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

  // paper grain + inked frame vignette
  col += (hash(fc + uStep * 13.0) - 0.5) * 0.05 * S;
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
      ]),
    });
  }
  u(name: string): THREE.Uniform {
    return this.uniforms.get(name)!;
  }
}
