import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { normalizeSignText } from '../model/signs';
import type { SignPlacement, SignStyle } from '../model/signs';
import { createPlacedGroup, placeBeam, placeBox } from './architectural-parts';
import type { BuildingContext, FloorPlacement } from './parts';
import type { RoofAdjustment, RoofDimensions, RoofFootprint, RoofReservation } from './roof-surface';
import { isRoofFootprintAvailable, recordRoofAdjustment, roofFootprint } from './roof-surface';
import {
  buildLetterSign, fitSignTypography, getNaturalSignPanelWidth, signPanelPadding,
} from './sign-font';
import type { SignTypography } from './sign-font';
import type { FacadeAdjustment, WallObstacle, WallReservation } from './wall-layout';
import { fitWidestWallSpan, getWallBlockers, getWallObstacles } from './wall-layout';

const signPanelHeight = 0.52;
const signPanelDepth = 0.12;
const minimumSignWidth = 0.4;

export interface SignLayout {
  typography: SignTypography;
  panelWidth: number;
  panelHeight: number;
  centerX: number;
  centerY: number;
  centerZ: number;
  rotationY: number;
  mountDepth: number;
  style: SignStyle;
  placement: SignPlacement;
}

export interface FacadeSignPlan {
  layout: SignLayout;
  reservation: WallReservation;
  adjustment?: FacadeAdjustment;
}

export function buildRoofSign(
  context: BuildingContext,
  roof: RoofDimensions,
  architecture: ArchitectureOptions,
  reserved: RoofReservation[],
  adjustments: RoofAdjustment[],
) {
  const text = normalizeSignText(architecture.signText);
  if (!text) return;
  const maximumWidth = Math.min(6.2, roof.width * 0.78);
  const preferredWidth = Math.min(getNaturalSignPanelWidth(text), maximumWidth);
  const outerEdgeZ = roof.depth / 2 + roof.overhang;
  const frontZ = outerEdgeZ + signPanelDepth / 2 + 0.1;
  const mountDepth = frontZ - outerEdgeZ;
  const footprintDepth = 0.32;
  const intended = roofFootprint({ positionX: 0, positionZ: frontZ }, preferredWidth, footprintDepth);
  const candidates = createRoofSignCandidates(roof, frontZ, footprintDepth, preferredWidth, text, reserved);
  const selected = candidates
    .sort((first, second) => second.panelWidth - first.panelWidth || Math.abs(first.centerX) - Math.abs(second.centerX))[0];
  if (!selected) {
    recordRoofAdjustment(adjustments, intended, 'sign', reserved);
    return;
  }

  const footprint = roofFootprint({ positionX: selected.centerX, positionZ: frontZ }, selected.panelWidth, footprintDepth);
  recordRoofAdjustment(adjustments, intended, 'sign', reserved, footprint, selected.panelWidth < preferredWidth - 0.001);
  reserved.push({ ...footprint, source: 'sign' });
  buildSign(context, {
    typography: selected.typography,
    panelWidth: selected.panelWidth,
    panelHeight: signPanelHeight,
    centerX: selected.centerX,
    centerY: roof.roofBaseY + 0.29,
    centerZ: frontZ,
    rotationY: 0,
    mountDepth,
    style: architecture.signStyle,
    placement: 'roof',
  });
}

export function planFacadeSign(
  floor: FloorPlacement,
  parameters: BuildingParameters,
  architecture: ArchitectureOptions,
  obstacles: readonly WallObstacle[],
): FacadeSignPlan | undefined {
  const preferredHeight = floor.index === 0 && architecture.hasPorch ? parameters.floorHeight * 0.58 : parameters.floorHeight - 0.48;
  const minimumHeight = signPanelHeight / 2 + 0.12;
  const maximumHeight = parameters.floorHeight - signPanelHeight / 2 - 0.12;
  const sampledHeights = Array.from(
    { length: Math.max(1, Math.ceil((maximumHeight - minimumHeight) / 0.18)) },
    (_, index) => minimumHeight + index * 0.18,
  );
  const centerHeights = [...new Set([preferredHeight, maximumHeight, ...sampledHeights])]
    .map(height => Math.max(minimumHeight, Math.min(maximumHeight, height)));
  const candidates = centerHeights
    .map(centerHeight => createFacadeSignCandidate(floor, architecture, obstacles, centerHeight))
    .filter((candidate): candidate is FacadeSignCandidate => candidate !== undefined);
  const valid = candidates.filter(candidate => candidate.plan.adjustment?.change !== 'omitted')
    .sort((first, second) => second.plan.layout.panelWidth - first.plan.layout.panelWidth
      || Math.abs(first.plan.layout.centerX) - Math.abs(second.plan.layout.centerX)
      || Math.abs(first.centerHeight - preferredHeight) - Math.abs(second.centerHeight - preferredHeight));
  return (valid[0] ?? candidates[0])?.plan;
}

interface FacadeSignCandidate {
  plan: FacadeSignPlan;
  centerHeight: number;
}

function createFacadeSignCandidate(
  floor: FloorPlacement,
  architecture: ArchitectureOptions,
  obstacles: readonly WallObstacle[],
  centerHeight: number,
): FacadeSignCandidate | undefined {
  const text = normalizeSignText(architecture.signText);
  if (!text) return undefined;
  const isHanging = architecture.signPlacement === 'hanging';
  const bottom = centerHeight - signPanelHeight / 2;
  const top = centerHeight + signPanelHeight / 2;
  const depth = { minimum: 0, maximum: isHanging ? 0.95 : 0.2 };
  const relevantObstacles = getWallObstacles(obstacles, { minimum: bottom, maximum: top }, depth, 0.1);
  const preferredWidth = Math.min(getNaturalSignPanelWidth(text), floor.width * 0.72, 5.8);
  const wall = { left: -floor.width / 2 + 0.22, right: floor.width / 2 - 0.22 };
  const fitted = fitWidestWallSpan(wall, relevantObstacles, 0.14, preferredWidth);
  const preferredSpan = { left: -preferredWidth / 2, right: preferredWidth / 2, bottom, top };
  if (fitted.width < minimumSignWidth) {
    return {
      centerHeight,
      plan: {
        layout: createUnavailableLayout(floor, centerHeight, isHanging, architecture),
        reservation: { left: 0, right: 0, source: 'sign', vertical: { minimum: bottom, maximum: top }, depth },
        adjustment: {
          source: 'sign', side: 'front', preferred: preferredSpan, change: 'omitted',
          blockers: getWallBlockers(preferredSpan, relevantObstacles, 0.1),
        },
      },
    };
  }

  const typography = fitSignTypography(text, fitted.width - signPanelPadding * 2);
  if (!typography) return undefined;
  const panelWidth = typography.width + signPanelPadding * 2;
  const layout: SignLayout = {
    typography,
    panelWidth,
    panelHeight: signPanelHeight,
    centerX: fitted.centerX,
    centerY: floor.baseY + centerHeight,
    centerZ: floor.depth / 2 + (isHanging ? 0.62 : 0.09),
    rotationY: 0,
    mountDepth: isHanging ? 0.62 : 0.09,
    style: architecture.signStyle,
    placement: architecture.signPlacement,
  };
  const reservation: WallReservation = {
    left: fitted.centerX - panelWidth / 2,
    right: fitted.centerX + panelWidth / 2,
    source: 'sign',
    vertical: { minimum: bottom, maximum: top },
    depth,
  };
  const wasAdjusted = Math.abs(fitted.centerX) > 0.001 || panelWidth < preferredWidth - 0.001 || typography.text !== text;
  return {
    centerHeight,
    plan: {
      layout,
      reservation,
      ...(wasAdjusted && {
        adjustment: {
          source: 'sign', side: 'front', preferred: preferredSpan,
          change: panelWidth < preferredWidth - 0.001 ? 'narrowed' : 'relocated',
          blockers: getWallBlockers(preferredSpan, relevantObstacles, 0.1),
        },
      }),
    },
  };
}

export function buildFacadeSign(context: BuildingContext, plan: FacadeSignPlan) {
  if (plan.adjustment?.change !== 'omitted') buildSign(context, plan.layout);
}

function createRoofSignCandidates(
  roof: RoofDimensions,
  frontZ: number,
  footprintDepth: number,
  preferredWidth: number,
  text: string,
  reserved: RoofReservation[],
) {
  const widths = [...new Set([preferredWidth, preferredWidth * 0.82, preferredWidth * 0.64, preferredWidth * 0.48])]
    .filter(width => width >= minimumSignWidth);
  const maximumCenterX = roof.width / 2 + roof.overhang - 0.08;
  const centers = [0, roof.width * 0.18, -roof.width * 0.18, roof.width * 0.32, -roof.width * 0.32]
    .map(center => Math.max(-maximumCenterX, Math.min(maximumCenterX, center)));
  const candidates: Array<{ centerX: number; panelWidth: number; typography: SignTypography; footprint: RoofFootprint }> = [];
  for (const availableWidth of widths) {
    const typography = fitSignTypography(text, availableWidth - signPanelPadding * 2);
    if (!typography) continue;
    const panelWidth = typography.width + signPanelPadding * 2;
    for (const centerX of centers) {
      const footprint = roofFootprint({ positionX: centerX, positionZ: frontZ }, panelWidth, footprintDepth);
      const withinRoof = footprint.left >= -maximumCenterX && footprint.right <= maximumCenterX;
      if (withinRoof && isRoofFootprintAvailable(reserved, footprint)) candidates.push({ centerX, panelWidth, typography, footprint });
    }
  }
  return candidates;
}

function createUnavailableLayout(
  floor: FloorPlacement,
  centerHeight: number,
  isHanging: boolean,
  architecture: ArchitectureOptions,
): SignLayout {
  return {
    typography: { text: normalizeSignText(architecture.signText), cellSize: 0, width: 0 },
    panelWidth: 0,
    panelHeight: signPanelHeight,
    centerX: 0,
    centerY: floor.baseY + centerHeight,
    centerZ: floor.depth / 2 + (isHanging ? 0.62 : 0.09),
    rotationY: 0,
    mountDepth: isHanging ? 0.62 : 0.09,
    style: architecture.signStyle,
    placement: architecture.signPlacement,
  };
}

function buildSign(context: BuildingContext, layout: SignLayout) {
  const sign = createPlacedGroup(context, [layout.centerX, layout.centerY, layout.centerZ], layout.rotationY);
  const panelMaterial = layout.style === 'wood' ? context.materials.woodAccent
    : layout.style === 'metal' ? context.materials.equipmentMetal : context.materials.frame;
  const letterMaterial = layout.style === 'neon' ? context.materials.signLetter ?? context.materials.white
    : layout.style === 'wood' ? context.materials.darkMetal : context.materials.frame;
  placeBox(sign, 'SignPanel', panelMaterial, [layout.panelWidth, layout.panelHeight, signPanelDepth], [0, 0, 0]);
  if (layout.placement === 'hanging') {
    for (const side of [-1, 1]) {
      placeBeam(sign, 'SignBracket', context.materials.metal,
        [side * layout.panelWidth * 0.32, layout.panelHeight * 0.32, -layout.mountDepth],
        [side * layout.panelWidth * 0.32, layout.panelHeight * 0.32, -signPanelDepth / 2], 0.035);
    }
  } else if (layout.placement === 'roof') {
    for (const side of [-1, 1]) {
      placeBeam(sign, 'SignBracket', context.materials.metal,
        [side * layout.panelWidth * 0.32, 0, -layout.mountDepth + 0.02],
        [side * layout.panelWidth * 0.32, 0, -signPanelDepth / 2], 0.035);
      placeBox(sign, 'SignSupport', context.materials.frame,
        [0.07, 0.45, 0.1], [side * layout.panelWidth * 0.32, -layout.panelHeight / 2 - 0.2, -layout.mountDepth + 0.02]);
    }
  } else {
    placeBox(sign, 'SignMount', context.materials.metal,
      [layout.panelWidth * 0.7, layout.panelHeight * 0.7, 0.06], [0, 0, -signPanelDepth / 2 - 0.02]);
  }
  buildLetterSign(createPlacedGroup(sign, [0, 0, signPanelDepth / 2 + 0.018]),
    'SignLetter', layout.typography.text, letterMaterial, layout.typography.cellSize);
}
