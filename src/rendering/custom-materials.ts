import * as Three from 'three';
import type { CustomMaterialOverride } from '../model/custom-materials';

export interface LoadedCustomTextures {
  map?: Three.Texture;
  normalMap?: Three.Texture;
  roughnessMap?: Three.Texture;
}

const imageElementCache = new Map<string, HTMLImageElement>();

function loadCachedImage(dataUrl: string, onLoad: () => void): HTMLImageElement | undefined {
  if (typeof Image === 'undefined') {
    return undefined;
  }
  const existing = imageElementCache.get(dataUrl);
  if (existing) {
    if (!existing.complete) {
      existing.addEventListener('load', onLoad, { once: true });
    }
    return existing;
  }
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.addEventListener('load', onLoad, { once: true });
  image.src = dataUrl;
  imageElementCache.set(dataUrl, image);
  return image;
}

function createDataUrlTexture(
  dataUrl: string,
  encoding: Three.TextureEncoding,
  repeatX: number,
  repeatY: number,
): Three.Texture {
  const texture = new Three.Texture();
  texture.wrapS = Three.RepeatWrapping;
  texture.wrapT = Three.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.encoding = encoding;
  texture.anisotropy = 8;

  const image = loadCachedImage(dataUrl, () => {
    texture.image = image;
    texture.needsUpdate = true;
  });

  if (image) {
    texture.image = image;
    if (image.complete && image.naturalWidth > 0) {
      texture.needsUpdate = true;
    }
  } else {
    // Headless fallback (Node tests without DOM Image)
    const pixel = new Uint8Array([255, 255, 255, 255]);
    const fallback = new Three.DataTexture(pixel, 1, 1, Three.RGBAFormat);
    fallback.wrapS = Three.RepeatWrapping;
    fallback.wrapT = Three.RepeatWrapping;
    fallback.repeat.set(repeatX, repeatY);
    fallback.encoding = encoding;
    fallback.needsUpdate = true;
    return fallback;
  }

  return texture;
}

export function createCustomSlotTextures(
  override: CustomMaterialOverride,
  ownedTextures: Three.Texture[],
): LoadedCustomTextures {
  const repeatX = override.repeatX ?? 1;
  const repeatY = override.repeatY ?? 1;
  const loaded: LoadedCustomTextures = {};

  if (override.mapDataUrl) {
    const map = createDataUrlTexture(override.mapDataUrl, Three.sRGBEncoding, repeatX, repeatY);
    loaded.map = map;
    ownedTextures.push(map);
  }
  if (override.normalDataUrl) {
    const normalMap = createDataUrlTexture(override.normalDataUrl, Three.LinearEncoding, repeatX, repeatY);
    loaded.normalMap = normalMap;
    ownedTextures.push(normalMap);
  }
  if (override.roughnessDataUrl) {
    const roughnessMap = createDataUrlTexture(override.roughnessDataUrl, Three.LinearEncoding, repeatX, repeatY);
    loaded.roughnessMap = roughnessMap;
    ownedTextures.push(roughnessMap);
  }
  return loaded;
}
