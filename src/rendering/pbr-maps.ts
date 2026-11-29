// The height field is shared by the normal and occlusion maps so their features align.
export const surfaceRoughness = {
  stucco: 0.86, brick: 0.87, concrete: 0.78, wood: 0.68,
  roof: 0.77, pavement: 0.83, grass: 0.91, solar: 0.23,
  fungalCap: 0.49,
  fungalVelvet: 0.86,
  fungalWeathered: 0.78,
  fungalStem: 0.78,
  fungalGill: 0.9,
  fungalSpot: 0.83,
  fungalVeined: 0.39,
  fungalScaled: 0.81,
  fungalFibrous: 0.72,
  fungalMoss: 0.88,
} as const;

function clampUnit(value: number) {
  return Math.min(1, Math.max(0, value));
}

function encode(value: number) {
  return Math.round(clampUnit(value) * 255);
}

export function deriveSurfaceMaps(
  heightPixels: Uint8ClampedArray, width: number, height: number,
  roughness: number, reliefStrength: number,
) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      heightPixels.length !== width * height * 4) {
    throw new Error('Invalid height field dimensions.');
  }

  const normal = new Uint8ClampedArray(heightPixels.length);
  const orm = new Uint8ClampedArray(heightPixels.length);

  function sample(column: number, row: number) {
    const wrappedColumn = (column + width) % width;
    const wrappedRow = (row + height) % height;
    return (heightPixels[(wrappedRow * width + wrappedColumn) * 4] ?? 0) / 255;
  }

  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const center = sample(column, row);
      const left = sample(column - 1, row);
      const right = sample(column + 1, row);
      const top = sample(column, row - 1);
      const bottom = sample(column, row + 1);
      const offset = (row * width + column) * 4;
      const normalX = -(right - left) * reliefStrength * 2;
      // OpenGL +Y convention: canvas rows increase downward.
      const normalY = (bottom - top) * reliefStrength * 2;
      const inverseLength = 1 / Math.hypot(normalX, normalY, 1);
      normal[offset] = encode(normalX * inverseLength * 0.5 + 0.5);
      normal[offset + 1] = encode(normalY * inverseLength * 0.5 + 0.5);
      normal[offset + 2] = encode(inverseLength * 0.5 + 0.5);
      normal[offset + 3] = 255;

      const cavity = Math.max(0, (left + right + top + bottom) * 0.25 - center);
      // Packed ORM: red = ambient occlusion, green = roughness, blue = metalness.
      // These surfaces, including the solar cover glass, are dielectrics.
      orm[offset] = encode(1 - cavity * reliefStrength * 0.8);
      orm[offset + 1] = encode(roughness + (0.5 - center) * 0.12 * reliefStrength);
      orm[offset + 2] = 0;
      orm[offset + 3] = 255;
    }
  }
  return { normal, orm };
}
