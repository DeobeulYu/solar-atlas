/**
 * Paint recipes for every body's procedural surface. Each recipe is plain data so the
 * bake worker can receive it via postMessage.
 */
export type RecipeType = 'rocky' | 'gas' | 'ice' | 'venus' | 'clouds' | 'sun';

export interface Recipe {
  type: RecipeType;
  /** palette, dark → light (hex) */
  palette: string[];
  /** noise frequency */
  scale: number;
  /** posterize steps (fewer = flatter, more comic) */
  steps: number;
  seed: number;
  /** gas/ice: number of latitude bands & turbulence */
  bands?: number;
  turbulence?: number;
  /** rocky: random crater count */
  craters?: number;
  /** extra colour for features (maria, storms …) */
  featureDark?: string;
  featureLight?: string;
  /** icy moons: draw crack lines */
  cracks?: string;
  /** polar caps colour (lat beyond capLat) */
  cap?: { color: string; lat: number };
}

export const RECIPES: Record<string, Recipe> = {
  mercury: { type: 'rocky', palette: ['#3d3833', '#5e5750', '#827a70', '#a59c90', '#c4bcb0'], scale: 3.2, steps: 5, seed: 11, craters: 260, featureDark: '#4a443d', featureLight: '#d8d0c2' },
  venus: { type: 'venus', palette: ['#9a6b2c', '#c4914a', '#ddb36a', '#ecd193', '#f6e7bd'], scale: 2.2, steps: 5, seed: 21, featureDark: '#8a5a24', featureLight: '#f2dc9e' },
  moon: { type: 'rocky', palette: ['#5a5853', '#77746d', '#96938b', '#b4b1a8', '#d1cec5'], scale: 3, steps: 5, seed: 31, craters: 300, featureDark: '#3f3d3b', featureLight: '#e9e6dc' },
  mars: { type: 'rocky', palette: ['#5e2414', '#8c3a1d', '#b35629', '#cd7a42', '#e2a16a'], scale: 2.6, steps: 5, seed: 41, craters: 90, featureDark: '#4a1d12', featureLight: '#f0c08a', cap: { color: '#f4efe6', lat: 999 } },
  phobos: { type: 'rocky', palette: ['#3b322c', '#584b41', '#736356', '#8e7c6c'], scale: 4, steps: 4, seed: 51, craters: 60, featureDark: '#2b241f', featureLight: '#a39080' },
  deimos: { type: 'rocky', palette: ['#4a4036', '#675a4c', '#857563', '#a29079'], scale: 4, steps: 4, seed: 52, craters: 40, featureDark: '#3a3129', featureLight: '#b8a68f' },
  ceres: { type: 'rocky', palette: ['#3c3c3d', '#555657', '#6f7071', '#8a8b8c'], scale: 3, steps: 4, seed: 61, craters: 160, featureDark: '#2c2c2d', featureLight: '#f4f6f8' },
  jupiter: { type: 'gas', palette: ['#6e4a33', '#a0714d', '#c99f75', '#e2c7a2', '#f2e6d0', '#b6603e'], scale: 2.0, steps: 6, seed: 71, bands: 15, turbulence: 0.55, featureDark: '#b5462c', featureLight: '#f3ece0' },
  io: { type: 'rocky', palette: ['#8c6a1c', '#c3a032', '#e3cb55', '#f2e38c', '#f8f2c6'], scale: 3.5, steps: 5, seed: 81, craters: 0, featureDark: '#3a1f10', featureLight: '#e06a2a' },
  europa: { type: 'ice', palette: ['#a08a72', '#c2ae95', '#dccbb4', '#eee2cf', '#f8f2e6'], scale: 3, steps: 5, seed: 91, bands: 0, turbulence: 0.2, cracks: '#8a4a2e', featureDark: '#7a4a33', featureLight: '#ffffff' },
  ganymede: { type: 'rocky', palette: ['#4b4038', '#6b5e53', '#8c7f73', '#b0a597', '#d0c8bc'], scale: 2.6, steps: 5, seed: 101, craters: 140, featureDark: '#3c322b', featureLight: '#e6dfd4' },
  callisto: { type: 'rocky', palette: ['#2e2823', '#433a33', '#5a4f46', '#746759', '#9a8d7c'], scale: 3.4, steps: 4, seed: 111, craters: 360, featureDark: '#231e1a', featureLight: '#d9d0c2' },
  saturn: { type: 'gas', palette: ['#8f7650', '#b59b6c', '#cfb886', '#e3d1a3', '#f1e5c4'], scale: 1.8, steps: 6, seed: 121, bands: 18, turbulence: 0.25, featureDark: '#7f6a48', featureLight: '#f6ecd0' },
  titan: { type: 'ice', palette: ['#8a5a1f', '#b07a2e', '#cf9a45', '#e2b766', '#efcf8c'], scale: 2.2, steps: 4, seed: 131, bands: 3, turbulence: 0.3, featureDark: '#3e2a17', featureLight: '#f2d79c' },
  enceladus: { type: 'ice', palette: ['#c7d3da', '#dbe5ea', '#ebf2f5', '#f7fbfc', '#ffffff'], scale: 3, steps: 4, seed: 141, bands: 0, turbulence: 0.2, cracks: '#6da9c7', featureDark: '#5e9ab9', featureLight: '#ffffff' },
  uranus: { type: 'ice', palette: ['#5fb7c1', '#76cbd3', '#8fdbe0', '#a8e7ea', '#c4f1f2'], scale: 1.6, steps: 5, seed: 151, bands: 6, turbulence: 0.12, featureDark: '#4ea2ad', featureLight: '#dff8f8' },
  miranda: { type: 'rocky', palette: ['#6f6c69', '#8d8a86', '#aaa7a3', '#c8c5c0'], scale: 3.6, steps: 4, seed: 161, craters: 60, featureDark: '#4d4a47', featureLight: '#e2dfda' },
  titania: { type: 'rocky', palette: ['#5f574f', '#7b7269', '#978d83', '#b3a99e'], scale: 3.2, steps: 4, seed: 171, craters: 120, featureDark: '#3f3934', featureLight: '#d4cbc0' },
  neptune: { type: 'ice', palette: ['#1b2f8f', '#2643b5', '#3359d1', '#4a74e4', '#7aa0f0'], scale: 1.8, steps: 5, seed: 181, bands: 8, turbulence: 0.35, featureDark: '#0e1a55', featureLight: '#eef3ff' },
  triton: { type: 'ice', palette: ['#9c8a86', '#b8a7a2', '#d0c2bc', '#e3d8d2', '#f2ebe7'], scale: 3, steps: 5, seed: 191, bands: 0, turbulence: 0.2, featureDark: '#7a6460', featureLight: '#f6d9d4' },
  pluto: { type: 'rocky', palette: ['#5b3a28', '#86603f', '#b08d68', '#d3b896', '#eadbc4'], scale: 2.4, steps: 5, seed: 201, craters: 50, featureDark: '#4a2418', featureLight: '#f6ecdc' },
  charon: { type: 'rocky', palette: ['#4f4b48', '#6c6763', '#8a847f', '#a8a19b'], scale: 3, steps: 4, seed: 211, craters: 80, featureDark: '#6b2a1c', featureLight: '#c9c2bb' },
  haumea: { type: 'ice', palette: ['#b9bec6', '#cfd3da', '#e1e4e9', '#f1f3f6'], scale: 3, steps: 4, seed: 221, bands: 0, turbulence: 0.2, featureDark: '#8a2f3a', featureLight: '#ffffff' },
  makemake: { type: 'rocky', palette: ['#7a3f25', '#a35a35', '#c27b50', '#d9a077'], scale: 2.6, steps: 4, seed: 231, craters: 20, featureDark: '#5a2c1a', featureLight: '#e8c2a0' },
  eris: { type: 'ice', palette: ['#c9c3bd', '#dbd6d1', '#ebe7e3', '#f7f5f3'], scale: 3, steps: 4, seed: 241, bands: 0, turbulence: 0.2, featureDark: '#9d948c', featureLight: '#ffffff' },
  halley: { type: 'rocky', palette: ['#1e1b19', '#2e2926', '#3f3934', '#544c45'], scale: 4, steps: 4, seed: 251, craters: 12, featureDark: '#141210', featureLight: '#6d6359' },
  earthClouds: { type: 'clouds', palette: ['#ffffff'], scale: 3.2, steps: 3, seed: 261 },
  venusClouds: { type: 'clouds', palette: ['#f6e3b0'], scale: 2.2, steps: 3, seed: 271 },
};
