import assert from 'node:assert/strict';
import test from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';
import type { BuildingPlan } from '../src/core/building-plan';
import { buildBuildingPlan } from '../src/core/plan-builder';
import { copyPreset, presets } from '../src/model/presets';
import type { PresetName } from '../src/model/presets';

const presetNames = Object.keys(presets) as PresetName[];

test('R4: BuildingPlan is pure, deterministic, and JSON-serializable across all 10 presets', () => {
  for (const presetName of presetNames) {
    const parameters = copyPreset(presetName);
    const planA = buildBuildingPlan(parameters);
    const planB = buildBuildingPlan(parameters);

    assert.deepEqual(planA, planB, `Non-deterministic BuildingPlan on ${presetName}`);
    const roundtrip = JSON.parse(JSON.stringify(planA)) as BuildingPlan;
    assert.deepEqual(roundtrip, planA, `BuildingPlan failed JSON roundtrip on ${presetName}`);

    assert.equal(planA.planVersion, 1);
    assert.ok(planA.volumes.length > 0, `Expected volumes on ${presetName}`);
    assert.ok(planA.surfaces.length > 0, `Expected surfaces on ${presetName}`);
    assert.ok(planA.supports.length > 0, `Expected support edges on ${presetName}`);
    assert.ok(planA.circulation.length > 0, `Expected circulation edges on ${presetName}`);

    const surfaceIds = new Set(planA.surfaces.map((surface) => surface.id));
    assert.equal(surfaceIds.size, planA.surfaces.length, `Duplicate surface IDs on ${presetName}`);
  }
});

test('R4: pilot buildings emit expected semantic IDs, +Z hive orientation, and mushroom rigid mounts', () => {
  // Pilot 1: Casa Terraço + L-shape synchronization
  const terraceStudio = createAgentStudio('terraceHouse');
  const terracePlan = terraceStudio.runCommand('building.plan').result as BuildingPlan;
  assert.equal(terracePlan.familyId, 'rectangularBuilding');
  assert.equal(terracePlan.footprintShape, 'rectangle');

  const frontSurface = terraceStudio.runCommand('surface.inspect', { id: 'volume/main/floor/0/facade/front' });
  assert.equal(frontSurface.ok, true);
  const frontDetail = frontSurface.result as {
    surface: { id: string; role: string };
    openings: Array<{ kind: string }>;
    components: Array<{ id: string }>;
  };
  assert.equal(frontDetail.surface.role, 'facade');
  assert.ok(frontDetail.openings.some((opening) => opening.kind === 'door'));
  assert.ok(frontDetail.components.some((component) => component.id === 'component/door/entrance'));

  assert.equal(terraceStudio.runCommand('architecture.set', { options: { foundationShape: 'lShape' } }).ok, true);
  const lPlan = terraceStudio.runCommand('building.plan').result as BuildingPlan;
  assert.equal(lPlan.footprintShape, 'lShape');
  assert.equal(lPlan.archetypeId, 'polygonal-footprint');
  assert.ok(lPlan.volumes.some((volume) => volume.id === 'volume/wing/right'));

  // Pilot 2: Casa-cogumelo (O04)
  const mushroomStudio = createAgentStudio('mushroomHouse');
  const mushroomPlan = mushroomStudio.runCommand('building.plan').result as BuildingPlan;
  assert.equal(mushroomPlan.familyId, 'mushroomHouse');
  assert.equal(mushroomPlan.archetypeId, 'organic-revolution-loft');
  assert.ok(mushroomPlan.surfaces.some((surface) => surface.id === 'surface/mushroom/stem/shell'));
  assert.ok(mushroomPlan.components.every((component) => component.rigidMount === true));

  // Pilot 3: Casa-colmeia (O06) — preserves frontal +Z hex prism orientation
  const hiveStudio = createAgentStudio('hiveHouse');
  const hivePlan = hiveStudio.runCommand('building.plan').result as BuildingPlan;
  assert.equal(hivePlan.familyId, 'hiveHouse');
  assert.equal(hivePlan.archetypeId, 'hexagonal-cellular');
  const frontHexFaces = hivePlan.surfaces.filter((surface) => surface.role === 'hex-front');
  assert.equal(frontHexFaces.length, 7);
  for (const face of frontHexFaces) {
    assert.deepEqual(face.geometry.normal, [0, 0, 1], 'Hive hex prism front face must stay oriented toward +Z');
  }
  assert.ok(hivePlan.connectors.some((connector) => connector.id.startsWith('interface/')));

  // Surface listing & error handling
  const filteredSurfaces = hiveStudio.runCommand('surface.list', { role: 'hex-front' });
  assert.equal(filteredSurfaces.ok, true);
  assert.equal((filteredSurfaces.result as unknown[]).length, 7);

  const missingSurface = hiveStudio.runCommand('surface.inspect', { id: 'surface/does/not/exist' });
  assert.equal(missingSurface.ok, false);
  assert.equal(missingSurface.errors?.[0]?.code, 'surface.notFound');
});
