// The height field is shared by the normal and occlusion maps so their features align.

function clampUnit(value: number) {
  return Math.min(1, Math.max(0, value));
}

function encode(value: number) {
  return Math.round(clampUnit(value) * 255);
}

export function deriveSurfaceMaps(
  heightPixels: Uint8ClampedArray, width: number, height: number,
  roughness: number, reliefStrength: number, metalness = 0,
) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      heightPixels.length !== width * height * 4 || !Number.isFinite(roughness) || !Number.isFinite(metalness) ||
      !Number.isFinite(reliefStrength) || reliefStrength <= 0) {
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
      const topLeft = sample(column - 1, row - 1);
      const top = sample(column, row - 1);
      const topRight = sample(column + 1, row - 1);
      const left = sample(column - 1, row);
      const center = sample(column, row);
      const right = sample(column + 1, row);
      const bottomLeft = sample(column - 1, row + 1);
      const bottom = sample(column, row + 1);
      const bottomRight = sample(column + 1, row + 1);

      const offset = (row * width + column) * 4;
      const sobelX = (topRight + 2 * right + bottomRight) - (topLeft + 2 * left + bottomLeft);
      const sobelY = (bottomLeft + 2 * bottom + bottomRight) - (topLeft + 2 * top + topRight);
      const normalX = -sobelX * reliefStrength * 0.65;
      // OpenGL +Y convention: canvas rows increase downward.
      const normalY = sobelY * reliefStrength * 0.65;
      const inverseLength = 1 / Math.hypot(normalX, normalY, 1);
      normal[offset] = encode(normalX * inverseLength * 0.5 + 0.5);
      normal[offset + 1] = encode(normalY * inverseLength * 0.5 + 0.5);
      normal[offset + 2] = encode(inverseLength * 0.5 + 0.5);
      normal[offset + 3] = 255;

      const neighborhood = (topLeft + top + topRight + left + right + bottomLeft + bottom + bottomRight) * 0.125;
      const cavity = Math.max(0, neighborhood - center);
      // Packed ORM: red = ambient occlusion, green = roughness, blue = metalness.
      orm[offset] = encode(1 - cavity * reliefStrength * 0.85);
      orm[offset + 1] = encode(roughness + (0.5 - center) * 0.12 * reliefStrength);
      orm[offset + 2] = encode(metalness);
      orm[offset + 3] = 255;
    }
  }
  return { normal, orm };
}
