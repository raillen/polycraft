import type { WeatheringPlan } from '../building/weathering';

export interface WearFields {
  grime: Float32Array;
  moss: Float32Array;
  exposure: Float32Array;
  heightDelta: Float32Array;
}

export function createWearFields(size: number, plan: WeatheringPlan): WearFields {
  if (!Number.isInteger(size) || size < 2) throw new RangeError('Wear map size must be an integer of at least 2.');
  const strength = (plan.level === 'light' ? 0.58 : 1) * plan.intensity;
  const fields: WearFields = {
    grime: new Float32Array(size * size),
    moss: new Float32Array(size * size),
    exposure: new Float32Array(size * size),
    heightDelta: new Float32Array(size * size),
  };
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const index = row * size + column;
      const vertical = 1 - row / (size - 1);
      const broad = valueNoise(column / 9, row / 9, plan.seed);
      const fine = valueNoise(column / 2.5, row / 2.5, plan.seed + 31);
      const streak = Math.pow(valueNoise(column / 1.7, row / 13, plan.seed + 73), 3);
      const grime = Math.min(1, vertical * (0.2 + broad * 0.5) + streak * (0.12 + vertical * 0.35)) * strength;
      const moss = Math.max(0, broad + vertical * 0.24 - 0.48) * Math.pow(vertical, 1.3) * plan.mossAmount;
      const exposure = Math.max(0, fine - 0.72) * (0.3 + vertical * 0.7) * strength;
      fields.grime[index] = grime;
      fields.moss[index] = moss;
      fields.exposure[index] = exposure;
      fields.heightDelta[index] = (fine - 0.5) * 0.35 + grime * 0.18 - exposure * 0.28;
    }
  }
  return fields;
}

export function composeWornNormal(
  baseNormal: Uint8ClampedArray,
  width: number,
  height: number,
  fields: WearFields,
) {
  validatePixels(baseNormal, width, height);
  const output = new Uint8ClampedArray(baseNormal.length);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const index = row * width + column;
      const offset = index * 4;
      const left = fields.heightDelta[row * width + (column - 1 + width) % width]!;
      const right = fields.heightDelta[row * width + (column + 1) % width]!;
      const top = fields.heightDelta[((row - 1 + height) % height) * width + column]!;
      const bottom = fields.heightDelta[((row + 1) % height) * width + column]!;
      const normalX = (baseNormal[offset]! / 255 * 2 - 1) + (right - left) * 1.8;
      const normalY = (baseNormal[offset + 1]! / 255 * 2 - 1) + (bottom - top) * 1.8;
      const normalZ = baseNormal[offset + 2]! / 255 * 2 - 1;
      const inverseLength = 1 / Math.max(0.0001, Math.hypot(normalX, normalY, normalZ));
      output[offset] = encode(normalX * inverseLength * 0.5 + 0.5);
      output[offset + 1] = encode(normalY * inverseLength * 0.5 + 0.5);
      output[offset + 2] = encode(normalZ * inverseLength * 0.5 + 0.5);
      output[offset + 3] = 255;
    }
  }
  return output;
}

export function composeWornOrm(
  baseOrm: Uint8ClampedArray,
  width: number,
  height: number,
  fields: WearFields,
) {
  validatePixels(baseOrm, width, height);
  const output = new Uint8ClampedArray(baseOrm.length);
  for (let index = 0; index < width * height; index++) {
    const offset = index * 4;
    const grime = fields.grime[index]!;
    const moss = fields.moss[index]!;
    const exposure = fields.exposure[index]!;
    const cavity = Math.max(0, grime + moss - exposure * 0.4);
    output[offset] = encode(baseOrm[offset]! / 255 * (1 - cavity * 0.22));
    output[offset + 1] = encode(baseOrm[offset + 1]! / 255 + grime * 0.18 + moss * 0.22 - exposure * 0.2);
    output[offset + 2] = baseOrm[offset + 2]!;
    output[offset + 3] = 255;
  }
  return output;
}

function validatePixels(pixels: Uint8ClampedArray, width: number, height: number) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 || pixels.length !== width * height * 4) {
    throw new RangeError('Invalid wear map dimensions.');
  }
}

function encode(value: number) {
  return Math.round(Math.max(0, Math.min(1, value)) * 255);
}

function valueNoise(coordinateX: number, coordinateY: number, seed: number) {
  const baseX = Math.floor(coordinateX);
  const baseY = Math.floor(coordinateY);
  const fractionX = smoothFraction(coordinateX - baseX);
  const fractionY = smoothFraction(coordinateY - baseY);
  const top = lerp(hash(baseX, baseY, seed), hash(baseX + 1, baseY, seed), fractionX);
  const bottom = lerp(hash(baseX, baseY + 1, seed), hash(baseX + 1, baseY + 1, seed), fractionX);
  return lerp(top, bottom, fractionY);
}

function smoothFraction(value: number) {
  return value * value * (3 - 2 * value);
}

function lerp(first: number, second: number, amount: number) {
  return first + (second - first) * amount;
}

function hash(coordinateX: number, coordinateY: number, seed: number) {
  let value = Math.imul(coordinateX, 374_761_393) + Math.imul(coordinateY, 668_265_263) + Math.imul(seed, 1_441_271_271);
  value = Math.imul(value ^ (value >>> 13), 1_274_126_177);
  return ((value ^ (value >>> 16)) >>> 0) / 4_294_967_295;
}
