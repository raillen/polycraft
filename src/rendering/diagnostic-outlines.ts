import { MathUtils, Vector3 } from 'three';
import type { BuildingDiagnostics, FloorDiagnostics } from '../building/diagnostics';
import { stairWidth } from '../building/stair-layout';
import type { StairPlan, StairResolution } from '../building/stair-layout';
import type { RoofAdjustment, RoofFootprint, RoofReservationSource } from '../building/roof-surface';
import { getFloorWalls } from '../building/wall-layout';
import type { BayWindowRejection, FacadeAdjustment, OpeningKind, WallCutout, WallReservationSource, WallSide, WallSpan } from '../building/wall-layout';
import { getWindowCutout } from '../building/window-profiles';
import type { FacadePoint } from '../building/window-profiles';
import type { ShutterAdjustment } from '../building/window-shutter-layout';
import type { EntranceAdjustment } from '../building/entrance-layout';
import { getEntranceProfile, hasCurvedEntrance } from '../building/entrance-layout';
import type { OrientedVolume } from '../building/spatial-reservations';
import type { GarageMotion } from '../building/garage-motion';
import type { BuildingParameters } from '../model/parameters';

export type DiagnosticKind = 'opening' | 'reservation' | 'rejected' | 'roof' | 'connector';
export type DiagnosticSource = OpeningKind | WallReservationSource | RoofReservationSource
  | 'ordinary-window' | 'circulation' | 'external-stair' | 'balcony-platform' | 'shutter'
  | 'porch-column' | 'interior-wall' | 'garage-door';

export interface DiagnosticEntry {
  kind: DiagnosticKind;
  source: DiagnosticSource;
  wall?: { side: WallSide; floorNumber: number };
  rejection?: BayWindowRejection;
  roofAdjustment?: RoofAdjustment;
  facadeAdjustment?: FacadeAdjustment;
  shutterAdjustment?: ShutterAdjustment;
  entranceAdjustment?: EntranceAdjustment;
  garageAdjustment?: GarageMotion;
  stairDoorAdjustment?: 'reversed' | 'omitted';
  stair?: { side: StairPlan['side']; direction: StairPlan['direction']; blockers: StairResolution['blockers'];
    installed: boolean; hasAlternative: boolean };
}

export interface DiagnosticOutline extends DiagnosticEntry {
  points: Vector3[];
  facing?: Vector3;
}

export function getDiagnosticOutlines(parameters: BuildingParameters, diagnostics: BuildingDiagnostics): DiagnosticOutline[] {
  const outlines: DiagnosticOutline[] = [];
  for (const floor of diagnostics.floors) appendFloorOutlines(outlines, parameters, floor);
  appendRoofOutlines(outlines, diagnostics.roof);
  if (diagnostics.stair) appendStairOutlines(outlines, diagnostics.stair);
  const garage = diagnostics.garage;
  if (garage?.blockedPose) {
    const { centerX, centerZ, halfWidth, rotationY, vertical } = garage.blockedPose;
    const points = rectangle({ left: vertical.minimum, right: vertical.maximum, bottom: -halfWidth, top: halfWidth })
      .map(([x, along]) => new Vector3(x, centerX + along * Math.cos(rotationY), centerZ - along * Math.sin(rotationY)));
    outlines.push({ kind: 'rejected', source: 'garage-door', points, garageAdjustment: garage,
      wall: { side: 'front', floorNumber: 1 }, facing: new Vector3(0, 0, 1) });
  }
  return outlines;
}

function appendFloorOutlines(
  outlines: DiagnosticOutline[], parameters: BuildingParameters,
  { floor, openings, windows, reservations, bayCirculation, rejectedBayWindow, facadePlacementAdjustments,
    shutterAdjustments, entranceAdjustments }: FloorDiagnostics,
) {
  const walls = getFloorWalls(floor);
  for (const side of ['front', 'back', 'right', 'left'] as const) {
    const { length, rotationY, centerX, centerZ } = walls[side];
    const cosine = Math.cos(rotationY);
    const sine = Math.sin(rotationY);
    const facing = new Vector3(sine, 0, cosine);
    function addOutline(
      kind: DiagnosticKind, source: DiagnosticSource, contour: FacadePoint[],
      adjustment?: Pick<DiagnosticEntry, 'rejection' | 'facadeAdjustment' | 'stairDoorAdjustment'>,
    ) {
      const points = contour.map(([horizontal, vertical]) => new Vector3(
        centerX + horizontal * cosine + 0.09 * sine,
        floor.baseY + vertical,
        floor.offsetZ + centerZ - horizontal * sine + 0.09 * cosine,
      ));
      outlines.push({ kind, source, wall: { side, floorNumber: floor.index + 1 }, ...adjustment, points, facing });
    }

    for (const opening of openings[side]) {
      const contour = opening.kind === 'entrance' && hasCurvedEntrance(parameters.doorType)
        ? getEntranceProfile(opening.right - opening.left, opening.top - opening.bottom, 0, parameters.doorType)
          .map(({ x, y }): FacadePoint => [x + (opening.left + opening.right) / 2, y + (opening.bottom + opening.top) / 2])
        : rectangle(opening);
      addOutline('opening', opening.kind, contour);
      if (opening.kind === 'stairs' && opening.stairDoor?.side !== -1) {
        addOutline('rejected', 'stairs', contour, { stairDoorAdjustment: opening.stairDoor ? 'reversed' : 'omitted' });
      }
    }
    for (const window of windows[side]) addOutline('opening', 'ordinary-window', getWindowCutout(parameters, window));
    for (const span of reservations[side]) {
      const contour = projectWallSpan(span, length, Math.max(0.02, span.vertical?.minimum ?? 0),
        Math.min(parameters.floorHeight - 0.02, span.vertical?.maximum ?? parameters.floorHeight));
      if (contour) addOutline('reservation', span.source, contour);
    }
    for (const facadeAdjustment of facadePlacementAdjustments.filter(adjustment => adjustment.side === side)) {
      const { left, right, bottom, top } = facadeAdjustment.preferred;
      const contour = facadeAdjustment.source === 'ordinary-window' ? getWindowCutout(parameters, {
        centerX: (left + right) / 2, centerY: (bottom + top) / 2, width: right - left, height: top - bottom,
        subdivisions: 1, allowFlowerBox: false,
      }) : rectangle(facadeAdjustment.preferred);
      addOutline('rejected', facadeAdjustment.source, contour, { facadeAdjustment });
    }
    function getRotatedContour(blockedPose: OrientedVolume) {
      const shutterCosine = Math.cos(blockedPose.rotationY);
      const shutterSine = Math.sin(blockedPose.rotationY);
      const contour = rectangle({ left: -blockedPose.halfWidth, right: blockedPose.halfWidth,
        bottom: blockedPose.vertical.minimum, top: blockedPose.vertical.maximum });
      return contour.map(([localX, vertical]) => {
        const horizontal = blockedPose.centerX + localX * shutterCosine;
        const depth = blockedPose.centerZ - localX * shutterSine;
        return new Vector3(centerX + horizontal * cosine + depth * sine, floor.baseY + vertical,
          floor.offsetZ + centerZ - horizontal * sine + depth * cosine);
      });
    }
    for (const adjustment of shutterAdjustments) {
      if (adjustment.side !== side) continue;
      outlines.push({ kind: 'rejected', source: 'shutter', wall: { side, floorNumber: floor.index + 1 },
        points: getRotatedContour(adjustment.blockedPose), facing, shutterAdjustment: adjustment });
    }
    if (side !== 'front') continue;
    for (const adjustment of entranceAdjustments) {
      outlines.push({ kind: 'rejected', source: 'entrance', wall: { side, floorNumber: floor.index + 1 },
        points: getRotatedContour(adjustment.blockedPose), facing, entranceAdjustment: adjustment });
    }
    for (const span of bayCirculation ?? []) {
      const contour = projectWallSpan(span, length, parameters.floorHeight * 0.34, parameters.floorHeight * 0.83);
      if (contour) addOutline('reservation', 'circulation', contour);
    }
    if (rejectedBayWindow) addOutline('rejected', 'bay', rectangle(rejectedBayWindow.position), { rejection: rejectedBayWindow });
  }
}

function projectWallSpan(span: WallSpan, length: number, bottom: number, top: number) {
  const left = Math.max(-length / 2, span.left);
  const right = Math.min(length / 2, span.right);
  return right > left && top > bottom ? rectangle({ left, right, bottom, top }) : undefined;
}

function appendRoofOutlines(outlines: DiagnosticOutline[], { footprints, adjustments, sample, baseY, offsetZ }: BuildingDiagnostics['roof']) {
  function getRoofContour({ left, right, back, front }: RoofFootprint) {
    const corners = rectangle({ left, right, bottom: back, top: front });
    const edges = corners.flatMap(([x, z], index) => {
      const [endX, endZ] = corners[(index + 1) % corners.length]!;
      return Array.from({ length: 6 }, (_, step): FacadePoint =>
        [MathUtils.lerp(x, endX, step / 6), MathUtils.lerp(z, endZ, step / 6)]);
    });
    return edges.map(([x, z]) => new Vector3(x, (sample(x, z)?.height ?? baseY) + 0.08, offsetZ + z));
  }
  for (const footprint of footprints) outlines.push({ kind: 'roof', source: footprint.source, points: getRoofContour(footprint) });
  for (const adjustment of adjustments) outlines.push({
    kind: 'rejected', source: adjustment.source, roofAdjustment: adjustment, points: getRoofContour(adjustment.preferred),
  });
}

function appendStairOutlines(outlines: DiagnosticOutline[], { plan, preferred, blockers }: StairResolution) {
  function addStairOutline(candidate: StairPlan, installed: boolean) {
    const { centerX, bridgeAnchor, rise, upperZ, lowerZ, landingZ, direction, side } = candidate;
    const innerX = centerX - (side === 'right' ? 1 : -1) * stairWidth / 2;
    const outerX = centerX + (side === 'right' ? 1 : -1) * stairWidth / 2;
    const end = lowerZ + direction * 0.92;
    const rear = 2 * landingZ - upperZ;
    const elevation = rise + 0.08;
    const contour = [[bridgeAnchor, elevation, rear], [outerX, elevation, rear], [outerX, elevation, upperZ],
      [outerX, 0.08, lowerZ], [outerX, 0.08, end], [innerX, 0.08, end], [innerX, 0.08, lowerZ],
      [innerX, elevation, upperZ], [bridgeAnchor, elevation, upperZ]];
    const routes = candidate.route ? candidate.route.rails.map(rail => rail.map(([x, y, z]) => [x, y - 0.8, z] as const)) : [contour];
    for (const route of routes) {
      const points = route.map(([x, y, z]) => new Vector3(x, y, z));
      outlines.push({ kind: installed ? 'connector' : 'rejected', source: 'external-stair', points,
        stair: { side, direction, blockers: installed ? [] : blockers, installed, hasAlternative: Boolean(plan) } });
    }
  }
  if (plan) addStairOutline(plan, true);
  if (plan !== preferred) addStairOutline(preferred, false);
}

function rectangle({ left, right, bottom, top }: WallCutout): FacadePoint[] {
  return [[left, bottom], [right, bottom], [right, top], [left, top]];
}
