import * as Three from 'three';
import { createBeveledBox } from '../building/geometry';
import type { BuildingContext } from '../building/parts';
import { getDoorCenterX } from '../building/placement';
import { normalizeCafe } from '../model/cafe';

export interface OutdoorSeatingConfig {
  outdoorSeating: boolean;
  umbrellas: boolean;
  tables: number;
}

// Mesas externas compartilhadas (cafeteria e taverna): ficam nas faixas laterais da frente,
// preservando o corredor central de acesso à porta.
export function buildOutdoorSeating(context: BuildingContext, seatingOverride?: OutdoorSeatingConfig) {
  const cafe = seatingOverride ?? normalizeCafe(context.parameters.cafe);
  if (!cafe.outdoorSeating || cafe.tables === 0) return;
  const { parameters, materials, addPart, buildingGroup } = context;
  const { width, depth, basePadding, doorWidth, doorPosition } = parameters;
  if (basePadding < 1.8) return;
  const doorCenterX = getDoorCenterX(width, doorWidth, doorPosition);
  const corridorHalf = doorWidth / 2 + 0.9;
  const frontZ = depth / 2 + Math.min(basePadding - 0.7, 1.6);
  const rows = basePadding >= 3.6 ? 3 : basePadding >= 3 ? 2 : 1;
  const perSide = Math.ceil(cafe.tables / 2);
  let placed = 0;

  for (let row = 0; row < rows && placed < cafe.tables; row++) {
    const rowZ = frontZ + row * 1.25;
    if (rowZ > depth / 2 + basePadding - 0.5) break;
    for (const side of [-1, 1] as const) {
      const zoneLeft = side < 0 ? -width / 2 + 0.7 : doorCenterX + corridorHalf + 0.5;
      const zoneRight = side < 0 ? doorCenterX - corridorHalf - 0.5 : width / 2 - 0.7;
      const zoneWidth = zoneRight - zoneLeft;
      if (zoneWidth < 1.1) continue;
      const count = Math.min(perSide, Math.max(1, Math.floor(zoneWidth / 1.5)));
      for (let index = 0; index < count && placed < cafe.tables; index++) {
        const centerX = zoneLeft + ((index + 0.5) / count) * zoneWidth;
        const suffix = `${side < 0 ? 'L' : 'R'}_${row}_${index}`;
        addPart(buildingGroup, createBeveledBox(0.82, 0.06, 0.82, 0.02), materials.woodAccent,
          [centerX, 0.74, rowZ], [0, 0, 0], `OutdoorTable_${suffix}`, false);
        addPart(buildingGroup, new Three.CylinderGeometry(0.05, 0.07, 0.72, 8), materials.frame,
          [centerX, 0.36, rowZ], [0, 0, 0], `OutdoorTableLeg_${suffix}`, false);
        // Cadeiras de frente para a mesa: o encosto fica no lado externo,
        // nunca cruzando o tampo ou o pé do guarda-sol.
        for (const chairSide of [-1, 1] as const) {
          const chairX = centerX + chairSide * 0.78;
          addPart(buildingGroup, createBeveledBox(0.4, 0.05, 0.4, 0.015), materials.woodAccent,
            [chairX, 0.45, rowZ], [0, 0, 0], `OutdoorChair_${suffix}_${chairSide < 0 ? 'A' : 'B'}`, false);
          addPart(buildingGroup, createBeveledBox(0.05, 0.5, 0.4, 0.015), materials.woodAccent,
            [chairX + chairSide * 0.24, 0.7, rowZ], [0, 0, 0], `OutdoorChairBack_${suffix}_${chairSide < 0 ? 'A' : 'B'}`, false);
          for (const legZ of [-0.16, 0.16] as const) {
            addPart(buildingGroup, createBeveledBox(0.05, 0.45, 0.05, 0.01), materials.frame,
              [chairX + chairSide * 0.15, 0.225, rowZ + legZ], [0, 0, 0], `OutdoorChairLeg_${suffix}_${chairSide < 0 ? 'A' : 'B'}_${legZ < 0 ? 'A' : 'B'}`, false);
          }
        }
        if (cafe.umbrellas) {
          // O pé do guarda-sol é partido no tampo: não atravessa a mesa.
          addPart(buildingGroup, new Three.CylinderGeometry(0.035, 0.045, 0.68, 8), materials.frame,
            [centerX, 0.34, rowZ], [0, 0, 0], `OutdoorUmbrellaPoleLower_${suffix}`, false);
          addPart(buildingGroup, new Three.CylinderGeometry(0.035, 0.035, 1.4, 8), materials.frame,
            [centerX, 1.5, rowZ], [0, 0, 0], `OutdoorUmbrellaPoleUpper_${suffix}`, false);
          addPart(buildingGroup, new Three.ConeGeometry(1.05, 0.42, 8), materials.awningStripe ?? materials.white,
            [centerX, 2.3, rowZ], [0, 0, 0], `OutdoorUmbrella_${suffix}`, false);
        }
        placed++;
      }
    }
  }
}