import { ExtrudeGeometry, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BuildingParameters } from '../model/parameters';
import { createArchShape } from './geometry';
import type { WindowPlacement } from './window-layout';

export type FacadePoint = [horizontal: number, vertical: number];

export function getWindowCutout({ windowType, windowFrame }: BuildingParameters, window: WindowPlacement): FacadePoint[] {
  // A narrow overlap at the perimeter keeps daylight from showing through the frame-to-wall joint.
  const frameOverlap = Math.min(windowFrame * 0.2, 0.006);
  const profile = createWindowProfile(windowType, window.width, window.height, windowFrame - frameOverlap);
  return profile.map(point => [point.x + window.centerX, point.y + window.centerY]);
}

export function createWindowProfile(
  style: BuildingParameters['windowType'], width: number, height: number, border = 0,
) {
  if (style === 'round') {
    const radius = Math.min(width, height) / 2 + border;
    return Array.from({ length: 32 }, (_, index) => {
      const angle = index * Math.PI / 16;
      return new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
    });
  }
  if (style === 'arch') {
    const profile = createArchShape(width + border * 2, height + border * 2).getPoints(14);
    const start = profile[0];
    if (start && profile.at(-1)?.equals(start)) profile.pop();
    return profile;
  }
  const halfWidth = width / 2 + border;
  const halfHeight = height / 2 + border;
  return [new Vector2(-halfWidth, -halfHeight), new Vector2(halfWidth, -halfHeight),
    new Vector2(halfWidth, halfHeight), new Vector2(-halfWidth, halfHeight)];
}

function createProfileShape(profile: Vector2[], opening?: Vector2[]) {
  const shape = new Shape(profile);
  if (opening) shape.holes.push(new Path(opening));
  return shape;
}

export function createFlatWindowProfile(profile: Vector2[], opening?: Vector2[]) {
  return new ShapeGeometry(createProfileShape(profile, opening));
}

export function extrudeWindowProfile(profile: Vector2[], depth: number, opening?: Vector2[], bevel = 0) {
  return new ExtrudeGeometry(createProfileShape(profile, opening), {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  }).translate(0, 0, -depth / 2);
}
