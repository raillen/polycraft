import { decorationDefaults, normalizeDecoration } from './mushroom-decoration';
import type { MushroomDecoration } from './mushroom-decoration';
import { normalizeCapFinish } from './mushroom-palettes';
import type { CapFinish } from './mushroom-palettes';

// A distinct recipe nested inside the legacy building envelope; old recipes
// never acquire mushroom-specific fields.
export type MushroomDetail = 'compact' | 'standard' | 'high';
export const mushroomDetailSettings = {
  compact: { radial: 32, opening: 8, rows: 4, trimRows: 3, gillSteps: 4, gillSides: 3 },
  standard: { radial: 48, opening: 12, rows: 10, trimRows: 10, gillSteps: 8, gillSides: 4 },
  high: { radial: 72, opening: 18, rows: 14, trimRows: 12, gillSteps: 12, gillSides: 6 },
} as const;
export interface MushroomHouseParameters {
  detail?: MushroomDetail;
  stemRadius: number;
  stemHeight: number;
  capOverhang: number;
  capHeight: number;
  capProfile: 'rounded' | 'umbrella' | 'bell' | 'conical';
  widthScale?: number;
  depthScale?: number;
  bendX?: number;
  bendZ?: number;
  twist?: number;
  spotDensity?: number;
  gillCount?: number;
  windowCount: number;
  capSpots: boolean;
  capFinish?: CapFinish;
  capAsymmetry?: number;
  chimney?: boolean;
  lanterns: boolean;
  seed: number;
  decoration?: MushroomDecoration;
}

export const capAsymmetryRange = { min: 0, max: 0.22, step: 0.01, defaultValue: 0.12 } as const;

export const mushroomDefaults: Readonly<MushroomHouseParameters> = {
  detail: 'standard', stemRadius: 2.05, stemHeight: 3.35, capOverhang: 1.28, capHeight: 1.85,
  capProfile: 'rounded', windowCount: 3, capSpots: true, lanterns: true, seed: 42,
  capAsymmetry: capAsymmetryRange.defaultValue, chimney: true, capFinish: 'natural',
  widthScale: 1,
  depthScale: 1,
  bendX: 0,
  bendZ: 0,
  twist: 0,
  spotDensity: 15,
  gillCount: 32,
  decoration: { ...decorationDefaults },
};

export const mushroomRanges = {
  stemRadius: { min: 1.55, max: 5, step: 0.05 },
  stemHeight: { min: 2.7, max: 7, step: 0.05 },
  capOverhang: { min: 0.8, max: 3.5, step: 0.05 },
  capHeight: { min: 1, max: 4.5, step: 0.05 },
  windowCount: { min: 2, max: 6, step: 1 },
  seed: { min: 0, max: 999999, step: 1 },
  widthScale: { min: 0.75, max: 2, step: 0.05 },
  depthScale: { min: 0.75, max: 2, step: 0.05 },
  bendX: { min: -0.25, max: 0.25, step: 0.05 },
  bendZ: { min: -0.25, max: 0.25, step: 0.05 },
  twist: { min: -6, max: 6, step: 1 },
  spotDensity: { min: 0, max: 40, step: 1 },
  gillCount: { min: 12, max: 64, step: 4 },
} as const;

export function normalizeMushroom(parameters: MushroomHouseParameters): MushroomHouseParameters {
  function number(key: keyof typeof mushroomRanges) {
    const { min, max } = mushroomRanges[key];
    const value = parameters[key];
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : (mushroomDefaults[key] ?? min);
  }
  return {
    detail: parameters.detail === 'compact' || parameters.detail === 'high' ? parameters.detail : 'standard',
    stemRadius: number('stemRadius'), stemHeight: number('stemHeight'),
    capOverhang: number('capOverhang'), capHeight: number('capHeight'),
    capProfile: parameters.capProfile === 'umbrella' || parameters.capProfile === 'bell' || parameters.capProfile === 'conical' ? parameters.capProfile : 'rounded',
    widthScale: number('widthScale'),
    depthScale: number('depthScale'),
    bendX: number('bendX'),
    bendZ: number('bendZ'),
    twist: number('twist'),
    spotDensity: Math.round(number('spotDensity')),
    gillCount: Math.round(number('gillCount')),
    windowCount: Math.round(number('windowCount')), seed: Math.round(number('seed')),
    capSpots: parameters.capSpots === true, lanterns: parameters.lanterns === true,
    capAsymmetry: Number.isFinite(parameters.capAsymmetry) ? Math.min(capAsymmetryRange.max, Math.max(capAsymmetryRange.min, parameters.capAsymmetry ?? capAsymmetryRange.defaultValue)) : capAsymmetryRange.defaultValue,
    chimney: parameters.chimney ?? true,
    decoration: normalizeDecoration(parameters.decoration),
    capFinish: normalizeCapFinish(parameters.capFinish),
  };
}

export function randomizeMushroom(parameters: MushroomHouseParameters, random: () => number) {
  function sample(key: keyof typeof mushroomRanges) {
    const { min, max, step } = mushroomRanges[key];
    return Math.min(max, Math.max(min, Math.round((min + random() * (max - min)) / step) * step));
  }
  // Keep random silhouettes coherent; explicit width/depth controls retain their full ranges.
  const sharedScale = 0.9 + random() * 0.55;
  const subtleBend = () => Math.round((random() * 0.2 - 0.1) * 20) / 20;
  return normalizeMushroom({
    ...parameters, stemRadius: sample('stemRadius'), stemHeight: sample('stemHeight'),
    capOverhang: sample('capOverhang'), capHeight: sample('capHeight'),
    capProfile: (['rounded', 'umbrella', 'bell', 'conical'] as const)[Math.min(3, Math.floor(random() * 4))] ?? 'rounded',
    windowCount: sample('windowCount'), seed: sample('seed'),
    capSpots: random() > 0.15, lanterns: random() > 0.2,
    capAsymmetry: Math.round(random() * 12) / 100, chimney: random() > 0.2,
    widthScale: Math.round(sharedScale * 20) / 20,
    depthScale: Math.round((sharedScale + (random() - 0.5) * 0.2) * 20) / 20,
    bendX: subtleBend(),
    bendZ: subtleBend(),
    twist: Math.round(random() * 6 - 3),
    spotDensity: sample('spotDensity'),
    gillCount: sample('gillCount'),
  });
}

// Mulberry32: decor is deterministic and independent of the viewport.
export function createMushroomRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
