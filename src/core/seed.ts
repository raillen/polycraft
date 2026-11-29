export type RandomSource = () => number;

const unsignedSeedLimit = 0x1_0000_0000;

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) return 0;
  return (Math.trunc(seed) >>> 0) || 1;
}

export function createSeededRandom(seed: number): RandomSource {
  let currentSeed = normalizeSeed(seed);
  return () => {
    currentSeed = (Math.imul(currentSeed, 1_664_525) + 1_013_904_223) >>> 0;
    return currentSeed / unsignedSeedLimit;
  };
}

export interface SubSeeds {
  structure: number;
  facade: number;
  roof: number;
  props: number;
  wear: number;
}

// Streams independentes por subsistema: ajustar um não re-sorteia os demais.
export function deriveSubSeeds(seed: number): SubSeeds {
  const normalized = normalizeSeed(seed);
  return {
    structure: hashSeed(`${normalized}:structure`),
    facade: hashSeed(`${normalized}:facade`),
    roof: hashSeed(`${normalized}:roof`),
    props: hashSeed(`${normalized}:props`),
    wear: hashSeed(`${normalized}:wear`),
  };
}

export function hashSeed(value: string): number {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return normalizeSeed(hash);
}

export function sampleRange(random: RandomSource, minimum: number, maximum: number, step = 1): number {
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const first = Math.ceil(minimum / safeStep);
  const last = Math.floor(maximum / safeStep);
  if (last < first) return minimum;
  const offset = Math.min(last - first, Math.floor(random() * (last - first + 1)));
  return (first + offset) * safeStep;
}

export function chooseValue<Value>(random: RandomSource, values: readonly Value[]): Value {
  if (values.length === 0) throw new Error('Cannot choose from an empty collection.');
  return values[Math.min(values.length - 1, Math.floor(random() * values.length))]!;
}
