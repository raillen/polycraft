import { CanvasTexture, LinearEncoding, RepeatWrapping } from 'three';
import type { Texture } from 'three';
import type { WeatheringPlan } from '../building/weathering';
import { requireDrawingContext } from './drawing-context';
import { composeWornNormal, composeWornOrm, createWearFields } from './wear-maps';

export interface WeatheredSurfaceMaps {
  normal: CanvasTexture;
  orm: CanvasTexture;
}

const mapSize = 256;

export function createWeatheredSurfaceMaps(
  plan: WeatheringPlan,
  baseNormal: Texture | undefined,
  baseOrm: Texture | undefined,
  baseRoughness: number,
  baseMetalness: number,
  ormMetalnessIsAbsolute = true,
): WeatheredSurfaceMaps {
  const fields = createWearFields(mapSize, plan);
  const normalPixels = readTexturePixels(baseNormal, 'normal', baseRoughness, baseMetalness);
  const ormPixels = readTexturePixels(baseOrm, 'orm', baseRoughness, baseMetalness, ormMetalnessIsAbsolute);
  const wornNormal = composeWornNormal(normalPixels, mapSize, mapSize, fields);
  const wornOrm = composeWornOrm(ormPixels, mapSize, mapSize, fields);
  return {
    normal: createTexture(wornNormal),
    orm: createTexture(wornOrm),
  };
}

function readTexturePixels(
  texture: Texture | undefined,
  kind: 'normal' | 'orm',
  roughness: number,
  metalness: number,
  ormMetalnessIsAbsolute = true,
) {
  if (texture?.image instanceof HTMLCanvasElement || texture?.image instanceof HTMLImageElement) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = mapSize;
    const context = requireDrawingContext(canvas);
    context.drawImage(texture.image, 0, 0, mapSize, mapSize);
    const pixels = context.getImageData(0, 0, mapSize, mapSize).data;
    if (kind === 'orm' && !ormMetalnessIsAbsolute) {
      const encodedMetalness = Math.round(Math.max(0, Math.min(1, metalness)) * 255);
      for (let offset = 2; offset < pixels.length; offset += 4) pixels[offset] = encodedMetalness;
    }
    return pixels;
  }
  const pixels = new Uint8ClampedArray(mapSize * mapSize * 4);
  for (let index = 0; index < mapSize * mapSize; index++) {
    const offset = index * 4;
    if (kind === 'normal') {
      pixels[offset] = 128;
      pixels[offset + 1] = 128;
      pixels[offset + 2] = 255;
    } else {
      pixels[offset] = 255;
      pixels[offset + 1] = Math.round(Math.max(0, Math.min(1, roughness)) * 255);
      pixels[offset + 2] = Math.round(Math.max(0, Math.min(1, metalness)) * 255);
    }
    pixels[offset + 3] = 255;
  }
  return pixels;
}

function createTexture(pixels: Uint8ClampedArray) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = mapSize;
  const context = requireDrawingContext(canvas);
  const image = context.createImageData(mapSize, mapSize);
  image.data.set(pixels);
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.encoding = LinearEncoding;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
