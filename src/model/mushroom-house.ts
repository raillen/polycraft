// A distinct recipe nested inside the legacy building envelope; old recipes
// never acquire mushroom-specific fields.
export interface MushroomHouseParameters {
  stemRadius: number;
  stemHeight: number;
  capOverhang: number;
  capHeight: number;
  capProfile: 'rounded' | 'umbrella';
  windowCount: number;
  capSpots: boolean;
  capAsymmetry?: number;
  chimney?: boolean;
  lanterns: boolean;
  seed: number;
}

export const mushroomDefaults: Readonly<MushroomHouseParameters> = {
  stemRadius: 2.05, stemHeight: 3.35, capOverhang: 1.28, capHeight: 1.85,
  capProfile: 'rounded', windowCount: 3, capSpots: true, lanterns: true, seed: 42,
  capAsymmetry: 0.32, chimney: true,
};

export const mushroomRanges = {
  stemRadius: { min: 1.55, max: 3.1, step: 0.05 },
  stemHeight: { min: 2.7, max: 4.6, step: 0.05 },
  capOverhang: { min: 0.8, max: 2.0, step: 0.05 },
  capHeight: { min: 1, max: 2.8, step: 0.05 },
  windowCount: { min: 2, max: 4, step: 1 },
  seed: { min: 0, max: 999999, step: 1 },
} as const;

export function normalizeMushroom(parameters: MushroomHouseParameters): MushroomHouseParameters {
  function number(key: keyof typeof mushroomRanges) {
    const { min, max } = mushroomRanges[key];
    const value = parameters[key];
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : mushroomDefaults[key];
  }
  return {
    stemRadius: number('stemRadius'), stemHeight: number('stemHeight'),
    capOverhang: number('capOverhang'), capHeight: number('capHeight'),
    capProfile: parameters.capProfile === 'umbrella' ? 'umbrella' : 'rounded',
    windowCount: Math.round(number('windowCount')), seed: Math.round(number('seed')),
    capSpots: parameters.capSpots === true, lanterns: parameters.lanterns === true,
    capAsymmetry: Number.isFinite(parameters.capAsymmetry) ? Math.min(0.7, Math.max(0, parameters.capAsymmetry ?? 0.32)) : 0.32,
    chimney: parameters.chimney ?? true,
  };
}

export function randomizeMushroom(parameters: MushroomHouseParameters, random: () => number) {
  function sample(key: keyof typeof mushroomRanges) {
    const { min, max, step } = mushroomRanges[key];
    return Math.min(max, Math.max(min, Math.round((min + random() * (max - min)) / step) * step));
  }
  return normalizeMushroom({
    ...parameters, stemRadius: sample('stemRadius'), stemHeight: sample('stemHeight'),
    capOverhang: sample('capOverhang'), capHeight: sample('capHeight'),
    capProfile: random() > 0.5 ? 'umbrella' : 'rounded',
    windowCount: sample('windowCount'), seed: sample('seed'),
    capSpots: random() > 0.15, lanterns: random() > 0.2,
    capAsymmetry: Math.round(random() * 14) / 20, chimney: random() > 0.2,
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
