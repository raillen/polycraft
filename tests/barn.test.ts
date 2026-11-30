import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { createAgentStudio } from '../src/core/agent-api';
import { copyPreset } from '../src/model/presets';
import { randomizeBarn } from '../src/model/randomize';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

test('o celeiro gera gambrel, portão, porta do feno e silo apoiado', () => {
  const parameters = copyPreset('barn');
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
  try {
    const statistics = getBuildingStatistics(buildingGroup);
    assert.ok(statistics.triangles > 1000 && statistics.parts > 30);
    for (const name of ['GambrelRoof', 'RoofRidge', 'BarnSilo', 'BarnSiloBase', 'BarnSiloRoof', 'BarnLoftDoor', 'BarnDoorBrace_A']) {
      assert.ok(buildingGroup.getObjectByName(name), name);
    }
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }

  const studio = createAgentStudio('barn');
  const support = studio.runCommand('scene.supports', { name: 'BarnSilo' }).result as { gap: number } | null;
  assert.ok(support && support.gap <= 0.15, 'silo sem apoio');
  for (const obstacle of ['GambrelRoof', 'BarnLoftDoor']) {
    const hit = studio.runCommand('scene.intersections', { a: 'BarnSilo', b: obstacle }).result;
    assert.equal(hit, false, `silo cruza ${obstacle}`);
  }
  const loftHit = studio.runCommand('scene.intersections', { a: 'BarnLoftDoor', b: 'GambrelRoof' }).result;
  assert.equal(loftHit, false, 'porta do feno dentro da cobertura');
});

test('a receita do celeiro valida e a seed reproduz a variação', () => {
  const parameters = copyPreset('barn');
  const { shader } = createInitialState();
  const parsed = parseStudioDocument(serializeRecipeDocument(parameters, shader));
  assert.equal(parsed.ok, true);
  const invalid = parseStudioDocument(serializeRecipeDocument({ ...parameters, barn: { silo: true, loftDoor: true, crossBraces: true, pool: true } as never }, shader));
  assert.equal(invalid.ok, false);

  const first = randomizeBarn(parameters, 991);
  const repeated = randomizeBarn(copyPreset('barn'), 991);
  assert.deepEqual(repeated, first);
  assert.notDeepEqual(randomizeBarn(parameters, 992), first);
});

test('a porta do feno fica na face frontal real de cada cobertura', () => {
  const studio = createAgentStudio('barn');
  const parameters = studio.getState().parameters;

  const gambrelDoor = studio.runCommand('scene.part', { name: 'BarnLoftDoor' }).result as { bounds: { max: number[] } };
  const gambrelFace = parameters.depth / 2 + parameters.roofOverhang + 0.06 + 0.04;
  assert.ok(Math.abs(gambrelDoor.bounds.max[2]! - gambrelFace) < 0.02, 'gambrel: porta no plano do beiral');

  assert.ok(studio.runCommand('parameters.set', { parameters: { roofType: 'gable' } }).ok);
  const gableDoor = studio.runCommand('scene.part', { name: 'BarnLoftDoor' }).result as { bounds: { max: number[] } };
  const gableFace = parameters.depth / 2 + 0.08 + 0.04;
  assert.ok(Math.abs(gableDoor.bounds.max[2]! - gableFace) < 0.02, 'gable: porta na parede da empena');
  assert.ok(gableDoor.bounds.max[2]! < parameters.depth / 2 + parameters.roofOverhang, 'porta não flutua à frente do beiral');
  assert.equal(studio.runCommand('scene.part', { name: 'BarnLoftPulley' }).ok, false, 'roldana saliente removida');
});
