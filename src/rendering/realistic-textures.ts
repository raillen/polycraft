import * as Three from 'three';
import { requireDrawingContext } from './drawing-context';
import type { ProceduralTextures } from './textures';

type SurfaceTexture = Exclude<keyof ProceduralTextures, 'none'>;
type TexturePair = ProceduralTextures[SurfaceTexture];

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

function createRealisticPair(source: TexturePair, detail: SurfaceDetail): TexturePair {
  return {
    map: addSurfaceDetail(source.map, detail, detail.colorAmplitude),
    bump: addSurfaceDetail(source.bump, detail, detail.bumpAmplitude),
  };
}

// Keep the original texture set intact; the viewport caches this alternative on first use.
export function createRealisticTextures(source: ProceduralTextures): ProceduralTextures {
  return {
    stucco: createRealisticPair(source.stucco, surfaceDetails.stucco),
    brick: createRealisticPair(source.brick, surfaceDetails.brick),
    concrete: createRealisticPair(source.concrete, surfaceDetails.concrete),
    wood: createRealisticPair(source.wood, surfaceDetails.wood),
    roof: createRealisticPair(source.roof, surfaceDetails.roof),
    pavement: createRealisticPair(source.pavement, surfaceDetails.pavement),
    grass: createRealisticPair(source.grass, surfaceDetails.grass),
    solar: createRealisticPair(source.solar, surfaceDetails.solar),
    none: source.none,
  };
}
