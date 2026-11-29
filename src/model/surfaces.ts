export const surfaceTextureKeys = [
  'stucco', 'brick', 'concrete', 'wood', 'roof', 'pavement', 'grass', 'solar', 'metal', 'soil', 'foliage',
] as const;

export type SurfaceTextureKey = (typeof surfaceTextureKeys)[number];
export type MaterialTextureKey = 'none' | SurfaceTextureKey;

export interface SurfaceDefinition {
  seed: number;
  colorAmplitude: number;
  bumpAmplitude: number;
  grainWidth: number;
  grainHeight: number;
  roughness: number;
  metalness: number;
  reliefStrength: number;
}

export const surfaceDefinitions: Record<SurfaceTextureKey, SurfaceDefinition> = {
  stucco: { seed: 101, colorAmplitude: 12, bumpAmplitude: 32, grainWidth: 128, grainHeight: 128, roughness: 0.86, metalness: 0, reliefStrength: 1 },
  brick: { seed: 202, colorAmplitude: 13, bumpAmplitude: 22, grainWidth: 96, grainHeight: 96, roughness: 0.87, metalness: 0, reliefStrength: 1 },
  concrete: { seed: 303, colorAmplitude: 10, bumpAmplitude: 20, grainWidth: 64, grainHeight: 64, roughness: 0.78, metalness: 0, reliefStrength: 1 },
  wood: { seed: 404, colorAmplitude: 17, bumpAmplitude: 19, grainWidth: 128, grainHeight: 8, roughness: 0.68, metalness: 0, reliefStrength: 1 },
  roof: { seed: 505, colorAmplitude: 11, bumpAmplitude: 18, grainWidth: 96, grainHeight: 96, roughness: 0.77, metalness: 0, reliefStrength: 1 },
  pavement: { seed: 606, colorAmplitude: 12, bumpAmplitude: 24, grainWidth: 96, grainHeight: 96, roughness: 0.83, metalness: 0, reliefStrength: 1 },
  grass: { seed: 707, colorAmplitude: 23, bumpAmplitude: 33, grainWidth: 128, grainHeight: 64, roughness: 0.91, metalness: 0, reliefStrength: 1 },
  solar: { seed: 808, colorAmplitude: 5, bumpAmplitude: 3, grainWidth: 32, grainHeight: 32, roughness: 0.23, metalness: 0.45, reliefStrength: 0.15 },
  metal: { seed: 909, colorAmplitude: 7, bumpAmplitude: 8, grainWidth: 128, grainHeight: 4, roughness: 0.36, metalness: 0.92, reliefStrength: 0.55 },
  soil: { seed: 1010, colorAmplitude: 18, bumpAmplitude: 38, grainWidth: 64, grainHeight: 64, roughness: 0.96, metalness: 0, reliefStrength: 1.2 },
  foliage: { seed: 1111, colorAmplitude: 20, bumpAmplitude: 28, grainWidth: 64, grainHeight: 32, roughness: 0.88, metalness: 0, reliefStrength: 0.9 },
};
