import { SIMPLEX_3D } from './noise';

export const starVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
uniform float uTwinkle;
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float speed = 0.25 + fract(aPhase * 13.17) * 0.6;
  float tw = 0.7 + 0.3 * sin(uTime * speed + aPhase * 6.2831);
  float k = mix(1.0, tw, uTwinkle);
  gl_PointSize = aSize * uPixelRatio * (0.85 + 0.15 * k);
  vColor = aColor;
  vAlpha = k * uOpacity;
}
`;

export const starFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float core = smoothstep(0.5, 0.0, d);
  float a = core * core * vAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** Very faint galactic band + nebular dust. Kept dim: the page is deep black. */
export const skyFragment = /* glsl */ `
uniform float uIntensity;
uniform float uStyle;
varying vec3 vDir;
${SIMPLEX_3D}
void main(){
  vec3 d = normalize(vDir);
  // galactic plane tilted ~60°
  vec3 gN = normalize(vec3(0.0, 0.87, 0.5));
  float b = dot(d, gN);
  float band = exp(-b * b * 22.0);
  float n = fbm(d * 3.5) * 0.5 + 0.5;
  float dust = smoothstep(0.35, 0.8, fbm(d * 7.0 + 3.0) * 0.5 + 0.5);
  float glow = band * (0.35 + 0.65 * n) * (1.0 - 0.6 * dust);
  float neb = smoothstep(0.55, 0.95, fbm(d * 2.0 + 11.0) * 0.5 + 0.5);
  vec3 col = vec3(0.55, 0.6, 0.85) * glow * 0.05 + vec3(0.45, 0.18, 0.35) * neb * 0.012;

  // Multiverse sky: painted nebula in flat, posterised bands (indigo → magenta → teal)
  float n1 = fbm(d * 1.6 + 4.0) * 0.5 + 0.5;
  float n2 = fbm(d * 3.1 - 2.0) * 0.5 + 0.5;
  float swirl = fbm(d * 2.2 + vec3(n1 * 2.0, n2 * 1.5, 0.0)) * 0.5 + 0.5;
  float q = floor(swirl * 5.0) / 5.0;
  vec3 indigo = vec3(0.03, 0.022, 0.07);
  vec3 magenta = vec3(0.12, 0.025, 0.10);
  vec3 teal = vec3(0.015, 0.06, 0.075);
  vec3 painted = mix(indigo, magenta, smoothstep(0.45, 0.8, q) * band * 1.4);
  painted = mix(painted, teal, smoothstep(0.5, 0.95, n2) * (1.0 - band) * 0.55);
  painted += vec3(0.5, 0.55, 0.9) * glow * 0.06;
  // kept dim so the planets stay the star of the show
  col = mix(col, painted * 0.55, uStyle);
  gl_FragColor = vec4(col * uIntensity, 1.0);
}
`;
