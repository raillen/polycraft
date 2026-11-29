import * as Three from 'three';
import { requireDrawingContext } from './drawing-context';
import { createSurfaceMaps } from './surface-maps';
import { createOrganicSurfacePixels } from './organic-surface-data';
import type { OrganicSurface } from './organic-surface-data';

function createSeededRandom(seed: number) {
  let currentSeed = seed % 2147483647;
  if (currentSeed <= 0) currentSeed += 2147483646;
  return () => {
    currentSeed = (currentSeed * 16807) % 2147483647;
    return (currentSeed - 1) / 2147483646;
  };
}

function createCanvasPair(size: number) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = bumpCanvas.height = size;
  return {
    colorCanvas,
    bumpCanvas,
    colorContext: requireDrawingContext(colorCanvas),
    bumpContext: requireDrawingContext(bumpCanvas)
  };
}

export interface ProceduralTexturePair {
  map: Three.Texture;
  bump: Three.CanvasTexture;
  getSurfaceMaps(): ReturnType<typeof createSurfaceMaps>;
  dispose?(): void;
}

function finalizeTexturePair(pair: ReturnType<typeof createCanvasPair>): ProceduralTexturePair {
  const map = new Three.CanvasTexture(pair.colorCanvas);
  map.wrapS = map.wrapT = Three.RepeatWrapping;
  map.encoding = Three.sRGBEncoding;
  map.anisotropy = 8;

  const bump = new Three.CanvasTexture(pair.bumpCanvas);
  bump.wrapS = bump.wrapT = Three.RepeatWrapping;
  bump.anisotropy = 8;

  let surfaceMaps: ReturnType<typeof createSurfaceMaps> | undefined;
  let disposed = false;
  return {
    map,
    bump,
    getSurfaceMaps: () => surfaceMaps ??= createSurfaceMaps(pair.bumpCanvas),
    dispose() {
      if (disposed) return;
      disposed = true;
      map.dispose();
      bump.dispose();
      surfaceMaps?.normalMap.dispose();
      surfaceMaps?.roughnessMetalnessMap.dispose();
    },
  };
}

function createStuccoTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(101);
  canvasPair.colorContext.fillStyle = '#e8e8e8';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  for (let markIndex = 0; markIndex < 650; markIndex++) {
    const centerX = random() * size;
    const centerY = random() * size;
    const radius = 14 + random() * 44;
    const colorShade = Math.floor(218 + random() * 34);
    const bumpShade = Math.floor(110 + random() * 38);
    const alpha = 0.08 + random() * 0.1;

    canvasPair.colorContext.fillStyle = `rgba(${colorShade},${colorShade},${colorShade},${alpha})`;
    canvasPair.bumpContext.fillStyle = `rgba(${bumpShade},${bumpShade},${bumpShade},0.16)`;
    for (const wrapOffsetX of [-size, 0, size]) {
      for (const wrapOffsetY of [-size, 0, size]) {
        canvasPair.colorContext.beginPath();
        canvasPair.colorContext.arc(centerX + wrapOffsetX, centerY + wrapOffsetY, radius, 0, Math.PI * 2);
        canvasPair.colorContext.fill();
        canvasPair.bumpContext.beginPath();
        canvasPair.bumpContext.arc(centerX + wrapOffsetX, centerY + wrapOffsetY, radius * 0.7, 0, Math.PI * 2);
        canvasPair.bumpContext.fill();
      }
    }
  }

  for (let markIndex = 0; markIndex < 1800; markIndex++) {
    const centerX = random() * size;
    const centerY = random() * size;
    const speckleSize = 1.5 + random() * 3;
    const dark = random() > 0.5;
    canvasPair.colorContext.fillStyle = dark ? 'rgba(180,180,188,0.14)' : 'rgba(255,255,255,0.16)';
    canvasPair.colorContext.fillRect(centerX, centerY, speckleSize, speckleSize);
    canvasPair.bumpContext.fillStyle = dark ? 'rgba(90,90,90,0.2)' : 'rgba(165,165,165,0.2)';
    canvasPair.bumpContext.fillRect(centerX, centerY, speckleSize, speckleSize);
  }
  return finalizeTexturePair(canvasPair);
}

function createBrickTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(202);

  canvasPair.colorContext.fillStyle = '#c4c4c8';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#282828';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const rows = 8;
  const columns = 4;
  const rowHeight = size / rows;
  const columnWidth = size / columns;
  const gap = 5;

  for (let rowIndex = 0; rowIndex < rows; rowIndex++) {
    const offset = (rowIndex % 2) * (columnWidth * 0.5);
    for (let columnIndex = -1; columnIndex <= columns; columnIndex++) {
      const brickX = columnIndex * columnWidth + offset + gap * 0.5;
      const brickY = rowIndex * rowHeight + gap * 0.5;
      const brickWidth = columnWidth - gap;
      const brickHeight = rowHeight - gap;

      const shade = Math.floor(215 + random() * 38);
      const warm = Math.floor((random() - 0.5) * 14);
      canvasPair.colorContext.fillStyle = `rgb(${Math.min(255, shade + warm)}, ${shade}, ${Math.max(180, shade - warm)})`;
      fillRoundedRectangle(canvasPair.colorContext, brickX, brickY, brickWidth, brickHeight, 5);

      const gradient = canvasPair.colorContext.createLinearGradient(brickX, brickY, brickX, brickY + brickHeight);
      gradient.addColorStop(0, 'rgba(255,255,255,0.22)');
      gradient.addColorStop(0.5, 'rgba(255,255,255,0)');
      gradient.addColorStop(1, 'rgba(0,0,0,0.16)');
      canvasPair.colorContext.fillStyle = gradient;
      fillRoundedRectangle(canvasPair.colorContext, brickX, brickY, brickWidth, brickHeight, 5);

      const bumpShade = Math.floor(190 + random() * 50);
      canvasPair.bumpContext.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
      fillRoundedRectangle(canvasPair.bumpContext, brickX, brickY, brickWidth, brickHeight, 5);
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createConcreteTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(303);
  canvasPair.colorContext.fillStyle = '#e5e5e8';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#a5a5a5';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const rows = 4;
  const columns = 2;
  const rowHeight = size / rows;
  const columnWidth = size / columns;

  for (let rowIndex = 0; rowIndex < rows; rowIndex++) {
    for (let columnIndex = 0; columnIndex < columns; columnIndex++) {
      const panelX = columnIndex * columnWidth;
      const panelY = rowIndex * rowHeight;
      const panelShade = Math.floor(225 + random() * 24);
      canvasPair.colorContext.fillStyle = `rgb(${panelShade},${panelShade},${panelShade + 2})`;
      canvasPair.colorContext.fillRect(panelX + 2, panelY + 2, columnWidth - 4, rowHeight - 4);

      const gradient = canvasPair.colorContext.createLinearGradient(panelX, panelY, panelX, panelY + rowHeight);
      gradient.addColorStop(0, 'rgba(255,255,255,0.12)');
      gradient.addColorStop(1, 'rgba(0,0,0,0.08)');
      canvasPair.colorContext.fillStyle = gradient;
      canvasPair.colorContext.fillRect(panelX + 2, panelY + 2, columnWidth - 4, rowHeight - 4);

      canvasPair.colorContext.strokeStyle = 'rgba(110,115,125,0.45)';
      canvasPair.colorContext.lineWidth = 3;
      canvasPair.colorContext.strokeRect(panelX + 1.5, panelY + 1.5, columnWidth - 3, rowHeight - 3);

      canvasPair.bumpContext.strokeStyle = '#303030';
      canvasPair.bumpContext.lineWidth = 4;
      canvasPair.bumpContext.strokeRect(panelX + 2, panelY + 2, columnWidth - 4, rowHeight - 4);

      const holes = [
        [panelX + 26, panelY + 26], [panelX + columnWidth - 26, panelY + 26],
        [panelX + 26, panelY + rowHeight - 26], [panelX + columnWidth - 26, panelY + rowHeight - 26]
      ] as const;
      holes.forEach(([holeOffsetX, holeOffsetY]) => {
        canvasPair.colorContext.fillStyle = 'rgba(120,125,135,0.45)';
        canvasPair.colorContext.beginPath();
        canvasPair.colorContext.arc(holeOffsetX, holeOffsetY, 4.5, 0, Math.PI * 2);
        canvasPair.colorContext.fill();

        canvasPair.bumpContext.fillStyle = '#202020';
        canvasPair.bumpContext.beginPath();
        canvasPair.bumpContext.arc(holeOffsetX, holeOffsetY, 5, 0, Math.PI * 2);
        canvasPair.bumpContext.fill();
      });
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createWoodTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(404);
  canvasPair.colorContext.fillStyle = '#dcd4ca';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#909090';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const planks = 8;
  const plankWidth = size / planks;
  for (let plankIndex = 0; plankIndex < planks; plankIndex++) {
    const plankX = plankIndex * plankWidth;
    const tone = Math.floor(215 + random() * 34);
    canvasPair.colorContext.fillStyle = `rgb(${tone},${tone - 4},${tone - 10})`;
    canvasPair.colorContext.fillRect(plankX, 0, plankWidth - 3, size);

    for (let grainIndex = 0; grainIndex < 18; grainIndex++) {
      const grainX = plankX + 4 + random() * (plankWidth - 10);
      canvasPair.colorContext.strokeStyle = random() > 0.5 ? 'rgba(130,105,80,0.14)' : 'rgba(255,250,245,0.14)';
      canvasPair.colorContext.lineWidth = 1.5 + random() * 2.5;
      canvasPair.colorContext.beginPath();
      canvasPair.colorContext.moveTo(grainX, 0);
      canvasPair.colorContext.bezierCurveTo(grainX + (random() - 0.5) * 8, size * 0.33, grainX + (random() - 0.5) * 8, size * 0.66, grainX, size);
      canvasPair.colorContext.stroke();
    }

    canvasPair.colorContext.fillStyle = 'rgba(75,60,45,0.45)';
    canvasPair.colorContext.fillRect(plankX + plankWidth - 3, 0, 3, size);
    canvasPair.bumpContext.fillStyle = '#252525';
    canvasPair.bumpContext.fillRect(plankX + plankWidth - 3, 0, 3, size);
    canvasPair.bumpContext.fillStyle = `rgb(${170 + Math.floor(random() * 40)},${170 + Math.floor(random() * 40)},${170 + Math.floor(random() * 40)})`;
    canvasPair.bumpContext.fillRect(plankX + 1, 0, plankWidth - 5, size);
  }
  return finalizeTexturePair(canvasPair);
}

function createRoofTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(505);
  canvasPair.colorContext.fillStyle = '#d4d4d8';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#505050';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const rows = 8;
  const columns = 8;
  const rowHeight = size / rows;
  const columnWidth = size / columns;

  for (let rowIndex = 0; rowIndex < rows; rowIndex++) {
    const offset = (rowIndex % 2) * (columnWidth * 0.5);
    for (let columnIndex = -1; columnIndex <= columns; columnIndex++) {
      const tileX = columnIndex * columnWidth + offset;
      const tileY = rowIndex * rowHeight;
      const shade = Math.floor(212 + random() * 38);

      const colorGradient = canvasPair.colorContext.createLinearGradient(tileX, tileY, tileX, tileY + rowHeight);
      colorGradient.addColorStop(0, `rgb(${shade - 26},${shade - 26},${shade - 22})`);
      colorGradient.addColorStop(0.75, `rgb(${shade},${shade},${shade})`);
      colorGradient.addColorStop(1, `rgb(${Math.min(255, shade + 14)},${Math.min(255, shade + 14)},${Math.min(255, shade + 14)})`);

      canvasPair.colorContext.fillStyle = colorGradient;
      canvasPair.colorContext.beginPath();
      canvasPair.colorContext.rect(tileX + 1.5, tileY, columnWidth - 3, rowHeight - 2);
      canvasPair.colorContext.fill();

      canvasPair.colorContext.fillStyle = 'rgba(0,0,0,0.22)';
      canvasPair.colorContext.fillRect(tileX, tileY + rowHeight - 4, columnWidth, 4);
      canvasPair.colorContext.fillStyle = 'rgba(0,0,0,0.12)';
      canvasPair.colorContext.fillRect(tileX, tileY, 2, rowHeight);

      const bumpGradient = canvasPair.bumpContext.createLinearGradient(tileX, tileY, tileX, tileY + rowHeight);
      bumpGradient.addColorStop(0, '#444444');
      bumpGradient.addColorStop(0.88, '#e8e8e8');
      bumpGradient.addColorStop(1, '#1a1a1a');
      canvasPair.bumpContext.fillStyle = bumpGradient;
      canvasPair.bumpContext.fillRect(tileX + 2, tileY, columnWidth - 4, rowHeight);
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createPavementTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(606);
  canvasPair.colorContext.fillStyle = '#b8bcc4';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#303030';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const grid = 4;
  const cell = size / grid;
  for (let rowIndex = 0; rowIndex < grid; rowIndex++) {
    for (let columnIndex = 0; columnIndex < grid; columnIndex++) {
      const tileX = columnIndex * cell + 3;
      const tileY = rowIndex * cell + 3;
      const tileWidth = cell - 6;
      const tileShade = Math.floor(220 + random() * 28);
      canvasPair.colorContext.fillStyle = `rgb(${tileShade},${tileShade},${tileShade + 2})`;
      fillRoundedRectangle(canvasPair.colorContext, tileX, tileY, tileWidth, tileWidth, 6);

      canvasPair.bumpContext.fillStyle = `rgb(${180 + Math.floor(random() * 40)},${180 + Math.floor(random() * 40)},${180 + Math.floor(random() * 40)})`;
      fillRoundedRectangle(canvasPair.bumpContext, tileX, tileY, tileWidth, tileWidth, 6);
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createGrassTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(707);
  canvasPair.colorContext.fillStyle = '#e2ebd8';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  for (let markIndex = 0; markIndex < 320; markIndex++) {
    const markX = random() * size;
    const markY = random() * size;
    const radius = 18 + random() * 48;
    const grassShade = Math.floor(210 + random() * 40);
    canvasPair.colorContext.fillStyle = `rgba(${grassShade - 8},${grassShade + 6},${grassShade - 10},0.14)`;
    canvasPair.colorContext.beginPath();
    canvasPair.colorContext.arc(markX, markY, radius, 0, Math.PI * 2);
    canvasPair.colorContext.fill();
  }

  for (let markIndex = 0; markIndex < 600; markIndex++) {
    const markX = random() * size;
    const markY = random() * size;
    const bladeLength = 6 + random() * 10;
    canvasPair.colorContext.strokeStyle = random() > 0.45 ? 'rgba(255,255,255,0.22)' : 'rgba(70,115,65,0.22)';
    canvasPair.colorContext.lineWidth = 2;
    canvasPair.colorContext.beginPath();
    canvasPair.colorContext.moveTo(markX, markY);
    canvasPair.colorContext.lineTo(markX + (random() - 0.5) * 6, markY - bladeLength);
    canvasPair.colorContext.stroke();

    canvasPair.bumpContext.strokeStyle = 'rgba(200,200,200,0.35)';
    canvasPair.bumpContext.lineWidth = 2;
    canvasPair.bumpContext.beginPath();
    canvasPair.bumpContext.moveTo(markX, markY);
    canvasPair.bumpContext.lineTo(markX, markY - bladeLength);
    canvasPair.bumpContext.stroke();
  }
  return finalizeTexturePair(canvasPair);
}

function createSolarTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  canvasPair.colorContext.fillStyle = '#1e3a8a';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#d0d0d0';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const columns = 6, rows = 4;
  const columnWidth = size / columns, rowHeight = size / rows;
  for (let rowIndex = 0; rowIndex < rows; rowIndex++) {
    for (let columnIndex = 0; columnIndex < columns; columnIndex++) {
      const gradient = canvasPair.colorContext.createLinearGradient(columnIndex * columnWidth, rowIndex * rowHeight, (columnIndex + 1) * columnWidth, (rowIndex + 1) * rowHeight);
      gradient.addColorStop(0, '#1d4ed8');
      gradient.addColorStop(0.5, '#2563eb');
      gradient.addColorStop(1, '#1e3a8a');
      canvasPair.colorContext.fillStyle = gradient;
      canvasPair.colorContext.fillRect(columnIndex * columnWidth + 3, rowIndex * rowHeight + 3, columnWidth - 6, rowHeight - 6);
    }
  }

  canvasPair.colorContext.strokeStyle = '#93c5fd';
  canvasPair.colorContext.lineWidth = 4;
  for (let columnIndex = 0; columnIndex <= columns; columnIndex++) {
    canvasPair.colorContext.beginPath(); canvasPair.colorContext.moveTo(columnIndex * columnWidth, 0); canvasPair.colorContext.lineTo(columnIndex * columnWidth, size); canvasPair.colorContext.stroke();
  }
  for (let rowIndex = 0; rowIndex <= rows; rowIndex++) {
    canvasPair.colorContext.beginPath(); canvasPair.colorContext.moveTo(0, rowIndex * rowHeight); canvasPair.colorContext.lineTo(size, rowIndex * rowHeight); canvasPair.colorContext.stroke();
  }
  return finalizeTexturePair(canvasPair);
}

function createMetalTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(909);
  canvasPair.colorContext.fillStyle = '#b8c0c5';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, size, size);
  for (let lineIndex = 0; lineIndex < 420; lineIndex++) {
    const positionY = random() * size;
    const endPositionY = positionY + (random() - 0.5) * 2;
    const shade = Math.floor(150 + random() * 80);
    canvasPair.colorContext.strokeStyle = `rgba(${shade},${shade + 4},${shade + 8},0.22)`;
    canvasPair.bumpContext.strokeStyle = `rgba(190,190,190,${0.08 + random() * 0.16})`;
    canvasPair.colorContext.lineWidth = canvasPair.bumpContext.lineWidth = 0.5 + random();
    for (const context of [canvasPair.colorContext, canvasPair.bumpContext]) {
      context.beginPath();
      context.moveTo(0, positionY);
      context.lineTo(size, endPositionY);
      context.stroke();
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createSoilTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(1010);
  canvasPair.colorContext.fillStyle = '#6f5138';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, size, size);
  for (let clodIndex = 0; clodIndex < 1_500; clodIndex++) {
    const positionX = random() * size;
    const positionY = random() * size;
    const radius = 1 + random() * 5;
    const aspectRatio = 0.5 + random() * 0.7;
    const rotation = random() * Math.PI;
    const shade = Math.floor(70 + random() * 55);
    const bumpShade = Math.floor(95 + random() * 70);
    canvasPair.colorContext.fillStyle = `rgba(${shade + 22},${shade},${Math.max(30, shade - 22)},0.42)`;
    canvasPair.bumpContext.fillStyle = `rgba(${bumpShade},${bumpShade},${bumpShade},0.5)`;
    for (const context of [canvasPair.colorContext, canvasPair.bumpContext]) {
      context.beginPath();
      context.ellipse(positionX, positionY, radius, radius * aspectRatio, rotation, 0, Math.PI * 2);
      context.fill();
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createFoliageTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(1111);
  canvasPair.colorContext.fillStyle = '#5f8f4a';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, size, size);
  for (let leafIndex = 0; leafIndex < 260; leafIndex++) {
    const positionX = random() * size;
    const positionY = random() * size;
    const radius = 4 + random() * 13;
    const rotation = random() * Math.PI;
    const green = Math.floor(105 + random() * 70);
    const bumpShade = Math.floor(110 + random() * 70);
    canvasPair.colorContext.fillStyle = `rgba(${Math.floor(green * 0.65)},${green},${Math.floor(green * 0.55)},0.5)`;
    canvasPair.bumpContext.fillStyle = `rgba(${bumpShade},${bumpShade},${bumpShade},0.55)`;
    for (const context of [canvasPair.colorContext, canvasPair.bumpContext]) {
      context.beginPath();
      context.ellipse(positionX, positionY, radius, radius * 0.42, rotation, 0, Math.PI * 2);
      context.fill();
    }
  }
  return finalizeTexturePair(canvasPair);
}

function createFallbackTexture() {
  const canvasPair = createCanvasPair(32);
  canvasPair.colorContext.fillStyle = '#ffffff';
  canvasPair.colorContext.fillRect(0, 0, 32, 32);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, 32, 32);
  return finalizeTexturePair(canvasPair);
}

function fillRoundedRectangle(context: CanvasRenderingContext2D, left: number, top: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(left + radius, top);
  context.lineTo(left + width - radius, top);
  context.quadraticCurveTo(left + width, top, left + width, top + radius);
  context.lineTo(left + width, top + height - radius);
  context.quadraticCurveTo(left + width, top + height, left + width - radius, top + height);
  context.lineTo(left + radius, top + height);
  context.quadraticCurveTo(left, top + height, left, top + height - radius);
  context.lineTo(left, top + radius);
  context.quadraticCurveTo(left, top, left + radius, top);
  context.closePath();
  context.fill();
}

function createStoneTexture(size: number) {
  const canvasPair = createCanvasPair(size);
  const random = createSeededRandom(1212);
  canvasPair.colorContext.fillStyle = '#77777c';
  canvasPair.colorContext.fillRect(0, 0, size, size);
  canvasPair.bumpContext.fillStyle = '#2c2c2c';
  canvasPair.bumpContext.fillRect(0, 0, size, size);

  const rows = 6;
  const rowHeight = size / rows;
  const gap = 5;
  for (let rowIndex = 0; rowIndex < rows; rowIndex++) {
    const rowY = rowIndex * rowHeight;
    let blockX = -random() * 48;
    while (blockX < size) {
      const blockWidth = (size / 4) * (0.62 + random() * 0.76);
      const shade = Math.floor(148 + random() * 72);
      const bumpShade = Math.floor(118 + random() * 84);
      const tint = Math.floor(random() * 14) - 7;
      for (const wrapOffsetX of [-size, 0, size]) {
        for (const wrapOffsetY of [-size, 0, size]) {
          const x = blockX + wrapOffsetX + gap / 2;
          const y = rowY + wrapOffsetY + gap / 2;
          canvasPair.colorContext.fillStyle = `rgb(${shade + tint},${shade},${shade - tint})`;
          canvasPair.colorContext.fillRect(x, y, blockWidth - gap, rowHeight - gap);
          canvasPair.bumpContext.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
          canvasPair.bumpContext.fillRect(x, y, blockWidth - gap, rowHeight - gap);
        }
      }
      for (let speckleIndex = 0; speckleIndex < 26; speckleIndex++) {
        const speckleX = blockX + random() * blockWidth;
        const speckleY = rowY + random() * rowHeight;
        const speckleSize = 1 + random() * 2.5;
        const dark = random() > 0.5;
        canvasPair.colorContext.fillStyle = dark ? 'rgba(70,70,76,0.18)' : 'rgba(235,235,240,0.16)';
        canvasPair.colorContext.fillRect(speckleX, speckleY, speckleSize, speckleSize);
        canvasPair.bumpContext.fillStyle = dark ? 'rgba(80,80,80,0.2)' : 'rgba(190,190,190,0.2)';
        canvasPair.bumpContext.fillRect(speckleX, speckleY, speckleSize, speckleSize);
      }
      blockX += blockWidth;
    }
  }
  return finalizeTexturePair(canvasPair);
}

export function createProceduralTextures() {
  const size = 512;
  const organic = new Map<OrganicSurface, ReturnType<typeof finalizeTexturePair>>();
  function surface(key: OrganicSurface) {
    const cached = organic.get(key);
    if (cached) return cached;
    const resolution = 512;
    const pair = createCanvasPair(resolution);
    const pixels = createOrganicSurfacePixels(key, resolution);
    const color = pair.colorContext.createImageData(resolution, resolution);
    const height = pair.bumpContext.createImageData(resolution, resolution);
    color.data.set(pixels.color); height.data.set(pixels.height);
    pair.colorContext.putImageData(color, 0, 0); pair.bumpContext.putImageData(height, 0, 0);
    const result = finalizeTexturePair(pair); organic.set(key, result); return result;
  }
  return {
    get fungalCap() { return surface('fungalCap'); },
    get fungalVelvet() { return surface('fungalVelvet'); },
    get fungalWeathered() { return surface('fungalWeathered'); },
    get fungalStem() { return surface('fungalStem'); },
    get fungalGill() { return surface('fungalGill'); },
    get fungalSpot() { return surface('fungalSpot'); },
    get fungalVeined() { return surface('fungalVeined'); },
    get fungalScaled() { return surface('fungalScaled'); },
    get fungalFibrous() { return surface('fungalFibrous'); },
    get fungalMoss() { return surface('fungalMoss'); },
    stucco: createStuccoTexture(size),
    brick: createBrickTexture(size),
    concrete: createConcreteTexture(size),
    wood: createWoodTexture(size),
    stone: createStoneTexture(size),
    roof: createRoofTexture(size),
    pavement: createPavementTexture(size),
    grass: createGrassTexture(size),
    solar: createSolarTexture(size),
    metal: createMetalTexture(size),
    soil: createSoilTexture(size),
    foliage: createFoliageTexture(size),
    none: createFallbackTexture(),
  };
}

export type ProceduralTextures = ReturnType<typeof createProceduralTextures>;
