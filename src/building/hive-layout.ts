// Planejamento axial da Casa-colmeia (ficha O06), redesenhado: o favo vive no
// plano VERTICAL XY (hexágono flat-top, aresta inferior apoiada no solo) e cada
// célula é um prisma com profundidade ao longo de Z, face hexagonal para +Z.
// Dados puros: ocupação, vizinhança de arestas, fachada por célula e entrada.
import { createHiveRandom } from '../model/hive';
import type { HiveFacade, HiveVariant } from '../model/hive';

export interface AxialCell {
  q: number;
  r: number;
}

// Hexágono flat-top: normais das arestas em 30° + i*60°. A direção axial de cada
// vizinho aponta para o ponto médio da aresta correspondente no plano XY.
export const hiveFaceDirections: readonly AxialCell[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
];

export function axialKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function cellKey(cell: AxialCell): string {
  return axialKey(cell.q, cell.r);
}

export function compareAxial(first: AxialCell, second: AxialCell): number {
  return first.q - second.q || first.r - second.r;
}

// Plano vertical: x horizontal, y altura. flat-top => colunas a 1.5R, linhas
// deslocadas meio passo vertical.
export function axialToWorld(cell: AxialCell, cellRadius: number): { x: number; y: number } {
  return {
    x: cellRadius * 1.5 * cell.q,
    y: cellRadius * Math.sqrt(3) * (cell.r + cell.q / 2),
  };
}

export function hiveInradius(cellRadius: number): number {
  return (cellRadius * Math.sqrt(3)) / 2;
}

export function hiveFaceAngle(face: number): number {
  return Math.PI / 6 + (face * Math.PI) / 3;
}

export function hiveFaceNormal(face: number): { x: number; y: number } {
  const angle = hiveFaceAngle(face);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

export function hiveNeighbor(cell: AxialCell, face: number): AxialCell {
  const direction = hiveFaceDirections[face] ?? hiveFaceDirections[0]!;
  return { q: cell.q + direction.q, r: cell.r + direction.r };
}

function hexDistance(cell: AxialCell): number {
  return (Math.abs(cell.q) + Math.abs(cell.r) + Math.abs(cell.q + cell.r)) / 2;
}

function planHexagonal(cellCount: number): AxialCell[] {
  const cells: AxialCell[] = [];
  for (let ring = 0; cells.length < cellCount; ring++) {
    const ringCells: AxialCell[] = [];
    const span = ring + 1;
    for (let q = -span; q <= span; q++) {
      for (let r = -span; r <= span; r++) {
        const cell = { q, r };
        if (hexDistance(cell) === ring) ringCells.push(cell);
      }
    }
    ringCells.sort((a, b) => {
      const angleA = Math.atan2(axialToWorld(a, 1).y, axialToWorld(a, 1).x);
      const angleB = Math.atan2(axialToWorld(b, 1).y, axialToWorld(b, 1).x);
      return angleA - angleB || compareAxial(a, b);
    });
    for (const cell of ringCells) {
      if (cells.length >= cellCount) break;
      cells.push(cell);
    }
  }
  return cells;
}

function planAlveolar(cellCount: number): AxialCell[] {
  const columns = Math.max(1, Math.ceil(Math.sqrt(cellCount)));
  const cells: AxialCell[] = [];
  for (let row = 0; cells.length < cellCount; row++) {
    for (let column = 0; column < columns && cells.length < cellCount; column++) {
      cells.push({ q: column, r: row - Math.floor(column / 2) });
    }
  }
  return cells;
}

function planClustered(cellCount: number, seed: number): AxialCell[] {
  const random = createHiveRandom(seed);
  const cells: AxialCell[] = [{ q: 0, r: 0 }];
  const occupied = new Set([cellKey(cells[0]!)]);
  while (cells.length < cellCount) {
    const frontier: AxialCell[] = [];
    const seen = new Set<string>();
    for (const cell of cells) {
      for (let face = 0; face < 6; face++) {
        const neighbor = hiveNeighbor(cell, face);
        const key = cellKey(neighbor);
        if (occupied.has(key) || seen.has(key)) continue;
        seen.add(key);
        frontier.push(neighbor);
      }
    }
    if (frontier.length === 0) break;
    const picked = frontier[Math.floor(random() * frontier.length)] ?? frontier[0]!;
    cells.push(picked);
    occupied.add(cellKey(picked));
  }
  return cells;
}

export function planHiveCells(variant: HiveVariant, cellCount: number, seed: number): AxialCell[] {
  if (variant === 'hexagonal') return planHexagonal(cellCount);
  if (variant === 'alveolar') return planAlveolar(cellCount);
  return planClustered(cellCount, seed);
}

export function hiveCellSet(cells: readonly AxialCell[]): Map<string, AxialCell> {
  return new Map(cells.map(cell => [cellKey(cell), cell]));
}

export function hiveNeighborInSet(set: Map<string, AxialCell>, cell: AxialCell, face: number): AxialCell | undefined {
  return set.get(cellKey(hiveNeighbor(cell, face)));
}

// Deslocamento vertical para que a aresta inferior da célula mais baixa toque o
// solo (y=0). Hexágono flat-top tem base plana => apoio estável.
export function hiveGroundOffset(cells: readonly AxialCell[], cellRadius: number): number {
  const inradius = hiveInradius(cellRadius);
  const lowest = cells.reduce((min, cell) => Math.min(min, axialToWorld(cell, cellRadius).y), Infinity);
  return -(lowest - inradius);
}

// Célula de entrada: a mais baixa do favo (térreo), cuja face frontal recebe a
// porta de vidro.
export function selectHiveEntry(cells: readonly AxialCell[], cellRadius: number): AxialCell {
  return cells.reduce((best, cell) =>
    axialToWorld(cell, cellRadius).y < axialToWorld(best, cellRadius).y ? cell : best, cells[0] ?? { q: 0, r: 0 });
}

// Fachada por célula, determinística por seed e pelas proporções de vidro/jardim.
// A célula de entrada é sempre vidro (com porta). As demais sorteiam entre
// vidro, jardim, ripado, brise e sólido.
export function selectHiveFacades(
  cells: readonly AxialCell[],
  entry: AxialCell,
  glassRatio: number,
  gardenRatio: number,
  seed: number,
): Map<string, HiveFacade> {
  const random = createHiveRandom(seed);
  const facades = new Map<string, HiveFacade>();
  for (const cell of cells) {
    if (cellKey(cell) === cellKey(entry)) {
      facades.set(cellKey(cell), 'glass');
      continue;
    }
    const draw = random();
    if (draw < glassRatio) facades.set(cellKey(cell), 'glass');
    else if (draw < glassRatio + gardenRatio) facades.set(cellKey(cell), 'garden');
    else {
      const rest = random();
      facades.set(cellKey(cell), rest < 0.4 ? 'slats' : rest < 0.7 ? 'louvers' : 'solid');
    }
  }
  return facades;
}

// Conectividade por BFS: toda célula alcançável a partir da primeira.
export function hiveCellsConnected(cells: readonly AxialCell[]): boolean {
  if (cells.length === 0) return false;
  const set = hiveCellSet(cells);
  const visited = new Set([cellKey(cells[0]!)]);
  const queue = [cells[0]!];
  while (queue.length > 0) {
    const cell = queue.shift()!;
    for (let face = 0; face < 6; face++) {
      const neighbor = hiveNeighborInSet(set, cell, face);
      if (!neighbor) continue;
      const key = cellKey(neighbor);
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push(neighbor);
    }
  }
  return visited.size === cells.length;
}

// Largura/meia-altura útil do hexágono flat-top em uma coordenada, para recortar
// ripas, brises, mullions e piso dentro da abertura (sem vazar das bordas).
export function hiveHalfHeightAt(cellRadius: number, x: number): number {
  const inradius = hiveInradius(cellRadius);
  const beyond = Math.max(0, Math.abs(x) - cellRadius / 2);
  return inradius * (1 - beyond / (cellRadius / 2));
}

export function hiveHalfWidthAt(cellRadius: number, y: number): number {
  const inradius = hiveInradius(cellRadius);
  return cellRadius - (Math.abs(y) / inradius) * (cellRadius / 2);
}
