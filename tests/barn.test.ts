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