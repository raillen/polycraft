import { Matrix4, Vector2 } from 'three';
import polygonClipping from 'polygon-clipping';
import type { Pair, Polygon } from 'polygon-clipping';
import type { ArchitectureOptions } from '../model/architecture';
import { createPlacedGroup, placeBox } from './architectural-parts';
import { attachArticulation } from './articulation';
import type { BuildingContext } from './parts';
import { getShutterHinge, getShutterMounts, shutterCenterGap, shutterEdgeInset, shutterFrameDepth, shutterLouverDepth,
  shutterLouverFill, shutterLouverPitch, shutterLouverSlope } from './shutter-motion';
import type { ShutterAngles } from './shutter-motion';
import { createWindowProfile, extrudeWindowProfile } from './window-profiles';

const openAngleReference = Math.PI * 6 / 7;

export function buildShutters(
  context: BuildingContext,
  width: number,
  height: number,
  angles: ShutterAngles,
  style: ArchitectureOptions['shutterStyle'] = 'louvered',
) {
  const type = context.parameters.windowType;
  const mounts = getShutterMounts(context.parameters, { centerX: 0, centerY: 0, width, height });
  for (const mount of mounts) {
    const { side, hingeX, hingeZ } = mount;
    const angle = angles[side < 0 ? 0 : 1];
    if (angle === null) continue;
    const halfWidth = mount.width / 2;
    const halfHeight = mount.height / 2;
    const railWidth = Math.min(0.047, mount.width * 0.12, mount.height * 0.13);
    const outside = createWindowProfile(type, width, height, -shutterEdgeInset);
    const inside = createWindowProfile(type, width, height, -shutterEdgeInset - railWidth);
    const trimEdge = side * shutterCenterGap;
    const innerEdge = side * (shutterCenterGap + railWidth);
    const boundary = clipProfile(outside, side, trimEdge, halfWidth, -halfHeight, halfHeight);
    const opening = clipProfile(inside, side, innerEdge, halfWidth, -halfHeight, halfHeight);
    if (boundary.length < 3 || opening.length < 3) continue;

    const leaf = createPlacedGroup(context, [hingeX, 0, hingeZ], angle);
    leaf.buildingGroup.name = `ShutterLeaf_${side < 0 ? 'L' : 'R'}`;
    const openness = Math.min(1, Math.abs(angle) / openAngleReference);
    attachArticulation(leaf.buildingGroup, {
      id: `shutter-${side < 0 ? 'left' : 'right'}`,
      element: 'shutter',
      kind: 'hinge',
      axis: 'y',
      state: openness <= 0.05 ? 'closed' : openness < 0.72 ? 'ajar' : 'open',
      openness,
      minValue: 0,
      maxValue: openAngleReference,
      currentValue: angle,
      pivotLabel: style,
    });

    if (style === 'bifold' && type !== 'round' && type !== 'arch') {
      buildBifoldShutter(leaf, mount, side, angle);
    } else {
      addLeafPart(leaf, 'ShutterFrame', extrudeWindowProfile(boundary, shutterFrameDepth, opening), hingeX);
      if (style === 'paneled') buildPaneledInfill(leaf, opening, halfHeight, hingeX);
      else buildLouvers(leaf, opening, halfHeight, hingeX);
    }
    const hinge = getShutterHinge(mount.height, side);
    placeBox(leaf, 'ShutterHinge', context.materials.darkMetal,
      [hinge.width, hinge.height, hinge.depth], [hinge.centerX, 0, hinge.centerZ]);
  }
}

function buildPaneledInfill(context: BuildingContext, opening: readonly Vector2[], halfHeight: number, hingeX: number) {
  addLeafPart(context, 'ShutterRaisedPanel', extrudeWindowProfile([...opening], shutterLouverDepth * 1.1), hingeX);
  const minimumX = Math.min(...opening.map(point => point.x));
  const maximumX = Math.max(...opening.map(point => point.x));
  const midRail = intersectBand(opening, minimumX, maximumX, -0.028, 0.028);
  if (midRail.length >= 3) {
    addLeafPart(context, 'ShutterMidRail', extrudeWindowProfile(midRail, shutterFrameDepth * 0.92), hingeX);
  }
  if (halfHeight > 0.4) {
    const centerX = (minimumX + maximumX) / 2 - hingeX;
    placeBox(context, 'ShutterBossT', context.materials.doorFrame,
      [Math.max(0.04, (maximumX - minimumX) * 0.52), Math.max(0.05, halfHeight * 0.44), shutterFrameDepth * 0.75],
      [centerX, halfHeight * 0.44, 0.008]);
    placeBox(context, 'ShutterBossB', context.materials.doorFrame,
      [Math.max(0.04, (maximumX - minimumX) * 0.52), Math.max(0.05, halfHeight * 0.44), shutterFrameDepth * 0.75],
      [centerX, -halfHeight * 0.44, 0.008]);
  }
}

function buildBifoldShutter(
  leaf: BuildingContext,
  mount: ReturnType<typeof getShutterMounts>[number],
  side: number,
  angle: number,
) {
  const leafSpan = Math.max(0.12, mount.width / 2 - shutterEdgeInset - shutterCenterGap);
  const panelWidth = leafSpan / 2 - 0.006;
  const panelHeight = Math.max(0.18, mount.height - shutterEdgeInset * 2);
  const firstCenter = -side * (shutterEdgeInset + panelWidth / 2);
  placeBox(leaf, 'ShutterBifoldPrimary', leaf.materials.woodAccent,
    [panelWidth, panelHeight, shutterFrameDepth * 0.85], [firstCenter, 0, 0]);

  const foldPivotX = -side * (shutterEdgeInset + panelWidth + 0.006);
  const foldAngle = Math.abs(angle) > 0.15 ? -side * Math.min(Math.PI * 0.72, Math.abs(angle) * 0.82) : 0;
  const secondLeaf = createPlacedGroup(leaf, [foldPivotX, 0, 0], foldAngle);
  placeBox(secondLeaf, 'ShutterBifoldSecondary', leaf.materials.woodAccent,
    [panelWidth, panelHeight, shutterFrameDepth * 0.85], [-side * (panelWidth / 2), 0, 0]);
  placeBox(secondLeaf, 'ShutterBifoldHinge', leaf.materials.darkMetal,
    [0.025, Math.min(0.1, panelHeight * 0.22), shutterFrameDepth * 1.05], [0, 0, 0]);
}

function buildLouvers(context: BuildingContext, opening: readonly Vector2[], halfHeight: number, hingeX: number) {
  const count = Math.max(4, Math.ceil(halfHeight * 2 / shutterLouverPitch));
  const pitch = halfHeight * 2 / count;
  const halfSlat = pitch * shutterLouverFill;
  const minimumX = Math.min(...opening.map(point => point.x));
  const maximumX = Math.max(...opening.map(point => point.x));
  for (let index = 0; index < count; index++) {
    const centerY = -halfHeight + (index + 0.5) * pitch;
    const contour = intersectBand(opening, minimumX, maximumX, centerY - halfSlat, centerY + halfSlat);
    if (contour.length < 3) continue;
    const geometry = extrudeWindowProfile(contour, shutterLouverDepth);
    geometry.applyMatrix4(new Matrix4().set(
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, shutterLouverSlope, 1, -centerY * shutterLouverSlope,
      0, 0, 0, 1,
    ));
    addLeafPart(context, 'ShutterLouver', geometry, hingeX);
  }
}

function clipProfile(contour: readonly Vector2[], side: number, centerEdge: number, halfWidth: number, bottom: number, top: number) {
  return side < 0 ? intersectBand(contour, -halfWidth, centerEdge, bottom, top)
    : intersectBand(contour, centerEdge, halfWidth, bottom, top);
}

function intersectBand(contour: readonly Vector2[], left: number, right: number, bottom: number, top: number) {
  const polygon: Polygon = [contour.map(({ x, y }): Pair => [x, y])];
  const [intersection] = polygonClipping.intersection(polygon, [[[left, bottom], [right, bottom], [right, top], [left, top]]]);
  return intersection?.[0]?.slice(0, -1).map(([x, y]) => new Vector2(x, y)) ?? [];
}

function addLeafPart(context: BuildingContext, name: string, geometry: ReturnType<typeof extrudeWindowProfile>, hingeX: number) {
  context.addPart(context.buildingGroup, geometry.translate(-hingeX, 0, 0), context.materials.woodAccent,
    undefined, undefined, name);
}
