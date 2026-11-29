import { BoxGeometry } from 'three';
import type { Group } from 'three';
import { createBeveledBox, getArchDimensions } from './geometry';
import type { BuildingContext } from './parts';
import { createFlatWindowProfile, createWindowProfile, extrudeWindowProfile } from './window-profiles';

type ArchContext = Pick<BuildingContext, 'addPart' | 'materials' | 'parameters'>;

export function buildArchedWindow(context: ArchContext, group: Group, width: number, height: number, frameThickness: number) {
  const { addPart, materials } = context;
  const outline = createWindowProfile('arch', width, height, frameThickness);
  const opening = createWindowProfile('arch', width, height);
  const sealOutline = createWindowProfile('arch', width, height, 0.005);
  const glazingInset = Math.min(frameThickness * 0.38, 0.035);
  const sealOpening = createWindowProfile('arch', width, height, -glazingInset);
  const frameBevel = Math.min(frameThickness * 0.17, 0.012);

  addPart(group, extrudeWindowProfile(outline, 0.14, opening, frameBevel), materials.windowFrame, [0, 0, 0.085], undefined, 'WinArchFrame');
  addPart(group, createFlatWindowProfile(sealOutline, sealOpening), materials.darkMetal, [0, 0, 0.125], undefined, 'WinArchSeal', false);
  addPart(group, createFlatWindowProfile(opening), materials.interiorBack, [0, 0, 0.032], undefined, 'WinArchBack', false);
  addPart(group, extrudeWindowProfile(opening, 0.016), materials.glass, [0, 0, 0.099], undefined, 'WinArchGlass', false);

  const { halfWidth, archRise, springLine } = getArchDimensions(width, height);
  const bottom = -height / 2;
  if (context.parameters.hasCurtains) {
    buildArchCurtains(context, group, width, bottom, springLine);
  }
  buildArchGrille(context, group, halfWidth, archRise, springLine, bottom, frameThickness);
  buildArchSill(context, group, width, bottom, frameThickness);
}

function buildArchCurtains({ addPart, materials }: ArchContext, group: Group, width: number, bottom: number, springLine: number) {
  const curtainWidth = width * 0.22;
  const curtainHeight = springLine - bottom - 0.05;
  for (const side of [-1, 1]) {
    const positionX = side * (width / 2 - curtainWidth / 2 - 0.02);
    const name = side < 0 ? 'ArchCurtainL' : 'ArchCurtainR';
    addPart(group, createBeveledBox(curtainWidth, curtainHeight, 0.028, 0.008), materials.curtain,
      [positionX, (bottom + springLine) / 2, 0.058], undefined, name, false);
  }
}

function buildArchGrille(
  { addPart, materials }: ArchContext, group: Group, halfWidth: number, archRise: number,
  springLine: number, bottom: number, frameThickness: number,
) {
  const barWidth = Math.min(frameThickness * 0.52, halfWidth * 0.17, archRise * 0.19, 0.052);
  const barDepth = 0.035;
  const grilleDepth = 0.122;
  addPart(group, new BoxGeometry(halfWidth * 2, barWidth * 1.3, barDepth), materials.windowFrame,
    [0, springLine, grilleDepth], undefined, 'WinArchTransom', false);
  addPart(group, new BoxGeometry(barWidth, springLine - bottom, barDepth), materials.windowFrame,
    [0, (springLine + bottom) / 2, grilleDepth], undefined, 'WinArchMullion', false);

  const angles = archRise >= 0.18 && halfWidth >= 0.24 ? [Math.PI / 5, Math.PI / 2, Math.PI * 4 / 5] : [Math.PI / 2];
  for (const angle of angles) {
    const endX = Math.cos(angle) * (halfWidth - barWidth / 2);
    const rise = Math.sin(angle) * (archRise - barWidth / 2);
    const length = Math.hypot(endX, rise);
    addPart(group, new BoxGeometry(barWidth, length, barDepth), materials.windowFrame,
      [endX / 2, springLine + rise / 2, grilleDepth - 0.003], [0, 0, -Math.atan2(endX, rise)], 'WinArchFanBar', false);
  }
}

function buildArchSill({ addPart, materials }: ArchContext, group: Group, width: number, bottom: number, frameThickness: number) {
  const ledgeWidth = width + frameThickness * 2 + 0.16;
  const ledgeHeight = Math.min(frameThickness * 0.8, 0.065);
  addPart(group, createBeveledBox(ledgeWidth, ledgeHeight, 0.33, 0.009), materials.windowSill,
    [0, bottom - frameThickness, 0.127], undefined, 'WinArchSill', false);
  addPart(group, createBeveledBox(ledgeWidth - 0.085, ledgeHeight * 0.7, 0.244, 0.006), materials.windowSill,
    [0, bottom - frameThickness - ledgeHeight * 0.74, 0.102], undefined, 'WinArchSillApron', false);
}
