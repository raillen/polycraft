import { BufferGeometry, Float32BufferAttribute, MathUtils, Vector3 } from 'three';
import { hashSeed } from '../core/seed';
import type { ArchitectureOptions } from '../model/architecture';

export type WeatheringLevel = ArchitectureOptions['facadeWear'];
export type WeatheringSurface = 'wall' | 'door' | 'window' | 'component';

export interface WeatheringPlan {
  level: Exclude<WeatheringLevel, 'clean'>;
  intensity: number;
  mossAmount: number;
  seed: number;
  surface: WeatheringSurface;
}

export function createWeatheringPlan(
  level: ArchitectureOptions['facadeWear'],
  intensity: number,
  mossAmount: number,
  seed: number,
  surface: WeatheringSurface,
): WeatheringPlan | undefined {
  if (level === 'clean') return undefined;
  const safeIntensity = MathUtils.clamp(intensity, 0, 1.5);
  const safeMossAmount = MathUtils.clamp(mossAmount, 0, 1);
  if (safeIntensity <= 0 && safeMossAmount <= 0) return undefined;
  return {
    level,
    intensity: safeIntensity,
    mossAmount: safeMossAmount,
    seed: hashSeed(`${surface}:${seed}`),
    surface,
  };
}

export function applyWeatheringColors(geometry: BufferGeometry, plan: WeatheringPlan) {
  const positions = geometry.getAttribute('position');
  if (!positions || positions.count === 0) return;
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  if (!bounds) return;

  const size = bounds.getSize(new Vector3());
  const spanX = Math.max(size.x, 0.001);
  const spanY = Math.max(size.y, 0.001);
  const spanZ = Math.max(size.z, 0.001);
  const strength = (plan.level === 'light' ? 0.58 : 1) * plan.intensity;
  const mossStrength = plan.mossAmount;
  const colors = new Float32Array(positions.count * 3);

  for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex++) {
    const coordinateX = (positions.getX(vertexIndex) - bounds.min.x) / spanX;
    const coordinateY = (positions.getY(vertexIndex) - bounds.min.y) / spanY;
    const coordinateZ = (positions.getZ(vertexIndex) - bounds.min.z) / spanZ;
    const ground = Math.pow(1 - coordinateY, 2.2);
    const broadNoise = valueNoise(coordinateX * 3.4, coordinateZ * 3.4 + coordinateY * 0.8, plan.seed);
    const fineNoise = valueNoise(coordinateX * 18.5, coordinateZ * 18.5 + coordinateY * 6.2, plan.seed + 31);
    const streakNoise = valueNoise(coordinateX * 10.5 + 4.7, coordinateY * 1.35, plan.seed + 73);
    const edge = Math.pow(Math.abs(coordinateX - 0.5) * 2, 3) + Math.pow(Math.abs(coordinateZ - 0.5) * 2, 3);
    const grime = MathUtils.clamp(
      ground * (0.2 + broadNoise * 0.52) + Math.pow(streakNoise, 3) * (0.12 + ground * 0.42) + edge * ground * 0.08,
      0,
      1,
    );
    const chips = MathUtils.smoothstep(fineNoise, 0.74, 0.93) * (0.25 + ground * 0.75);
    const moss = MathUtils.smoothstep(broadNoise + ground * 0.24, 0.5, 0.79)
      * Math.pow(ground, 1.35) * mossStrength;

    const darkness = 1 - grime * strength * 0.48;
    const color = [
      darkness,
      darkness * 0.97,
      darkness * 0.91,
    ];
    mixColor(color, [0.46, 0.42, 0.34], grime * strength * 0.38);
    mixColor(color, [0.72, 0.68, 0.6], chips * strength * 0.42);
    mixColor(color, [0.5, 0.64, 0.28], moss * 0.88);
    colors[vertexIndex * 3] = color[0]!;
    colors[vertexIndex * 3 + 1] = color[1]!;
    colors[vertexIndex * 3 + 2] = color[2]!;
  }

  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

function mixColor(color: number[], target: readonly number[], amount: number) {
  const strength = MathUtils.clamp(amount, 0, 1);
  for (let channel = 0; channel < 3; channel++) {
    color[channel] = MathUtils.lerp(color[channel]!, target[channel]!, strength);
  }
}

function valueNoise(coordinateX: number, coordinateY: number, seed: number) {
  const baseX = Math.floor(coordinateX);
  const baseY = Math.floor(coordinateY);
  const fractionX = smoothFraction(coordinateX - baseX);
  const fractionY = smoothFraction(coordinateY - baseY);
  const top = MathUtils.lerp(hash(baseX, baseY, seed), hash(baseX + 1, baseY, seed), fractionX);
  const bottom = MathUtils.lerp(hash(baseX, baseY + 1, seed), hash(baseX + 1, baseY + 1, seed), fractionX);
  return MathUtils.lerp(top, bottom, fractionY);
}

function smoothFraction(value: number) {
  return value * value * (3 - 2 * value);
}

function hash(coordinateX: number, coordinateY: number, seed: number) {
  let value = Math.imul(coordinateX, 374_761_393) + Math.imul(coordinateY, 668_265_263) + Math.imul(seed, 1_441_271_271);
  value = Math.imul(value ^ (value >>> 13), 1_274_126_177);
  return ((value ^ (value >>> 16)) >>> 0) / 4_294_967_295;
}
