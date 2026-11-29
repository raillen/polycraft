import { CanvasTexture, RepeatWrapping } from 'three';
import { requireDrawingContext } from './drawing-context';

export function createSurfaceMaps(heightCanvas: HTMLCanvasElement) {
  const { width, height } = heightCanvas;
  const heightPixels = requireDrawingContext(heightCanvas).getImageData(0, 0, width, height).data;
  const normal = createTextureCanvas(width, height);
  const roughness = createTextureCanvas(width, height);
  const normalPixels = normal.image.data;
  const roughnessPixels = roughness.image.data;
  roughnessPixels.fill(255);

  function readHeight(column: number, row: number) {
    const pixel = ((row + height) % height) * width + (column + width) % width;
    return heightPixels[pixel * 4]! / 255;
  }

  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const index = (row * width + column) * 4;
      const horizontalSlope = readHeight(column - 1, row) - readHeight(column + 1, row);
      // Canvas rows increase downward, while the texture's V axis increases upward.
      const verticalSlope = readHeight(column, row + 1) - readHeight(column, row - 1);
      const inverseLength = 1 / Math.hypot(horizontalSlope, verticalSlope, 1);
      normalPixels[index] = (horizontalSlope * inverseLength * 0.5 + 0.5) * 255;
      normalPixels[index + 1] = (verticalSlope * inverseLength * 0.5 + 0.5) * 255;
      normalPixels[index + 2] = (inverseLength * 0.5 + 0.5) * 255;
      normalPixels[index + 3] = 255;
      // glTF reads roughness from green. White in blue preserves the material's metalness factor.
      roughnessPixels[index + 1] = 240 - readHeight(column, row) * 43;
    }
  }

  return { normalMap: finishTexture(normal), roughnessMetalnessMap: finishTexture(roughness) };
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
