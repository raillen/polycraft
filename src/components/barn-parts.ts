import * as Three from 'three';
import { createBeveledBox } from '../building/geometry';
import type { BuildingContext } from '../building/parts';
import { getDoorCenterX } from '../building/placement';
import { normalizeBarn } from '../model/barn';

// Peças próprias do celeiro: silo apoiado, porta do feno e travessas em X.
export function buildBarnParts(context: BuildingContext) {
  const barn = normalizeBarn(context.parameters.barn);
  const { parameters, materials, addPart, buildingGroup } = context;
  const { width, depth, floorHeight, foundationHeight, roofHeight, doorWidth, doorPosition } = parameters;
  const doorCenterX = getDoorCenterX(width, doorWidth, doorPosition);
  const frontZ = depth / 2;

  if (barn.crossBraces) {
    const braceHeight = Math.min(2.4, floorHeight * 0.7);
    for (const side of [-1, 1] as const) {
      const angle = side * Math.atan2(braceHeight, doorWidth * 0.8);
      addPart(buildingGroup, createBeveledBox(Math.hypot(doorWidth * 0.8, braceHeight), 0.09, 0.06, 0.015), materials.woodAccent,
        [doorCenterX, foundationHeight + braceHeight / 2, frontZ + 0.1], [0, 0, angle], `BarnDoorBrace_${side < 0 ? 'A' : 'B'}`, false);
    }
  }

  if (barn.loftDoor) {
    const loftY = foundationHeight + floorHeight + roofHeight * 0.42;
    // A porta do feno vive na face frontal da cobertura, à frente do volume.
    const loftZ = depth / 2 + parameters.roofOverhang + 0.06;
    addPart(buildingGroup, createBeveledBox(1.1, 1.1, 0.08, 0.02), materials.door,
      [0, loftY, loftZ], [0, 0, 0], 'BarnLoftDoor', false);
    addPart(buildingGroup, createBeveledBox(1.3, 0.1, 0.1, 0.015), materials.woodAccent,
      [0, loftY + 0.62, loftZ + 0.04], [0, 0, 0], 'BarnLoftHood', false);
    addPart(buildingGroup, createBeveledBox(0.08, 0.5, 0.08, 0.015), materials.frame,
      [0, loftY + 0.9, loftZ + 0.18], [0.5, 0, 0], 'BarnLoftPulley', false);
  }

  if (barn.silo) {
    // Além do beiral da cobertura: o silo nunca cruza o volume do telhado.
  const siloX = width / 2 + parameters.roofOverhang + 1.7;
    const siloZ = -depth / 4;
    const siloHeight = floorHeight + roofHeight * 0.8;
    addPart(buildingGroup, new Three.CylinderGeometry(1.4, 1.4, siloHeight, 16), materials.accent,
      [siloX, siloHeight / 2, siloZ], [0, 0, 0], 'BarnSilo', true, 0.6);
    addPart(buildingGroup, new Three.CylinderGeometry(1.5, 1.5, 0.18, 16), materials.foundation,
      [siloX, 0.09, siloZ], [0, 0, 0], 'BarnSiloBase', false);
    addPart(buildingGroup, new Three.ConeGeometry(1.5, 1.1, 16), materials.roof,
      [siloX, siloHeight + 0.55, siloZ], [0, 0, 0], 'BarnSiloRoof', true, 0.6);
    for (let ring = 1; ring <= 3; ring++) {
      addPart(buildingGroup, new Three.TorusGeometry(1.42, 0.04, 6, 20), materials.frame,
        [siloX, (siloHeight * ring) / 4, siloZ], [Math.PI / 2, 0, 0], `BarnSiloRing_${ring}`, false);
    }
  }
}