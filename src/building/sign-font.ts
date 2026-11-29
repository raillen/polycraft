import type { Material } from 'three';
import type { BuildingContext } from './parts';
import { placeBox } from './architectural-parts';
import { normalizeSignText } from '../model/signs';

const signGlyphs = {
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
  '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
} as const;

type SignGlyph = keyof typeof signGlyphs;

export interface SignTypography {
  text: string;
  cellSize: number;
  width: number;
}

const preferredCellSize = 0.07;
const minimumCellSize = 0.04;
export const signPanelPadding = 0.18;

export function getSignTextColumns(value: string) {
  const text = normalizeSignText(value);
  if (!text) return 0;
  return Array.from(text).reduce((width, character) => width + getGlyphWidth(character) + 1, -1);
}

export function getNaturalSignPanelWidth(value: string) {
  return getSignTextColumns(value) * preferredCellSize + signPanelPadding * 2;
}

export function fitSignTypography(value: string, availableWidth: number): SignTypography | undefined {
  const normalized = normalizeSignText(value);
  if (!normalized || availableWidth <= 0) return undefined;
  let text = normalized;
  let columns = getSignTextColumns(text);
  let cellSize = Math.min(preferredCellSize, availableWidth / columns);
  if (cellSize < minimumCellSize) {
    text = truncateSignText(text, availableWidth);
    columns = getSignTextColumns(text);
    if (!text || columns * minimumCellSize > availableWidth) return undefined;
    cellSize = minimumCellSize;
  }
  return { text, cellSize, width: columns * cellSize };
}

export function buildLetterSign(
  context: BuildingContext,
  name: string,
  value: string,
  material: Material,
  cellSize: number,
) {
  const text = normalizeSignText(value);
  const totalCells = getSignTextColumns(text);
  let characterStart = -totalCells * cellSize / 2;
  for (const character of text) {
    const glyph = getGlyph(character);
    for (const [row, pixels] of glyph.entries()) {
      let runStart = -1;
      for (let column = 0; column <= pixels.length; column++) {
        const isFilled = column < pixels.length && pixels[column] === '1';
        if (isFilled && runStart === -1) runStart = column;
        if (!isFilled && runStart !== -1) {
          const runWidth = column - runStart;
          placeBox(context, name, material, [runWidth * cellSize, cellSize, 0.028],
            [characterStart + (runStart + runWidth / 2) * cellSize, (3 - row) * cellSize, 0]);
          runStart = -1;
        }
      }
    }
    characterStart += (getGlyphWidth(character) + 1) * cellSize;
  }
}

function getGlyph(character: string): readonly string[] {
  return signGlyphs[character as SignGlyph] ?? signGlyphs[' '];
}

function getGlyphWidth(character: string) {
  return getGlyph(character)[0]?.length ?? 3;
}

function truncateSignText(value: string, availableWidth: number) {
  let text = value;
  while (text.length > 1) {
    const candidate = text.slice(0, -1).trimEnd() + '...';
    if (getSignTextColumns(candidate) * minimumCellSize <= availableWidth) return candidate;
    text = text.slice(0, -1).trimEnd();
  }
  return '';
}
