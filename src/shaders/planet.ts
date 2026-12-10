import { SIMPLEX_3D } from './noise';

/**
 * Planet surface: blends a realistic Lambert terminator with a comic / painterly cel ramp
 * (uToon): brushy terminator, violet-blue shadow tint, ink hatching on the night side,
 * a hard rim light and a toon specular blob on water.
 */
export const planetVertex = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vObj;
varying vec2 vUv;
void main(){
  vUv = uv;
  vObj = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const planetFragment = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uMask;
uniform float uHasMask;
uniform vec3 uSunPos;
uniform float uToon;
uniform vec3 uRim;
uniform float uRimStrength;
uniform float uHover;
uniform vec3 uShadowTint;
uniform float uCut;
uniform float uPx;
uniform float uBodyRadius;
uniform float uSelfLit;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vObj;
varying vec2 vUv;
${SIMPLEX_3D}
void main(){
  if (uCut > 0.001) {
    float a = atan(vObj.z, vObj.x);
    if (a > 0.0 && a < uCut) discard;
  }
  vec3 albedo = texture2D(uMap, vUv).rgb;
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(uSunPos - vPosW);
  vec3 V = normalize(cameraPosition - vPosW);
  float ndl = dot(N, L);

  // painterly terminator: brush-stroke noise breaks the shadow edge
  vec3 op = normalize(vObj);
  float brush = snoise(op * 7.0 + vec3(0.0, op.y * 14.0, 0.0)) * 0.11 + snoise(op * 23.0) * 0.04;
  float d = ndl + brush * uToon;
  float aa = fwidth(d) * 1.5;
  float toon = smoothstep(-0.04 - aa, -0.04 + aa, d) * 0.5 + smoothstep(0.32 - aa, 0.32 + aa, d) * 0.5;
  float real = smoothstep(-0.08, 0.35, ndl) * (0.25 + 0.75 * max(ndl, 0.0));
  float light = mix(real, toon, uToon);
  light = max(light, uSelfLit);

  vec3 shadowCol = albedo * mix(vec3(0.015), uShadowTint, uToon);
  vec3 col = mix(shadowCol, albedo * 1.12, light);

  // ink hatching across the night side
  float hatchLine = step(0.62, fract((gl_FragCoord.x + gl_FragCoord.y) / (5.0 * uPx)));
  float nightMask = (1.0 - smoothstep(-0.25, 0.05, d)) * uToon;
  col *= 1.0 - hatchLine * nightMask * 0.55;

  // water specular (toon blob)
  if (uHasMask > 0.5) {
    float water = texture2D(uMask, vUv).r;
    vec3 H = normalize(L + V);
    float sp = pow(max(dot(N, H), 0.0), 70.0) * water * step(0.0, ndl);
    float spToon = smoothstep(0.35, 0.4, sp);
    col += vec3(1.0, 0.97, 0.88) * mix(sp * 0.9, spToon * 0.85, uToon);
  }

  // rim light (accent on hover)
  float fr = 1.0 - max(dot(N, V), 0.0);
  float rimSoft = pow(fr, 3.0);
  float rimToon = smoothstep(0.62, 0.66, fr);
  float rimSide = 0.3 + 0.7 * smoothstep(-0.35, 0.4, ndl);
  col += uRim * mix(rimSoft, rimToon * 0.8, uToon) * rimSide * (uRimStrength + uHover * 1.4);

  gl_FragColor = vec4(col, 1.0);
}
`;

/** Thin atmosphere shell: Fresnel glow on the day side, quantised in comic mode. */
export const atmoFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSunPos;
uniform float uStrength;
uniform float uToon;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vObj;
varying vec2 vUv;
void main(){
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 L = normalize(uSunPos - vPosW);
  float fr = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  float day = smoothstep(-0.35, 0.45, dot(N, L));
  float a = fr * day * uStrength;
  float aToon = (step(0.18, a) * 0.55 + step(0.45, a) * 0.45) * uStrength;
  gl_FragColor = vec4(uColor * mix(a, aToon, uToon), 1.0);
}
`;

/** Cloud layer: alpha from the baked texture, lit with the same cel ramp. */
export const cloudFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uSunPos;
uniform float uToon;
uniform float uOpacity;
uniform float uCut;
uniform vec3 uShadowTint;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vObj;
varying vec2 vUv;
void main(){
  if (uCut > 0.001) {
    float an = atan(vObj.z, vObj.x);
    if (an > -0.05 && an < uCut + 0.05) discard;
  }
  vec4 c = texture2D(uMap, vUv);
  float ndl = dot(normalize(vNormalW), normalize(uSunPos - vPosW));
  float toon = step(-0.02, ndl) * 0.55 + step(0.3, ndl) * 0.45;
  float real = smoothstep(-0.1, 0.4, ndl);
  float light = mix(real, toon, uToon);
  vec3 col = mix(c.rgb * uShadowTint * 0.6, c.rgb, light);
  float a = c.a * uOpacity * mix(0.35 + 0.65 * light, 1.0, uToon * 0.6);
  gl_FragColor = vec4(col, a);
}
`;

/** Ring system with the planet's shadow and Cassini-style gaps. Works for Saturn and Uranus. */
export const ringVertex = /* glsl */ `
varying vec3 vPosW;
varying vec3 vLocal;
void main(){
  vLocal = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const ringFragment = /* glsl */ `
uniform vec3 uSunPos;
uniform vec3 uPlanetPos;
uniform float uPlanetR;
uniform float uInner;
uniform float uOuter;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uToon;
uniform float uStyle; // 0 = Saturn-like broad rings, 1 = Uranus-like narrow ringlets
varying vec3 vPosW;
varying vec3 vLocal;
float hash(float n){ return fract(sin(n) * 43758.5453); }
void main(){
  float r = length(vLocal.xy);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;
  float dens;
  vec3 col;
  if (uStyle < 0.5) {
    // C ring (faint) → B ring (dense) → Cassini division → A ring (+ Encke gap)
    float c = smoothstep(0.0, 0.05, t) * 0.35;
    float b = smoothstep(0.26, 0.29, t) * (1.0 - smoothstep(0.66, 0.68, t));
    float a = smoothstep(0.75, 0.77, t) * (1.0 - smoothstep(0.985, 1.0, t)) * (1.0 - step(0.935, t) * step(t, 0.945));
    float fine = 0.75 + 0.25 * sin(t * 220.0) * sin(t * 57.0 + 1.3);
    dens = max(c * step(t, 0.27), max(b * 0.95, a * 0.75)) * fine;
    col = mix(uColorA, uColorB, smoothstep(0.25, 0.7, t) + 0.15 * sin(t * 60.0));
  } else {
    float k = 0.0;
    for (int i = 0; i < 9; i++) {
      float rp = 0.1 + float(i) * 0.1 + hash(float(i)) * 0.03;
      float w = i == 8 ? 0.025 : 0.006;
      k = max(k, 1.0 - smoothstep(w * 0.5, w, abs(t - rp)));
    }
    dens = k * 0.8;
    col = uColorA;
  }
  if (dens < 0.02) discard;

  // planet shadow: does the ray toward the Sun hit the planet?
  vec3 L = normalize(uSunPos - vPosW);
  vec3 oc = vPosW - uPlanetPos;
  float bq = dot(oc, L);
  float cq = dot(oc, oc) - uPlanetR * uPlanetR;
  float h = bq * bq - cq;
  float shadow = (h > 0.0 && -bq - sqrt(h) > 0.0) ? 1.0 : 0.0;
  float lit = mix(1.0, 0.12, shadow);
  // posterized density for the comic look
  float dq = mix(dens, floor(dens * 4.0 + 0.5) / 4.0, uToon);
  gl_FragColor = vec4(col * lit, dq * 0.92);
}
`;

/** Flat cut faces of the cutaway wedge: concentric interior layers with ink boundaries. */
export const cutVertex = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vObj = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const cutFragment = /* glsl */ `
#define MAX_LAYERS 6
uniform float uTo[MAX_LAYERS];
uniform vec3 uCol[MAX_LAYERS];
uniform int uCount;
uniform vec3 uSunPos;
uniform float uToon;
uniform float uPx;
uniform float uHighlight; // index of layer to highlight, -1 none
uniform float uReveal;    // 0..1 animates layers outward
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  float r = length(vObj);
  if (r > 1.0) discard;
  vec3 col = uCol[0];
  float prev = 0.0;
  float edge = 1.0;
  float idx = 0.0;
  for (int i = 0; i < MAX_LAYERS; i++) {
    if (i >= uCount) break;
    if (r <= uTo[i] && r > prev) { col = uCol[i]; idx = float(i); }
    edge = min(edge, abs(r - uTo[i]));
    prev = uTo[i];
  }
  // radial heat glow toward the core
  col *= 0.75 + 0.45 * (1.0 - r);
  float lit = 0.55 + 0.45 * max(dot(normalize(vNormalW), normalize(uSunPos - vPosW)), 0.0);
  col *= mix(lit, 0.9, 0.5);
  // halftone dots in the outer half of each layer
  vec2 g = gl_FragCoord.xy / (5.0 * uPx);
  float dotm = smoothstep(0.32, 0.26, length(fract(g) - 0.5));
  col *= 1.0 - dotm * 0.12 * uToon;
  if (abs(idx - uHighlight) < 0.5) col = mix(col, vec3(1.0), 0.18 + 0.1 * sin(gl_FragCoord.y * 0.2));
  // ink boundaries
  float ink = 1.0 - smoothstep(0.004, 0.009, edge);
  col = mix(col, vec3(0.02, 0.02, 0.05), ink);
  if (r > uReveal) discard;
  gl_FragColor = vec4(col, 1.0);
}
`;
