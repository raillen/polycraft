import { ExtrudeGeometry, Shape, Vector2, Vector3 } from 'three';
import { placeBeam, placeBox } from './architectural-parts';
import type { BuildingContext } from './parts';
import { stairWidth } from './stair-layout';
import type { StairPlan } from './stair-layout';
import type { StairRoute } from './stair-route';

export function buildRoutedStair(context: BuildingContext, plan: StairPlan, route: StairRoute) {
  const { materials, addPart, buildingGroup } = context;
  for (const [index, tread] of route.treads.entries()) {
    if (tread.wedge) {
      const { center, inner, outer, start, end } = tread.wedge;
      const pointAt = (angle: number, radius: number) => new Vector2(Math.cos(angle) * radius, -Math.sin(angle) * radius);
      const angles = [start, (start + end) / 2, end];
      const shape = new Shape([...angles.map(angle => pointAt(angle, outer)), ...angles.reverse().map(angle => pointAt(angle, inner))]);
      const geometry = new ExtrudeGeometry(shape, { depth: 0.065, bevelEnabled: false }).rotateX(-Math.PI / 2);
      addPart(buildingGroup, geometry, materials.metal, [center[0], tread.elevation - 0.065, center[1]], undefined, 'SpiralStairTread');
    } else {
      const [x, z] = tread.center;
      placeBox(context, 'ExternalStairTread', materials.metal, [stairWidth, 0.065, plan.treadDepth + 0.022],
        [x, tread.elevation - 0.0325, z], [0, tread.rotation, 0]);
      const next = route.treads[index + 1];
      if (next && next.rotation === tread.rotation && Math.hypot(next.center[0] - x, next.center[1] - z) < plan.treadDepth * 1.15) {
        placeBeam(context, 'ExternalStairStringer', materials.darkMetal, [x, tread.elevation - 0.12, z],
          [next.center[0], next.elevation - 0.12, next.center[1]], 0.115);
      }
    }
  }
  for (const { center: [x, z], elevation, width, depth } of route.platforms) {
    placeBox(context, elevation === 0 ? 'ExternalStairGroundLanding' : 'ExternalStairTurnLanding',
      elevation === 0 ? materials.pavement : materials.darkMetal,
      [width, 0.09, depth], [x, elevation - 0.045, z]);
    if (elevation > 0) {
      for (const side of [-1, 1]) {
        placeBox(context, 'ExternalStairPost', materials.frame, [0.11, elevation, 0.11],
          [x + side * (width / 2 - 0.09), elevation / 2, z]);
      }
    }
  }
  if (route.support) {
    const [x, z] = route.support;
    placeBox(context, 'SpiralStairColumn', materials.darkMetal, [0.43, plan.rise, 0.43], [x, plan.rise / 2, z]);
  }
  for (const rail of route.rails) {
    for (const [index, first] of rail.entries()) {
      const next = rail[index + 1];
      if (next) placeBeam(context, 'ExternalStairHandrail', materials.darkMetal, first, next, 0.055);
      if (rail.length <= 2 || index % 2 === 0) {
        placeBox(context, 'ExternalLandingBaluster', materials.darkMetal, [0.048, 0.88, 0.048],
          new Vector3(...first).add(new Vector3(0, -0.44, 0)).toArray());
      }
    }
  }
}
