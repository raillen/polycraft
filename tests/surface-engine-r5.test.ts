import assert from 'node:assert/strict';
import test from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';
import type { BuildingPlan, Vec3 } from '../src/core/building-plan';
import { buildBuildingPlan, findSurfaceInPlan } from '../src/core/plan-builder';
import {
  clipOpeningToBoundary,
  createOffsetSurface,
  createSurfaceFrame,
  getSurfaceMetricExtents,
  projectPointOntoSurface,
  sampleSurface,
} from '../src/core/surface-engine';
import type { OpeningClipResult, SurfaceFrame, SurfaceProjection, SurfaceSample } from '../src/core/surface-engine';
import { copyPreset } from '../src/model/presets';

function vecLength(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function vecDot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function assertOrthonormalFrame(frame: SurfaceFrame, label: string) {
  assert.ok(Math.abs(vecLength(frame.right) - 1) < 1e-3, `${label}: right must be unit length`);
  assert.ok(Math.abs(vecLength(frame.up) - 1) < 1e-3, `${label}: up must be unit length`);
  assert.ok(Math.abs(vecLength(frame.normal) - 1) < 1e-3, `${label}: normal must be unit length`);
  assert.ok(Math.abs(vecDot(frame.right, frame.up)) < 1e-3, `${label}: right ⟂ up`);
  assert.ok(Math.abs(vecDot(frame.right, frame.normal)) < 1e-3, `${label}: right ⟂ normal`);
  assert.ok(Math.abs(vecDot(frame.up, frame.normal)) < 1e-3, `${label}: up ⟂ normal`);
  assert.deepEqual(frame.rigidScale, [1, 1, 1], `${label}: rigid hardware scale must remain [1,1,1]`);
  assert.ok(frame.arcLengthScaleU > 0 && frame.arcLengthScaleV > 0, `${label}: positive real arc-length scales`);
}

test('R5: surface engine produces orthonormal rigid frames on planar, polygonal L-shape, deformed mushroom, and +Z hive surfaces', () => {
  // 1. Planar facade (Casa Terraço)
  const terracePlan = buildBuildingPlan(copyPreset('terraceHouse'));
  const frontFacade = findSurfaceInPlan(terracePlan, 'volume/main/floor/0/facade/front');
  assert.ok(frontFacade);
  const planarFrame = createSurfaceFrame(frontFacade, 0.5, 0.5);
  assertOrthonormalFrame(planarFrame, 'terraceHouse front facade');
  assert.deepEqual(planarFrame.normal, [0, 0, 1]);

  // 2. Polygonal wing facade (Casa Terraço L-shape)
  const terraceStudio = createAgentStudio('terraceHouse');
  assert.equal(terraceStudio.runCommand('architecture.set', { options: { foundationShape: 'lShape' } }).ok, true);
  const lPlan = terraceStudio.runCommand('building.plan').result as BuildingPlan;
  const wingSurface = lPlan.surfaces.find((surface) => surface.volumeId === 'volume/wing/right' && surface.role === 'facade');
  assert.ok(wingSurface);
  assertOrthonormalFrame(createSurfaceFrame(wingSurface, 0.35, 0.6), 'terraceHouse L-wing facade');

  // 3. Deformed Mushroom House (O04) under extreme bendX, bendZ, twist, and non-uniform widthScale/depthScale
  const mushroomStudio = createAgentStudio('mushroomHouse');
  assert.equal(
    mushroomStudio.runCommand('mushroom.set', {
      options: { bendX: 0.25, bendZ: -0.22, twist: 6, widthScale: 1.35, depthScale: 0.85 },
    }).ok,
    true,
  );
  const mushroomPlan = mushroomStudio.runCommand('building.plan').result as BuildingPlan;
  const stemSurface = findSurfaceInPlan(mushroomPlan, 'surface/mushroom/stem/shell');
  const capSurface = findSurfaceInPlan(mushroomPlan, 'surface/mushroom/cap/exterior');
  assert.ok(stemSurface && capSurface);

  for (const u of [0, 0.25, 0.5, 0.75]) {
    for (const v of [0.15, 0.5, 0.85]) {
      const stemFrame = createSurfaceFrame(stemSurface, u, v);
      assertOrthonormalFrame(stemFrame, `mushroom stem (${u}, ${v})`);
      const capFrame = createSurfaceFrame(capSurface, u, v);
      assertOrthonormalFrame(capFrame, `mushroom cap (${u}, ${v})`);
    }
  }
  const stemExtents = getSurfaceMetricExtents(stemSurface);
  assert.ok(stemExtents.widthMeters > 10, 'Deformed ellipse perimeter should reflect real arc length');

  // 4. Hive House (O06) frontal +Z hex faces
  const hivePlan = buildBuildingPlan(copyPreset('hiveHouse'));
  const hexFront = hivePlan.surfaces.find((surface) => surface.role === 'hex-front');
  assert.ok(hexFront);
  const hexFrame = createSurfaceFrame(hexFront, 0.5, 0.5);
  assertOrthonormalFrame(hexFrame, 'hiveHouse hex-front');
  assert.deepEqual(hexFrame.normal, [0, 0, 1]);
});

test('R5: projection, offset surfaces, and opening boundary clipping work accurately', () => {
  const terracePlan = buildBuildingPlan(copyPreset('terraceHouse'));
  const frontFacade = findSurfaceInPlan(terracePlan, 'volume/main/floor/0/facade/front');
  assert.ok(frontFacade);

  // Project a point 0.5m in front of the facade center
  const centerSample = sampleSurface(frontFacade, 0.5, 0.5);
  const externalPoint: Vec3 = [centerSample.position[0], centerSample.position[1], centerSample.position[2] + 0.5];
  const projection = projectPointOntoSurface(frontFacade, externalPoint);
  assert.equal(projection.insideBoundary, true);
  assert.ok(Math.abs(projection.distanceMeters - 0.5) < 1e-3);
  assert.ok(Math.abs(projection.u - 0.5) < 1e-3);
  assert.ok(Math.abs(projection.v - 0.5) < 1e-3);

  // Project far outside boundary
  const farProjection = projectPointOntoSurface(frontFacade, [100, 100, 10]);
  assert.equal(farProjection.insideBoundary, false);

  // Offset surface moves along normal by exact offsetMeters
  const offsetSurface = createOffsetSurface(frontFacade, 0.25);
  assert.ok(offsetSurface.id.includes('@offset(0.25)'));
  const offsetSample = sampleSurface(offsetSurface, 0.5, 0.5);
  assert.ok(Math.abs(offsetSample.position[2] - (centerSample.position[2] + 0.25)) < 1e-4);

  // Clip opening placed near corner -> shifts safely inside boundary
  const shiftedClip = clipOpeningToBoundary(frontFacade, {
    uCenter: 0.99,
    vCenter: 0.99,
    widthMeters: 1.4,
    heightMeters: 1.2,
    clearanceMeters: 0.15,
  });
  assert.equal(shiftedClip.ok, true);
  assert.equal(shiftedClip.clipped, true);
  assert.ok(shiftedClip.uCenter < 0.95 && shiftedClip.vCenter < 0.95);
  assert.ok(shiftedClip.diagnostics.some((d) => d.code === 'surface.opening.shiftedInsideBoundary'));

  // Clip oversized opening -> clamps width/height to usable extent
  const oversizedClip = clipOpeningToBoundary(frontFacade, {
    uCenter: 0.5,
    vCenter: 0.5,
    widthMeters: 50,
    heightMeters: 20,
    clearanceMeters: 0.15,
  });
  assert.equal(oversizedClip.ok, true);
  assert.equal(oversizedClip.clipped, true);
  assert.ok(oversizedClip.diagnostics.some((d) => d.code === 'surface.opening.widthClamped'));
  assert.ok(oversizedClip.diagnostics.some((d) => d.code === 'surface.opening.heightClamped'));

  // Reject opening when clearance leaves surface too small
  const impossibleClip = clipOpeningToBoundary(frontFacade, {
    uCenter: 0.5,
    vCenter: 0.5,
    widthMeters: 1,
    heightMeters: 1,
    clearanceMeters: 10,
  });
  assert.equal(impossibleClip.ok, false);
  assert.equal(impossibleClip.diagnostics[0]?.code, 'surface.opening.tooSmall');
});

test('R5: surface.sample, surface.frame, surface.project, and surface.clipOpening commands work and reject invalid inputs', () => {
  const studio = createAgentStudio('mushroomHouse');
  const stemId = 'surface/mushroom/stem/shell';

  const sampled = studio.runCommand('surface.sample', { id: stemId, u: 0, v: 0.4 });
  assert.equal(sampled.ok, true);
  assert.equal((sampled.result as SurfaceSample).v, 0.4);

  const framed = studio.runCommand('surface.frame', { id: stemId, u: 0.25, v: 0.5 });
  assert.equal(framed.ok, true);
  assertOrthonormalFrame(framed.result as SurfaceFrame, 'command surface.frame mushroom stem');

  const projected = studio.runCommand('surface.project', { id: stemId, point: [0, 1.5, 4] });
  assert.equal(projected.ok, true);
  assert.equal((projected.result as SurfaceProjection).insideBoundary, true);

  const clipped = studio.runCommand('surface.clipOpening', {
    id: stemId,
    uCenter: 0,
    vCenter: 0.5,
    widthMeters: 1.1,
    heightMeters: 1.4,
    clearanceMeters: 0.12,
  });
  assert.equal(clipped.ok, true);
  assert.equal((clipped.result as OpeningClipResult).ok, true);

  // Error paths
  assert.equal(studio.runCommand('surface.sample', { id: 'missing', u: 0.5, v: 0.5 }).errors?.[0]?.code, 'surface.notFound');
  assert.equal(studio.runCommand('surface.frame', { id: stemId, u: Number.NaN, v: 0.5 }).errors?.[0]?.code, 'surface.uv.invalid');
  assert.equal(studio.runCommand('surface.project', { id: stemId, point: [1, 2] }).errors?.[0]?.code, 'surface.point.invalid');
  assert.equal(
    studio.runCommand('surface.clipOpening', { id: stemId, uCenter: 0.5, vCenter: 0.5, widthMeters: -1, heightMeters: 1 }).errors?.[0]?.code,
    'surface.opening.invalid',
  );
});
