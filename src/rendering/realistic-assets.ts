import type { RealisticTextures, RealisticTextureSet, SurfaceTexture } from './realistic-textures';

// Vite resolves local assets at build time. An empty directory is supported:
 // the complete procedural PBR set remains available without external files.
const assetUrls = import.meta.glob<string>('../assets/realistic/*/{base-color,normal,orm}.png', {
  eager: true, import: 'default', query: '?url',
});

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

async function loadSurfaceAssets(key: SurfaceTexture, textures: RealisticTextureSet) {
  const directory = '../assets/realistic/' + key + '/';
  const colorUrl = assetUrls[directory + 'base-color.png'];
  const normalUrl = assetUrls[directory + 'normal.png'];
  const ormUrl = assetUrls[directory + 'orm.png'];
  if (!colorUrl || !normalUrl || !ormUrl) return;

  // Load a complete material before swapping any maps. Keep the live texture
  // references, so the scene and all materials update without a second rebuild.
  const [colorImage, normalImage, ormImage] = await Promise.all([
    loadImage(colorUrl), loadImage(normalUrl), loadImage(ormUrl),
  ]);
  textures.map.image = colorImage;
  textures.normal.image = normalImage;
  textures.orm.image = ormImage;
  textures.map.needsUpdate = true;
  textures.normal.needsUpdate = true;
  textures.orm.needsUpdate = true;
}

export function loadRealisticAssets(textures: RealisticTextures) {
  for (const key of Object.keys(textures) as SurfaceTexture[]) {
    if (key.startsWith('fungal')) continue; // Generated on demand; no external image override.
    void loadSurfaceAssets(key, textures[key]).catch(error => {
      console.warn('PolyCraft: using procedural PBR fallback for ' + key, error);
    });
  }
}
