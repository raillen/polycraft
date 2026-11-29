import * as Three from 'three';
import { placeBox } from './architectural-parts';
import { createBeveledBox } from './geometry';
import type { BuildingContext } from './parts';
import { findFlatRoofPlacement, isRoofFootprintAvailable, recordRoofAdjustment, roofFootprint } from './roof-surface';
import type { RoofAdjustment, RoofDimensions, RoofFootprint, RoofPoint, RoofReservation, SampleRoofSurface } from './roof-surface';

const frameWidth = 1;
const frameDepth = 0.72;
const frameThickness = 0.06;
const frameClearance = 0.05;

export function buildSolarPanels(
  context: BuildingContext, roof: RoofDimensions, sample: SampleRoofSurface, reserved: RoofReservation[],
  hasEquipmentReservations: boolean, adjustments: RoofAdjustment[],
) {
  const roofType = context.parameters.roofType;
  const isFlat = roofType === 'flat';
  const panelCount = Math.max(1, Math.min(3, Math.floor((roofType === 'gable' ? roof.depth : roof.width) / 2.2)));
  for (let index = 0; index < panelCount; index++) {
    const offset = (index - (panelCount - 1) / 2) * 1.18;
    const candidates = getCandidatePoints(roof, roofType, offset);
    const placement = findPanelPlacement(candidates, sample, isFlat, reserved)
      ?? (isFlat && hasEquipmentReservations ? findAlternateFlatPanel(roof, candidates[0], sample, reserved) : undefined);
    const intended = candidates[0];
    if (intended) {
      const intendedFootprint = getPanelPlacement(intended, sample, isFlat)?.footprint
        ?? roofFootprint(intended, frameWidth, frameDepth);
      recordRoofAdjustment(adjustments, intendedFootprint, 'solar-panel', reserved, placement?.footprint);
    }
    if (!placement) continue;
    buildPanel(context, placement);
    reserved.push({ ...placement.footprint, source: 'solar-panel' });
  }
}

function findPanelPlacement(candidates: readonly RoofPoint[], sample: SampleRoofSurface, isFlat: boolean, reserved: readonly RoofFootprint[]) {
  for (const point of candidates) {
    const placement = getPanelPlacement(point, sample, isFlat);
    if (placement && isRoofFootprintAvailable(reserved, placement.footprint)) return placement;
  }
  return undefined;
}

function findAlternateFlatPanel(
  roof: RoofDimensions, preferred: RoofPoint | undefined, sample: SampleRoofSurface, reserved: readonly RoofFootprint[],
) {
  if (!preferred) return undefined;
  const available = findFlatRoofPlacement(roof, preferred, frameWidth, frameDepth + frameThickness, reserved);
  if (!available) return undefined;
  return findPanelPlacement([available.point], sample, true, reserved);
}

function getCandidatePoints(roof: RoofDimensions, roofType: BuildingContext['parameters']['roofType'], offset: number): RoofPoint[] {
  if (roofType === 'gable') {
    return [1, -1].flatMap(side => [0, 0.13, -0.13].map(row =>
      ({ positionX: side * roof.width * 0.24, positionZ: offset + roof.depth * row })));
  }

  if (roofType === 'hipL' || roofType === 'hipT' || roofType === 'hipU') {
    return [-0.26, -0.15, 0.27].flatMap(row => [offset, roof.width * 0.25 + offset / 2, -roof.width * 0.25 + offset / 2]
      .map(positionX => ({ positionX, positionZ: roof.depth * row })));
  }
  const preferredRow = roofType === 'hip' || roofType === 'chamferedHip' ? 0.26 : roofType === 'shed' ? 0.14 : 0.2;
  return [preferredRow, 0.31, -0.27].map(row => ({ positionX: offset, positionZ: roof.depth * row }));
}

function getPanelPlacement(point: RoofPoint, sample: SampleRoofSurface, isFlat: boolean) {
  const surface = sample(point.positionX, point.positionZ);
  if (!surface) return undefined;
  const panelNormal = isFlat ? new Three.Vector3(0, Math.cos(0.35), Math.sin(0.35)) : surface.normal;
  const edgeDirection = new Three.Vector3(panelNormal.z, 0, -panelNormal.x);
  if (edgeDirection.lengthSq() < 0.000001) edgeDirection.set(1, 0, 0);
  edgeDirection.normalize();
  const panelDepthDirection = edgeDirection.clone().cross(panelNormal);
  const rotation = new Three.Quaternion().setFromRotationMatrix(new Three.Matrix4().makeBasis(edgeDirection, panelNormal, panelDepthDirection));
  const corners = panelUndersidePoints(point, rotation, frameWidth / 2, frameDepth / 2);
  const mounts = panelUndersidePoints(point, rotation, 0.36, 0.24);
  let panelHeight = surface.height;
  for (const corner of corners) {
    const contact = sample(corner.x, corner.z);
    if (!contact) return undefined;
    panelHeight = Math.max(panelHeight, contact.height - corner.y + frameClearance);
  }

  const supports = [];
  for (const mount of mounts) {
    const contact = sample(mount.x, mount.z);
    if (!contact) return undefined;
    supports.push({ positionX: mount.x, positionZ: mount.z, base: contact.height - 0.012, top: mount.y + panelHeight });
  }
  const footprint = {
    left: Math.min(...corners.map(corner => corner.x)),
    right: Math.max(...corners.map(corner => corner.x)),
    back: Math.min(...corners.map(corner => corner.z)),
    front: Math.max(...corners.map(corner => corner.z)),
  };
  if (sample.coversFootprint && !sample.coversFootprint(footprint)) return undefined;
  return { point, panelHeight, rotation, supports, footprint };
}

function panelUndersidePoints(point: RoofPoint, rotation: Three.Quaternion, halfWidth: number, halfDepth: number) {
  const origin = new Three.Vector3(point.positionX, 0, point.positionZ);
  return [-1, 1].flatMap(side => [-1, 1].map(end =>
    new Three.Vector3(side * halfWidth, -frameThickness / 2, end * halfDepth).applyQuaternion(rotation).add(origin)));
}

function buildPanel(context: BuildingContext, placement: NonNullable<ReturnType<typeof getPanelPlacement>>) {
  const { addPart, buildingGroup, materials } = context;
  const { point, panelHeight, rotation, supports } = placement;
  const group = new Three.Group();
  group.position.set(point.positionX, panelHeight, point.positionZ);
  group.quaternion.copy(rotation);
  buildingGroup.add(group);
  addPart(group, createBeveledBox(frameWidth, frameThickness, frameDepth, 0.01),
    materials.metal, [0, 0, 0], [0, 0, 0], 'SolarFrame', false);
  addPart(group, new Three.BoxGeometry(0.92, 0.072, 0.64),
    materials.solar, [0, 0.01, 0], [0, 0, 0], 'SolarCell', false, 1.35);
  for (const { positionX, positionZ, base, top } of supports) {
    placeBox(context, 'SolarStand', materials.darkMetal, [0.06, top - base, 0.06],
      [positionX, (base + top) / 2, positionZ]);
  }
}
