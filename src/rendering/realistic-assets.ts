import { surfaceTextureKeys } from '../model/surfaces';
import type { SurfaceTexture } from './realistic-textures';

export interface RealisticAssetImages {
  color: HTMLImageElement;
  normal: HTMLImageElement;
  orm: HTMLImageElement;
}

// Vite resolves local assets at build time. An empty directory is supported:
// the complete procedural PBR set remains available without external files.
const assetUrls = import.meta.glob<string>('../assets/realistic/*/{base-color,normal,orm}.png', {
  eager: true, import: 'default', query: '?url',
});

const assetImages = new Map<SurfaceTexture, RealisticAssetImages>();
let preloadPromise: Promise<void> | undefined;
let preloadComplete = false;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (image.width !== 512 || image.height !== 512) {
        reject(new Error('Expected a 512 × 512 PBR map.'));
        return;
      }
      resolve(image);
    };
    image.onerror = () => reject(new Error('Could not load PBR map: ' + url));
    image.src = url;
  });
}

async function loadSurfaceImages(key: SurfaceTexture) {
  const directory = '../assets/realistic/' + key + '/';
  const colorUrl = assetUrls[directory + 'base-color.png'];
  const normalUrl = assetUrls[directory + 'normal.png'];
  const ormUrl = assetUrls[directory + 'orm.png'];
  if (!colorUrl || !normalUrl || !ormUrl) return;

  const [color, normal, orm] = await Promise.all([
    loadImage(colorUrl), loadImage(normalUrl), loadImage(ormUrl),
  ]);
  assetImages.set(key, { color, normal, orm });
}

export function getRealisticAssetImages(key: SurfaceTexture) {
  return assetImages.get(key);
}

export function areRealisticAssetsReady() {
  return preloadComplete;
}

export function preloadRealisticAssets() {
  if (preloadPromise) return preloadPromise;
  preloadPromise = Promise.all(surfaceTextureKeys.map(key =>
    loadSurfaceImages(key).catch(error => {
      console.warn('PolyCraft: using procedural PBR fallback for ' + key, error);
    }),
  )).then(() => {
    preloadComplete = true;
  });
  return preloadPromise;
}