import { CanvasTexture, MathUtils, sRGBEncoding } from 'three';
import type { Texture } from 'three';
import type { FacadeWear } from '../building/facade-wear';
import { wallTextureRepeatsPerMeter } from '../building/facade-wall';
import { requireDrawingContext } from './drawing-context';
import { createSeededRandom } from '../core/seed';

interface FacadeTextureTiles {
  color?: Texture;
  normal?: Texture;
  roughness?: Texture;
  colorOpacity: number;
  neutralColor: string;
}

export function bakeFacadeWear(wear: FacadeWear, tiles: FacadeTextureTiles) {
  const resolutionX = Math.min(512, MathUtils.ceilPowerOfTwo(wear.length * 48));
  const resolutionY = Math.min(256, MathUtils.ceilPowerOfTwo(wear.height * 48));

  function bake(tile?: Texture, addWear = false) {
    const canvas = document.createElement('canvas');
    canvas.width = resolutionX;
    canvas.height = resolutionY;
    const context = requireDrawingContext(canvas);
    const tiledWidth = resolutionX / (wear.length * wallTextureRepeatsPerMeter);
    const tiledHeight = resolutionY / (wear.height * wallTextureRepeatsPerMeter);
    if (addWear) {
      context.fillStyle = tiles.neutralColor;
      context.fillRect(0, 0, resolutionX, resolutionY);
      context.globalAlpha = tiles.colorOpacity;
    }
    drawTile(context, tile?.image, tiledWidth, tiledHeight);

    if (addWear) {
      context.globalAlpha = 1;
      paintWear(context, wear);
      paintMoss(context, wear);
    }
    const texture = new CanvasTexture(canvas);
    if (addWear) texture.encoding = sRGBEncoding;
    texture.anisotropy = 4;
    return texture;
  }

  return {
    map: bake(tiles.color, true),
    normalMap: tiles.normal ? bake(tiles.normal) : null,
    roughnessMetalnessMap: tiles.roughness ? bake(tiles.roughness) : null,
  };
}

function drawTile(context: CanvasRenderingContext2D, source: unknown, width: number, height: number) {
  const { width: canvasWidth, height: canvasHeight } = context.canvas;
  if (!(source instanceof HTMLCanvasElement) && !(source instanceof HTMLImageElement)) return;
  const pattern = context.createPattern(source, 'repeat');
  if (!pattern) throw new Error('Não foi possível repetir a textura da fachada.');
  // The wall center and base retain the origin of the repeating UVs.
  pattern.setTransform(new DOMMatrix([width / source.width, 0, 0, height / source.height, canvasWidth / 2, canvasHeight]));
  context.fillStyle = pattern;
  context.fillRect(0, 0, canvasWidth, canvasHeight);
}

function paintMoss(context: CanvasRenderingContext2D, wear: FacadeWear) {
  if (wear.mossAmount <= 0) return;
  const random = createSeededRandom(wear.seed);
  const { width, height } = context.canvas;
  const patchCount = Math.round((10 + width * height / 8_000) * wear.mossAmount);
  context.save();
  context.globalCompositeOperation = 'source-over';
  for (let patchIndex = 0; patchIndex < patchCount; patchIndex++) {
    const runoff = wear.runoff.length > 0 && random() > 0.45
      ? wear.runoff[Math.floor(random() * wear.runoff.length)]
      : undefined;
    const centerX = runoff
      ? width / 2 + runoff.x * width / wear.length + (random() - 0.5) * width * 0.08
      : random() * width;
    const baseY = runoff ? height - runoff.y * height / wear.height : height;
    const centerY = runoff
      ? Math.max(0, baseY - random() * height * 0.16)
      : height * (0.72 + random() * 0.28);
    const radius = Math.max(2, Math.min(width, height) * (0.012 + random() * 0.05) * (0.6 + wear.mossAmount));
    const gradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    gradient.addColorStop(0, `rgba(66, 84, 31, ${0.32 + wear.mossAmount * 0.42})`);
    gradient.addColorStop(0.55, `rgba(82, 101, 39, ${0.2 + wear.mossAmount * 0.32})`);
    gradient.addColorStop(1, 'rgba(82, 101, 39, 0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(centerX, centerY, radius, radius * (0.45 + random() * 0.55), random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function paintWear(context: CanvasRenderingContext2D, wear: FacadeWear) {
  const { width, height } = context.canvas;
  const pixelsPerMeterX = width / wear.length;
  const pixelsPerMeterY = height / wear.height;
  context.globalCompositeOperation = 'multiply';
  if (wear.nearGround) paintGroundDamp(context, Math.min(height * 0.26, pixelsPerMeterY * 0.65), wear.strength);

  for (const runoff of wear.runoff) {
    paintRunoff(context, width / 2 + runoff.x * pixelsPerMeterX, height - runoff.y * pixelsPerMeterY,
      runoff.width * pixelsPerMeterX, runoff.length * pixelsPerMeterY, wear.strength);
  }
}

function paintGroundDamp(context: CanvasRenderingContext2D, rise: number, strength: number) {
  const { width, height } = context.canvas;
  const gradient = context.createLinearGradient(0, height - rise, 0, height);
  gradient.addColorStop(0, 'rgba(91, 80, 61, 0)');
  gradient.addColorStop(0.48, `rgba(91, 80, 61, ${strength * 0.18})`);
  gradient.addColorStop(1, `rgba(74, 77, 60, ${strength * 0.76})`);
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(0, height);
  for (let x = 0; x <= width; x += 4) {
    const variation = 0.7 + Math.sin(x * 0.14) * 0.08 + Math.sin(x * 0.05) * 0.16;
    context.lineTo(x, height - rise * variation);
  }
  context.lineTo(width, height);
  context.fill();
}

function paintRunoff(context: CanvasRenderingContext2D, center: number, top: number, width: number, length: number, strength: number) {
  const gradient = context.createLinearGradient(0, top, 0, top + length);
  gradient.addColorStop(0, `rgba(72, 62, 47, ${strength * 0.68})`);
  gradient.addColorStop(0.38, `rgba(72, 62, 47, ${strength * 0.33})`);
  gradient.addColorStop(1, 'rgba(72, 62, 47, 0)');
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(center - width * 0.45, top);
  context.bezierCurveTo(center - width * 0.55, top + length * 0.25, center - width * 0.2, top + length * 0.6, center, top + length);
  context.bezierCurveTo(center + width * 0.14, top + length * 0.65, center + width * 0.36, top + length * 0.22, center + width * 0.55, top);
  context.fill();
}
