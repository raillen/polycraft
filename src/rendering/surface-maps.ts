import { CanvasTexture, RepeatWrapping } from 'three';
import { requireDrawingContext } from './drawing-context';

export function createSurfaceMaps(heightCanvas: HTMLCanvasElement, reliefStrength = 1.65) {
  const { width, height } = heightCanvas;
  const heightPixels = requireDrawingContext(heightCanvas).getImageData(0, 0, width, height).data;
  const normal = createTextureCanvas(width, height);
  const orm = createTextureCanvas(width, height);
  const normalPixels = normal.image.data;
  const ormPixels = orm.image.data;

  function readHeight(column: number, row: number) {
    const pixel = ((row + height) % height) * width + (column + width) % width;
    return (heightPixels[pixel * 4] ?? 128) / 255;
  }

  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const index = (row * width + column) * 4;
      const topLeft = readHeight(column - 1, row - 1);
      const top = readHeight(column, row - 1);
      const topRight = readHeight(column + 1, row - 1);
      const left = readHeight(column - 1, row);
      const center = readHeight(column, row);
      const right = readHeight(column + 1, row);
      const bottomLeft = readHeight(column - 1, row + 1);
      const bottom = readHeight(column, row + 1);
      const bottomRight = readHeight(column + 1, row + 1);

      // 3x3 Sobel gradient with OpenGL +Y convention (canvas Y goes downward).
      const sobelX = (topLeft + 2 * left + bottomLeft) - (topRight + 2 * right + bottomRight);
      const sobelY = (bottomLeft + 2 * bottom + bottomRight) - (topLeft + 2 * top + topRight);
      const normalX = sobelX * reliefStrength;
      const normalY = sobelY * reliefStrength;
      const inverseLength = 1 / Math.hypot(normalX, normalY, 1);

      normalPixels[index] = Math.round((normalX * inverseLength * 0.5 + 0.5) * 255);
      normalPixels[index + 1] = Math.round((normalY * inverseLength * 0.5 + 0.5) * 255);
      normalPixels[index + 2] = Math.round((inverseLength * 0.5 + 0.5) * 255);
      normalPixels[index + 3] = 255;

      // Local cavity ambient occlusion in red channel; roughness in green; 255 in blue preserves material metalness.
      const neighborhood = (topLeft + top + topRight + left + right + bottomLeft + bottom + bottomRight) / 8;
      const cavity = Math.max(0, neighborhood - center);
      const ao = Math.max(0.45, Math.min(1, 1 - cavity * 2.4 - Math.max(0, 0.35 - center) * 0.35));
      const roughnessValue = Math.max(0.48, Math.min(0.98, 0.94 - center * 0.24 + cavity * 0.28));

      ormPixels[index] = Math.round(ao * 255);
      ormPixels[index + 1] = Math.round(roughnessValue * 255);
      ormPixels[index + 2] = 255;
      ormPixels[index + 3] = 255;
    }
  }

  return { normalMap: finishTexture(normal), roughnessMetalnessMap: finishTexture(orm) };
}

function createTextureCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = requireDrawingContext(canvas);
  return { canvas, context, image: context.createImageData(width, height) };
}

function finishTexture({ canvas, context, image }: ReturnType<typeof createTextureCanvas>) {
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
