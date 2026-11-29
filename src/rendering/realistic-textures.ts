import * as Three from 'three';
import { requireDrawingContext } from './drawing-context';
import type { ProceduralTextures } from './textures';
import { surfaceDefinitions } from '../model/surfaces';
import type { SurfaceDefinition, SurfaceTextureKey } from '../model/surfaces';
import { deriveSurfaceMaps } from './pbr-maps';
import { getRealisticAssetImages } from './realistic-assets';

export type SurfaceTexture = SurfaceTextureKey;
type TexturePair = ProceduralTextures[SurfaceTexture];

export interface RealisticTextureSet {
  map: Three.Texture;
  normal: Three.Texture;
  orm: Three.Texture;
  height: Three.Texture;
}

export type RealisticTextures = Record<SurfaceTexture, RealisticTextureSet>;

type SurfaceDetail = SurfaceDefinition;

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

function addSurfaceDetail(source: Three.Texture, detail: SurfaceDetail, amplitude: number) {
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

function createImageTexture(image: HTMLImageElement, encoding: Three.TextureEncoding) {
  const texture = new Three.Texture(image);
  texture.wrapS = texture.wrapT = Three.RepeatWrapping;
  texture.encoding = encoding;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createRealisticPairFromImages(key: SurfaceTexture): RealisticTextureSet | undefined {
  const images = getRealisticAssetImages(key);
  if (!images) return undefined;
  return {
    map: createImageTexture(images.color, Three.sRGBEncoding),
    normal: createImageTexture(images.normal, Three.LinearEncoding),
    orm: createImageTexture(images.orm, Three.LinearEncoding),
    height: createImageTexture(images.normal, Three.LinearEncoding),
  };
}

function createRealisticPair(source: TexturePair, key: SurfaceTexture): RealisticTextureSet {
  const detail = surfaceDefinitions[key];
  const map = detail.colorAmplitude === 0 ? source.map : addSurfaceDetail(source.map, detail, detail.colorAmplitude);
  const height = detail.bumpAmplitude === 0 ? source.bump : addSurfaceDetail(source.bump, detail, detail.bumpAmplitude);
  const canvas = height.image;
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Expected a height canvas.');
  const pixels = requireDrawingContext(canvas).getImageData(0, 0, canvas.width, canvas.height);
  const { normal, orm } = deriveSurfaceMaps(
    pixels.data, canvas.width, canvas.height, detail.roughness, detail.reliefStrength, detail.metalness,
  );
  return {
    map, height,
    normal: createDataTexture(normal, canvas.width, canvas.height),
    orm: createDataTexture(orm, canvas.width, canvas.height),
  };
}

// Keep the original texture set intact; the viewport caches this alternative on first use.
export function createRealisticTextures(source: ProceduralTextures): RealisticTextures {
  const cache = new Map<SurfaceTexture, RealisticTextureSet>();
  function pair(key: SurfaceTexture) {
    const cached = cache.get(key);
    if (cached) return cached;
    const result = createRealisticPairFromImages(key) ?? createRealisticPair(source[key], key);
    cache.set(key, result);
    return result;
  }
  return {
    get stucco() { return pair('stucco'); },
    get brick() { return pair('brick'); },
    get concrete() { return pair('concrete'); },
    get wood() { return pair('wood'); },
    get stone() { return pair('stone'); },
    get roof() { return pair('roof'); },
    get pavement() { return pair('pavement'); },
    get grass() { return pair('grass'); },
    get solar() { return pair('solar'); },
    get metal() { return pair('metal'); },
    get soil() { return pair('soil'); },
    get foliage() { return pair('foliage'); },
    get fungalCap() { return pair('fungalCap'); },
    get fungalVelvet() { return pair('fungalVelvet'); },
    get fungalWeathered() { return pair('fungalWeathered'); },
    get fungalStem() { return pair('fungalStem'); },
    get fungalGill() { return pair('fungalGill'); },
    get fungalSpot() { return pair('fungalSpot'); },
    get fungalVeined() { return pair('fungalVeined'); },
    get fungalScaled() { return pair('fungalScaled'); },
    get fungalFibrous() { return pair('fungalFibrous'); },
    get fungalMoss() { return pair('fungalMoss'); },
  };
}

export function disposeRealisticTextures(textures: RealisticTextures) {
  for (const set of Object.values(textures)) {
    set.map.dispose();
    set.normal.dispose();
    set.orm.dispose();
    set.height.dispose();
  }
}
