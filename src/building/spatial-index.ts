import type { OrientedVolume } from './spatial-reservations';

export function createSpatialIndex<Item extends { volume: OrientedVolume }>(items: readonly Item[], cellSize = 1.5) {
  const cells = new Map<string, Item[]>();
  for (const item of items) {
    for (const key of getCells(item.volume, cellSize)) {
      const occupants = cells.get(key);
      if (occupants) occupants.push(item);
      else cells.set(key, [item]);
    }
  }
  return (region: OrientedVolume) => [...new Set(getCells(region, cellSize).flatMap(key => cells.get(key) ?? []))];
}

function getCells({ centerX, centerZ, halfWidth, halfDepth, rotationY }: OrientedVolume, cellSize: number) {
  const cosine = Math.abs(Math.cos(rotationY));
  const sine = Math.abs(Math.sin(rotationY));
  const extentX = halfWidth * cosine + halfDepth * sine;
  const extentZ = halfWidth * sine + halfDepth * cosine;
  const cells: string[] = [];
  for (let x = Math.floor((centerX - extentX) / cellSize); x <= Math.floor((centerX + extentX) / cellSize); x++) {
    for (let z = Math.floor((centerZ - extentZ) / cellSize); z <= Math.floor((centerZ + extentZ) / cellSize); z++) cells.push(`${x},${z}`);
  }
  return cells;
}
