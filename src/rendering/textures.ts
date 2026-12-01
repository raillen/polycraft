import * as Three from 'three';
import { requireDrawingContext } from './drawing-context';
import { createSurfaceMaps } from './surface-maps';
import { createOrganicSurfacePixels } from './organic-surface-data';
import type { OrganicSurface } from './organic-surface-data';

function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash2d(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise(u: number, v: number, periodX: number, periodY: number, seed: number): number {
  const x = u * periodX;
  const y = v * periodY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const n00 = hash2d(ix0, iy0, seed);
  const n10 = hash2d(ix1, iy0, seed);
  const n01 = hash2d(ix0, iy1, seed);
  const n11 = hash2d(ix1, iy1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileableFbm(
  u: number,
  v: number,
  basePeriodX: number,
  basePeriodY: number,
  octaves: number,
  seed: number,
): number {
  let total = 0;
  let amplitude = 0.5;
  let normalization = 0;
  let px = basePeriodX;
  let py = basePeriodY;
  for (let octave = 0; octave < octaves; octave++) {
    total += periodicNoise(u, v, px, py, seed + octave * 31) * amplitude;
    normalization += amplitude;
    amplitude *= 0.5;
    px *= 2;
    py *= 2;
  }
  return total / normalization;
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
    bumpContext: requireDrawingContext(bumpCanvas),
  };
}

export interface ProceduralTexturePair {
  map: Three.Texture;
  bump: Three.CanvasTexture;
  getSurfaceMaps(): ReturnType<typeof createSurfaceMaps>;
  dispose?(): void;
}

function finalizeTexturePair(
  pair: ReturnType<typeof createCanvasPair>,
  reliefStrength = 1.65,
): ProceduralTexturePair {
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
    getSurfaceMaps: () => (surfaceMaps ??= createSurfaceMaps(pair.bumpCanvas, reliefStrength)),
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

function synthesizePixelTexture(
  size: number,
  reliefStrength: number,
  evaluate: (u: number, v: number, x: number, y: number) => [r: number, g: number, b: number, height: number],
): ProceduralTexturePair {
  const pair = createCanvasPair(size);
  const colorImage = pair.colorContext.createImageData(size, size);
  const bumpImage = pair.bumpContext.createImageData(size, size);
  const colorData = colorImage.data;
  const bumpData = bumpImage.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const [r, g, b, h] = evaluate(u, v, x, y);
      const offset = (y * size + x) * 4;
      colorData[offset] = clampByte(r);
      colorData[offset + 1] = clampByte(g);
      colorData[offset + 2] = clampByte(b);
      colorData[offset + 3] = 255;

      const heightByte = clampByte(h * 255);
      bumpData[offset] = heightByte;
      bumpData[offset + 1] = heightByte;
      bumpData[offset + 2] = heightByte;
      bumpData[offset + 3] = 255;
    }
  }

  pair.colorContext.putImageData(colorImage, 0, 0);
  pair.bumpContext.putImageData(bumpImage, 0, 0);
  return finalizeTexturePair(pair, reliefStrength);
}

function createStuccoTexture(size: number) {
  return synthesizePixelTexture(size, 1.35, (u, v) => {
    // Venetian trowel plaster: warped low-freq undulation + fine mineral sand grit
    const warpX = tileableFbm(u, v, 4, 4, 2, 11) * 0.08;
    const warpY = tileableFbm(u + 0.37, v + 0.19, 4, 4, 2, 23) * 0.08;
    const trowel = tileableFbm(u + warpX, v + warpY, 5, 5, 3, 101);
    const medium = tileableFbm(u, v, 14, 14, 3, 137);
    const fine = periodicNoise(u, v, 96, 96, 179);
    const height = 0.25 + trowel * 0.36 + medium * 0.24 + fine * 0.15;
    const base = 226 + (trowel - 0.5) * 26 + (medium - 0.5) * 16 + (fine - 0.5) * 10;
    const warmth = (trowel - 0.5) * 5;
    return [base + warmth, base + warmth * 0.4, base - warmth * 0.8, height];
  });
}

function createBrickTexture(size: number) {
  const rows = 10;
  const cols = 5;
  const mortarU = 0.045;
  const mortarV = 0.105;

  return synthesizePixelTexture(size, 2.1, (u, v) => {
    const grain = tileableFbm(u, v, 24, 24, 3, 211);
    const micro = periodicNoise(u, v, 96, 96, 251);
    const rowFloat = v * rows;
    const row = Math.floor(rowFloat);
    const rowFrac = rowFloat - row;
    const stagger = (row % 2) * 0.5;
    const colFloat = u * cols + stagger;
    const col = Math.floor(colFloat);
    const colFrac = colFloat - col;

    // Slight organic wobble on brick edge
    const edgeWobble = (grain - 0.5) * 0.025;
    const distX = Math.min(colFrac, 1 - colFrac) + edgeWobble;
    const distY = Math.min(rowFrac, 1 - rowFrac) + edgeWobble * 1.4;

    const bevelX = smoothstep(mortarU * 0.5, mortarU * 0.5 + 0.04, distX);
    const bevelY = smoothstep(mortarV * 0.5, mortarV * 0.5 + 0.085, distY);
    const brickMask = bevelX * bevelY;

    const wrappedCol = ((col % cols) + cols) % cols;
    const wrappedRow = ((row % rows) + rows) % rows;
    const idHash = hash2d(wrappedCol, wrappedRow, 202);
    const idHash2 = hash2d(wrappedCol + 17, wrappedRow + 31, 209);

    // Subtle mortar recessed color & sandy bump
    const mortarBase = 178 + (grain - 0.5) * 24 + (micro - 0.5) * 14;
    const mortarHeight = 0.14 + grain * 0.12 + micro * 0.05;

    // Neutral-light clay brick so user wall color tint multiplies richly
    const brickTone = 208 + idHash * 38 + (grain - 0.5) * 28 + (micro - 0.5) * 14;
    const topLight = (1 - rowFrac) * 10 - rowFrac * 8;
    const brickR = brickTone + (idHash2 - 0.5) * 14 + topLight;
    const brickG = brickTone + topLight * 0.85;
    const brickB = brickTone - (idHash2 - 0.5) * 12 + topLight * 0.7;
    const brickHeight = 0.68 + idHash * 0.14 + (grain - 0.5) * 0.16 + (micro - 0.5) * 0.06;

    const r = mortarBase + (brickR - mortarBase) * brickMask;
    const g = mortarBase + (brickG - mortarBase) * brickMask;
    const b = mortarBase + 3 + (brickB - (mortarBase + 3)) * brickMask;
    const height = mortarHeight + (brickHeight - mortarHeight) * brickMask;
    return [r, g, b, height];
  });
}

function createConcreteTexture(size: number) {
  const rows = 4;
  const cols = 2;

  return synthesizePixelTexture(size, 1.55, (u, v) => {
    const cloud = tileableFbm(u, v, 6, 6, 4, 303);
    const pores = periodicNoise(u, v, 112, 112, 317);
    const streak = tileableFbm(u, v, 18, 4, 2, 331);
    const pit = pores < 0.07 ? (0.07 - pores) * 6 : 0;

    const colFloat = u * cols;
    const rowFloat = v * rows;
    const col = Math.floor(colFloat);
    const row = Math.floor(rowFloat);
    const fx = colFloat - col;
    const fy = rowFloat - row;

    const seamX = smoothstep(0.008, 0.022, Math.min(fx, 1 - fx));
    const seamY = smoothstep(0.012, 0.032, Math.min(fy, 1 - fy));
    const panelMask = seamX * seamY;

    // Architectural formwork tie-rod cones in panel corners
    const tieOffsets = [
      [0.14, 0.24],
      [0.86, 0.24],
      [0.14, 0.76],
      [0.86, 0.76],
    ] as const;
    let tieCone = 1;
    for (const [tx, ty] of tieOffsets) {
      const dx = (fx - tx) * 2.0;
      const dy = fy - ty;
      const dist = Math.hypot(dx, dy);
      tieCone = Math.min(tieCone, smoothstep(0.032, 0.068, dist));
    }

    const panelTint = (hash2d(col, row, 349) - 0.5) * 14;
    const base = 224 + panelTint + (cloud - 0.5) * 26 + (streak - 0.5) * 14 - pit * 36;
    const shaded = base * (0.72 + 0.28 * panelMask) * (0.8 + 0.2 * tieCone);
    const height = (0.28 + 0.5 * panelMask * tieCone) + (cloud - 0.5) * 0.14 - pit * 0.28;
    return [shaded, shaded + 1, shaded + 3, height];
  });
}

function createWoodTexture(size: number) {
  const planks = 8;

  return synthesizePixelTexture(size, 1.7, (u, v) => {
    const colFloat = u * planks;
    const plankIndex = Math.floor(colFloat);
    const fx = colFloat - plankIndex;
    const plankSeed = 404 + plankIndex * 37;
    const plankShiftV = hash2d(plankIndex, 1, 419);
    const vShifted = (v + plankShiftV) % 1;

    // Horizontal staggered butt joint every 2 plank lengths
    const buttRow = Math.floor(vShifted * 2);
    const buttFrac = (vShifted * 2) - buttRow;
    const buttGroove = smoothstep(0.008, 0.022, Math.min(buttFrac, 1 - buttFrac));
    const sideGroove = smoothstep(0.03, 0.085, Math.min(fx, 1 - fx));
    const plankMask = sideGroove * buttGroove;

    // Flowing organic wood rings stretched along V
    const warp = tileableFbm(u, vShifted, 8, 2, 3, plankSeed) * 1.4;
    const ringPhase = (fx * 5.2 + warp * 2.6) * Math.PI * 2;
    const rings = Math.sin(ringPhase) * 0.5 + 0.5;
    const fibers = tileableFbm(u, vShifted, 48, 6, 2, plankSeed + 11);

    const plankTone = 212 + (hash2d(plankIndex, buttRow, 433) - 0.5) * 30;
    const grainDelta = (rings - 0.5) * 26 + (fibers - 0.5) * 16;
    const shade = (plankTone + grainDelta) * (0.58 + 0.42 * plankMask);
    const height = (0.16 + 0.64 * plankMask) + (rings - 0.5) * 0.14 + (fibers - 0.5) * 0.08;
    return [shade + 6, shade, shade - 9, height];
  });
}

function createStoneTexture(size: number) {
  const rows = 6;
  const cols = 4;

  return synthesizePixelTexture(size, 2.25, (u, v) => {
    const rockNoise = tileableFbm(u, v, 14, 14, 4, 1212);
    const mineral = periodicNoise(u, v, 84, 84, 1237);
    const warpX = (tileableFbm(u, v, 10, 10, 2, 1249) - 0.5) * 0.06;
    const warpY = (tileableFbm(u + 0.29, v + 0.61, 10, 10, 2, 1259) - 0.5) * 0.045;

    const rowFloat = (v + warpY + 1) % 1 * rows;
    const row = Math.floor(rowFloat);
    const rowFrac = rowFloat - row;
    const rowShift = hash2d(row, 3, 1277) * 0.65;
    const colFloat = ((u + warpX + rowShift + 1) % 1) * cols;
    const col = Math.floor(colFloat);
    const colFrac = colFloat - col;

    const bevelX = smoothstep(0.032, 0.11, Math.min(colFrac, 1 - colFrac));
    const bevelY = smoothstep(0.048, 0.14, Math.min(rowFrac, 1 - rowFrac));
    const blockMask = bevelX * bevelY;

    const blockHash = hash2d(col, row, 1283);
    const blockTint = (hash2d(col + 13, row + 7, 1291) - 0.5) * 16;

    const mortar = 136 + (rockNoise - 0.5) * 24;
    const stoneBase = 176 + blockHash * 54 + (rockNoise - 0.5) * 38 + (mineral - 0.5) * 16;
    const r = mortar + (stoneBase + blockTint - mortar) * blockMask;
    const g = mortar + (stoneBase - mortar) * blockMask;
    const b = mortar + 2 + (stoneBase - blockTint * 0.8 - (mortar + 2)) * blockMask;
    const height = (0.1 + 0.72 * blockMask) + (rockNoise - 0.5) * 0.24 * blockMask + (mineral - 0.5) * 0.05;
    return [r, g, b, height];
  });
}

function createRoofTexture(size: number) {
  const rows = 8;
  const cols = 8;

  return synthesizePixelTexture(size, 2.2, (u, v) => {
    const grit = tileableFbm(u, v, 20, 20, 3, 505);
    const rowFloat = v * rows;
    const row = Math.floor(rowFloat);
    const rowFrac = rowFloat - row;
    const stagger = (row % 2) * 0.5;
    const colFloat = u * cols + stagger;
    const col = Math.floor(colFloat);
    const colFrac = colFloat - col;

    const wrappedCol = ((col % cols) + cols) % cols;
    const wrappedRow = ((row % rows) + rows) % rows;
    const tileHash = hash2d(wrappedCol, wrappedRow, 521);

    // Subtle camber across tile width + stepped vertical overlap lip
    const camber = Math.sin(colFrac * Math.PI) * 0.16;
    const sideGap = smoothstep(0.025, 0.075, Math.min(colFrac, 1 - colFrac));
    const lipDrop = 1 - smoothstep(0.86, 0.99, rowFrac);
    const underShadow = smoothstep(0.0, 0.18, rowFrac);

    const tileShade = 202 + tileHash * 36 + (grit - 0.5) * 22 + camber * 22;
    const shade = tileShade * (0.72 + 0.28 * underShadow) * (0.78 + 0.22 * sideGap) * (0.82 + 0.18 * lipDrop);
    const height = (0.18 + rowFrac * 0.58 + camber) * sideGap * (0.28 + 0.72 * lipDrop) + (grit - 0.5) * 0.08;
    return [shade, shade, shade + 2, height];
  });
}

function createPavementTexture(size: number) {
  const grid = 4;

  return synthesizePixelTexture(size, 1.85, (u, v) => {
    const granite = tileableFbm(u, v, 28, 28, 3, 606);
    const speckle = periodicNoise(u, v, 112, 112, 619);

    const rowFloat = v * grid;
    const row = Math.floor(rowFloat);
    const fy = rowFloat - row;
    const colFloat = u * grid + (row % 2) * 0.5;
    const col = Math.floor(colFloat);
    const fx = colFloat - col;

    const bevelX = smoothstep(0.024, 0.07, Math.min(fx, 1 - fx));
    const bevelY = smoothstep(0.024, 0.07, Math.min(fy, 1 - fy));
    const tileMask = bevelX * bevelY;

    const wrappedCol = ((col % grid) + grid) % grid;
    const tileHash = hash2d(wrappedCol, row, 631);
    const grout = 148 + (granite - 0.5) * 22;
    const slab = 212 + tileHash * 28 + (granite - 0.5) * 20 + (speckle - 0.5) * 14;
    const shade = grout + (slab - grout) * tileMask;
    const height = 0.14 + 0.68 * tileMask + (granite - 0.5) * 0.12 + (speckle - 0.5) * 0.05;
    return [shade, shade + 1, shade + 3, height];
  });
}

function createGrassTexture(size: number) {
  return synthesizePixelTexture(size, 1.5, (u, v) => {
    const meadow = tileableFbm(u, v, 5, 5, 3, 707);
    const clumps = tileableFbm(u, v, 18, 18, 3, 719);
    const blades = tileableFbm(u, v, 64, 24, 2, 733);
    const crisp = periodicNoise(u, v, 128, 64, 751);

    const height = 0.25 + clumps * 0.35 + blades * 0.25 + crisp * 0.15;
    const tone = 212 + (meadow - 0.5) * 32 + (clumps - 0.5) * 24 + (blades - 0.5) * 22;
    const r = tone - 10 + (meadow - 0.5) * 12;
    const g = tone + 10 + (blades - 0.5) * 14;
    const b = tone - 16;
    return [r, g, b, height];
  });
}

function createSolarTexture(size: number) {
  const cols = 6;
  const rows = 4;

  return synthesizePixelTexture(size, 1.4, (u, v) => {
    const colFloat = u * cols;
    const rowFloat = v * rows;
    const fx = colFloat - Math.floor(colFloat);
    const fy = rowFloat - Math.floor(rowFloat);

    // Outer cell frame lines
    const cellMaskX = smoothstep(0.025, 0.055, Math.min(fx, 1 - fx));
    const cellMaskY = smoothstep(0.025, 0.055, Math.min(fy, 1 - fy));
    const cellMask = cellMaskX * cellMaskY;

    // Fine silver busbars inside each silicon wafer
    const busbar = Math.abs(fx - 0.33) < 0.016 || Math.abs(fx - 0.67) < 0.016 ? 1 : 0;
    const sheen = (fx + fy) * 0.5;
    const siliconR = 26 + sheen * 18;
    const siliconG = 58 + sheen * 32;
    const siliconB = 136 + sheen * 52;

    const frameR = 192;
    const frameG = 212;
    const frameB = 236;

    let r = frameR + (siliconR - frameR) * cellMask;
    let g = frameG + (siliconG - frameG) * cellMask;
    let b = frameB + (siliconB - frameB) * cellMask;
    if (busbar && cellMask > 0.6) {
      r = r * 0.35 + 150;
      g = g * 0.35 + 170;
      b = b * 0.35 + 195;
    }
    const height = 0.25 + 0.65 * cellMask - busbar * 0.06;
    return [r, g, b, height];
  });
}

function createMetalTexture(size: number) {
  return synthesizePixelTexture(size, 0.95, (u, v) => {
    // Anisotropic horizontal brushed sheen
    const brushFine = tileableFbm(u, v, 4, 96, 2, 909);
    const brushWide = tileableFbm(u, v, 3, 24, 2, 919);
    const grain = periodicNoise(u, v, 64, 128, 929);
    const shade = 214 + (brushFine - 0.5) * 28 + (brushWide - 0.5) * 18 + (grain - 0.5) * 8;
    const height = 0.45 + (brushFine - 0.5) * 0.28 + (brushWide - 0.5) * 0.14;
    return [shade - 2, shade, shade + 4, height];
  });
}

function createSoilTexture(size: number) {
  return synthesizePixelTexture(size, 2.0, (u, v) => {
    const clods = tileableFbm(u, v, 14, 14, 4, 1010);
    const pebbles = periodicNoise(u, v, 64, 64, 1031);
    const pebbleBoost = pebbles > 0.91 ? (pebbles - 0.91) * 8 : 0;
    const base = 178 + (clods - 0.5) * 62 + pebbleBoost * 55;
    const height = 0.22 + clods * 0.58 + pebbleBoost * 0.25;
    return [base + 14, base - 4, base - 22, height];
  });
}

function createFoliageTexture(size: number) {
  return synthesizePixelTexture(size, 1.75, (u, v) => {
    const clusters = tileableFbm(u, v, 10, 10, 3, 1111);
    const leaves = tileableFbm(u, v, 28, 28, 3, 1129);
    const highlight = smoothstep(0.42, 0.78, leaves);
    const base = 186 + (clusters - 0.5) * 44 + highlight * 42;
    const height = 0.18 + clusters * 0.4 + highlight * 0.42;
    return [base - 14, base + 14, base - 20, height];
  });
}

function createFallbackTexture() {
  const canvasPair = createCanvasPair(32);
  canvasPair.colorContext.fillStyle = '#ffffff';
  canvasPair.colorContext.fillRect(0, 0, 32, 32);
  canvasPair.bumpContext.fillStyle = '#808080';
  canvasPair.bumpContext.fillRect(0, 0, 32, 32);
  return finalizeTexturePair(canvasPair, 1);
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
    color.data.set(pixels.color);
    height.data.set(pixels.height);
    pair.colorContext.putImageData(color, 0, 0);
    pair.bumpContext.putImageData(height, 0, 0);
    const result = finalizeTexturePair(pair);
    organic.set(key, result);
    return result;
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
