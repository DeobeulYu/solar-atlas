import { SIMPLEX_3D } from './noise';

export const sunVertex = /* glsl */ `
varying vec3 vObjPos;
varying vec3 vNormalW;
varying vec3 vViewDirW;
void main(){
  vObjPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewDirW = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

/** Photosphere: domain-warped fbm convection, fine granulation, sunspots, limb darkening. HDR output for bloom. */
export const sunFragment = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
varying vec3 vObjPos;
varying vec3 vNormalW;
varying vec3 vViewDirW;
${SIMPLEX_3D}
void main(){
  vec3 p = normalize(vObjPos);
  float t = uTime * 0.035;
  vec3 q = p * 2.6 + vec3(t, -t * 0.6, t * 0.4);
  float warp = fbm(q);
  float big = fbm(p * 7.0 + warp * 1.6 + vec3(0.0, t * 1.5, 0.0));
  float gran = 1.0 - abs(snoise(p * 34.0 + warp * 2.5 + vec3(t * 4.0)));
  gran = pow(gran, 3.0);
  float n = 0.55 * warp + 0.4 * big + 0.35 * gran;

  // sunspots: rare dark patches in the mid latitudes
  float lat = abs(p.y);
  float spotMask = smoothstep(0.05, 0.2, lat) * smoothstep(0.6, 0.35, lat);
  float spots = smoothstep(0.42, 0.62, fbm(p * 3.2 + vec3(7.0, t * 0.25, 2.0))) * spotMask;

  float x = clamp(n * 0.55 + 0.55, 0.0, 1.0);
  vec3 deep  = vec3(0.60, 0.13, 0.01);
  vec3 mid   = vec3(1.00, 0.42, 0.05);
  vec3 hot   = vec3(1.00, 0.70, 0.28);
  vec3 white = vec3(1.15, 0.98, 0.70);
  vec3 col = mix(deep, mid, smoothstep(0.05, 0.45, x));
  col = mix(col, hot, smoothstep(0.45, 0.78, x));
  col = mix(col, white, smoothstep(0.78, 1.0, x));
  col *= 1.0 - spots * 0.8;

  float mu = clamp(dot(normalize(vNormalW), normalize(vViewDirW)), 0.0, 1.0);
  float limb = pow(mu, 0.5);
  col = mix(col * vec3(0.95, 0.45, 0.18), col, limb);
  col *= mix(0.45, 1.0, limb);

  gl_FragColor = vec4(col * uIntensity, 1.0);
}
`;

export const coronaVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** Camera-facing corona: soft halo + slowly writhing streamers. Additive. */
export const coronaFragment = /* glsl */ `
uniform float uTime;
uniform float uSunRatio;   // sun radius as fraction of plane half-size
uniform float uIntensity;
varying vec2 vUv;
${SIMPLEX_3D}
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float d = max(r - uSunRatio, 0.0) / (1.0 - uSunRatio);
  float halo = exp(-d * 9.0) * 0.55 + exp(-d * 30.0) * 1.1;
  float s = snoise(vec3(cos(a) * 2.2, sin(a) * 2.2, uTime * 0.04 - d * 1.2));
  float s2 = snoise(vec3(cos(a) * 6.0, sin(a) * 6.0, uTime * 0.07 - d * 2.5));
  float streak = pow(clamp(s * 0.5 + 0.5, 0.0, 1.0), 2.5) * 0.8 + pow(clamp(s2 * 0.5 + 0.5, 0.0, 1.0), 4.0) * 0.5;
  float rays = streak * exp(-d * 5.5) * 0.8;
  float edgeFade = smoothstep(1.0, 0.6, r);
  vec3 col = vec3(1.0, 0.50, 0.16) * halo + vec3(1.0, 0.68, 0.36) * rays;
  gl_FragColor = vec4(col * edgeFade * uIntensity, 1.0);
}
`;
