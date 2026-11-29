import { Matrix4, Vector2 } from 'three';
import polygonClipping from 'polygon-clipping';
import type { Pair, Polygon } from 'polygon-clipping';
import { createPlacedGroup, placeBox } from './architectural-parts';
import type { BuildingContext } from './parts';
import { getShutterHinge, getShutterMounts, shutterCenterGap, shutterEdgeInset, shutterFrameDepth, shutterLouverDepth,
  shutterLouverFill, shutterLouverPitch, shutterLouverSlope } from './shutter-motion';
import type { ShutterAngles } from './shutter-motion';
import { createWindowProfile, extrudeWindowProfile } from './window-profiles';

export function buildShutters(context: BuildingContext, width: number, height: number, angles: ShutterAngles) {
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
    addLeafPart(leaf, 'ShutterFrame', extrudeWindowProfile(boundary, shutterFrameDepth, opening), hingeX);
    buildLouvers(leaf, opening, halfHeight, hingeX);
    const hinge = getShutterHinge(mount.height, side);
    placeBox(leaf, 'ShutterHinge', context.materials.darkMetal,
      [hinge.width, hinge.height, hinge.depth], [hinge.centerX, 0, hinge.centerZ]);
  }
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
