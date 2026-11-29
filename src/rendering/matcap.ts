import { DataTexture, LinearFilter, RGBAFormat, sRGBEncoding } from 'three';

export function createMatcapTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const coordinateX = column / (size - 1);
      const coordinateY = row / (size - 1);
      const radius = Math.hypot(coordinateX - 0.36, coordinateY - 0.28);
      const shade = Math.max(0, Math.min(1, 1 - radius * 1.35));
      const highlightRadius = Math.hypot(coordinateX - 0.74, coordinateY - 0.76);
      const highlight = Math.max(0, 1 - highlightRadius * 3.2) * 0.16;
      const offset = (row * size + column) * 4;
      data[offset] = Math.round(Math.min(1, 0.12 + shade * 0.88 + highlight) * 255);
      data[offset + 1] = Math.round(Math.min(1, 0.16 + shade * 0.84 + highlight) * 255);
      data[offset + 2] = Math.round(Math.min(1, 0.2 + shade * 0.8 + highlight) * 255);
      data[offset + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.encoding = sRGBEncoding;
  texture.needsUpdate = true;
  return texture;
}
