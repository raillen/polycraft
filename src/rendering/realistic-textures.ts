import * as Three from 'three';
import { requireDrawingContext } from './drawing-context';
import type { ProceduralTextures } from './textures';
import { deriveSurfaceMaps, surfaceRoughness } from './pbr-maps';

export type SurfaceTexture = Exclude<keyof ProceduralTextures, 'none'>;
type TexturePair = ProceduralTextures[SurfaceTexture];

export interface RealisticTextureSet {
  map: Three.CanvasTexture;
  normal: Three.CanvasTexture;
  orm: Three.CanvasTexture;
  height: Three.CanvasTexture;
}

export type RealisticTextures = Record<SurfaceTexture, RealisticTextureSet>;

interface SurfaceDetail {
  seed: number;
  colorAmplitude: number;
  bumpAmplitude: number;
  grainWidth: number;
  grainHeight: number;
}

const surfaceDetails = {
  stucco: { seed: 101, colorAmplitude: 12, bumpAmplitude: 32, grainWidth: 128, grainHeight: 128 },
  brick: { seed: 202, colorAmplitude: 13, bumpAmplitude: 22, grainWidth: 96, grainHeight: 96 },
  concrete: { seed: 303, colorAmplitude: 10, bumpAmplitude: 20, grainWidth: 64, grainHeight: 64 },
  wood: { seed: 404, colorAmplitude: 17, bumpAmplitude: 19, grainWidth: 128, grainHeight: 8 },
  roof: { seed: 505, colorAmplitude: 11, bumpAmplitude: 18, grainWidth: 96, grainHeight: 96 },
  pavement: { seed: 606, colorAmplitude: 12, bumpAmplitude: 24, grainWidth: 96, grainHeight: 96 },
  grass: { seed: 707, colorAmplitude: 23, bumpAmplitude: 33, grainWidth: 128, grainHeight: 64 },
  solar: { seed: 808, colorAmplitude: 5, bumpAmplitude: 3, grainWidth: 32, grainHeight: 32 },
  fungalCap: { seed: 901, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalVelvet: { seed: 902, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalWeathered: { seed: 903, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalStem: { seed: 904, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalGill: { seed: 905, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalSpot: { seed: 906, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalVeined: { seed: 907, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalScaled: { seed: 908, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalFibrous: { seed: 909, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
  fungalMoss: { seed: 910, colorAmplitude: 0, bumpAmplitude: 0, grainWidth: 1, grainHeight: 1 },
} as const satisfies Record<SurfaceTexture, SurfaceDetail>;

function sampleNoise(column: number, row: number, seed: number) {
  let hash = Math.imul(column + seed, 374761393) + Math.imul(row + seed, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295 * 2 - 1;
}

function sampleWrappedGrain(horizontal: number, vertical: number, detail: SurfaceDetail) {
  const grainX = horizontal * detail.grainWidth;
  const grainY = vertical * detail.grainHeight;
  const column = Math.floor(grainX);
  const row = Math.floor(grainY);
  const nextColumn = (column + 1) % detail.grainWidth;
  const nextRow = (row + 1) % detail.grainHeight;
  const blendX = grainX - column;
  const blendY = grainY - row;
  const smoothX = blendX * blendX * (3 - 2 * blendX);
  const smoothY = blendY * blendY * (3 - 2 * blendY);
  const top = Three.MathUtils.lerp(sampleNoise(column, row, detail.seed), sampleNoise(nextColumn, row, detail.seed), smoothX);
  const bottom = Three.MathUtils.lerp(sampleNoise(column, nextRow, detail.seed), sampleNoise(nextColumn, nextRow, detail.seed), smoothX);
  return Three.MathUtils.lerp(top, bottom, smoothY);
}

function addSurfaceDetail(source: Three.CanvasTexture, detail: SurfaceDetail, amplitude: number) {
  const sourceCanvas = source.image;
  if (!(sourceCanvas instanceof HTMLCanvasElement)) throw new Error('Expected a procedural canvas texture.');
  const canvas = document.createElement('canvas');
  canvas.width = sourceCanvas.width;
  canvas.height = sourceCanvas.height;
  const context = requireDrawingContext(canvas);
  context.drawImage(sourceCanvas, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < canvas.height; row++) {
    for (let column = 0; column < canvas.width; column++) {
      const grain = sampleWrappedGrain(column / canvas.width, row / canvas.height, detail);
      const speckle = sampleNoise(column, row, detail.seed + 1);
      const offset = (row * canvas.width + column) * 4;
      const variation = amplitude * (grain * 0.75 + speckle * 0.25);
      // Use the same grain in albedo and bump, without altering layout or alpha.
      for (let channel = 0; channel < 3; channel++) {
        const index = offset + channel;
        pixels.data[index] = (pixels.data[index] ?? 0) + variation;
      }
    }
  }
  context.putImageData(pixels, 0, 0);
  const texture = new Three.CanvasTexture(canvas);
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.encoding = source.encoding;
  texture.anisotropy = source.anisotropy;
  return texture;
}

function createDataTexture(data: Uint8ClampedArray, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = requireDrawingContext(canvas);
  const pixels = context.createImageData(width, height);
  pixels.data.set(data);
  context.putImageData(pixels, 0, 0);
  const texture = new Three.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = Three.RepeatWrapping;
  texture.encoding = Three.LinearEncoding;
  texture.anisotropy = 8;
  return texture;
}

function createRealisticPair(source: TexturePair, key: SurfaceTexture): RealisticTextureSet {
  const detail = surfaceDetails[key];
  const map = detail.colorAmplitude === 0 ? source.map : addSurfaceDetail(source.map, detail, detail.colorAmplitude);
  const height = detail.bumpAmplitude === 0 ? source.bump : addSurfaceDetail(source.bump, detail, detail.bumpAmplitude);
  const canvas = height.image;
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Expected a height canvas.');
  const pixels = requireDrawingContext(canvas).getImageData(0, 0, canvas.width, canvas.height);
  const { normal, orm } = deriveSurfaceMaps(pixels.data, canvas.width, canvas.height, surfaceRoughness[key], key === 'solar' ? 0.15 : 1);
  return {
    map, height,
    normal: createDataTexture(normal, canvas.width, canvas.height),
    orm: createDataTexture(orm, canvas.width, canvas.height),
  };
}

// Keep the original texture set intact; the viewport caches this alternative on first use.
export function createRealisticTextures(source: ProceduralTextures): RealisticTextures {
  const cache = new Map<SurfaceTexture, RealisticTextureSet>();
  function organic(key: SurfaceTexture) {
    const cached = cache.get(key);
    if (cached) return cached;
    const result = createRealisticPair(source[key], key); cache.set(key, result); return result;
  }
  return {
    get fungalCap() { return organic('fungalCap'); },
    get fungalVelvet() { return organic('fungalVelvet'); },
    get fungalWeathered() { return organic('fungalWeathered'); },
    get fungalStem() { return organic('fungalStem'); },
    get fungalGill() { return organic('fungalGill'); },
    get fungalSpot() { return organic('fungalSpot'); },
    get fungalVeined() { return organic('fungalVeined'); },
    get fungalScaled() { return organic('fungalScaled'); },
    get fungalFibrous() { return organic('fungalFibrous'); },
    get fungalMoss() { return organic('fungalMoss'); },
    stucco: createRealisticPair(source.stucco, 'stucco'),
    brick: createRealisticPair(source.brick, 'brick'),
    concrete: createRealisticPair(source.concrete, 'concrete'),
    wood: createRealisticPair(source.wood, 'wood'),
    roof: createRealisticPair(source.roof, 'roof'),
    pavement: createRealisticPair(source.pavement, 'pavement'),
    grass: createRealisticPair(source.grass, 'grass'),
    solar: createRealisticPair(source.solar, 'solar'),
  };
}
