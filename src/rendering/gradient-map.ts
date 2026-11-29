import { DataTexture, NearestFilter, RGBAFormat } from 'three';

export function createGradientMap(bands: number) {
  const bandCount = Math.max(2, Math.min(6, Math.round(bands)));
  const data = new Uint8Array(bandCount * 4);
  for (let index = 0; index < bandCount; index++) {
    const shade = Math.round((index / (bandCount - 1)) * 255);
    data[index * 4] = shade;
    data[index * 4 + 1] = shade;
    data[index * 4 + 2] = shade;
    data[index * 4 + 3] = 255;
  }
  const texture = new DataTexture(data, bandCount, 1, RGBAFormat);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
