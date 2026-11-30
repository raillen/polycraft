import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { resolveAssetFamily } from '../src/core/asset-family';
import '../src/families';
import { copyPreset } from '../src/model/presets';
import { randomizeCafe } from '../src/model/randomize';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

test('a cafeteria gera frente comercial, toldo, letreiro e mesas externas', () => {
  const parameters = copyPreset('cafeRestaurant');
  assert.equal(resolveAssetFamily(parameters).id, 'cafe');
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
  try {
    const statistics = getBuildingStatistics(buildingGroup);
    assert.ok(statistics.triangles > 1000 && statistics.parts > 40);
    assert.ok(buildingGroup.getObjectByName('OutdoorTable_L_0_0'), 'mesa externa');
    assert.ok(buildingGroup.getObjectByName('OutdoorUmbrella_L_0_0'), 'guarda-sol');
    let signFound = false;
    let awningFound = false;
    buildingGroup.traverse(object => {
      if (/Sign|Letreiro/i.test(object.name)) signFound = true;
      if (/Awning|Toldo/i.test(object.name)) awningFound = true;
    });
    assert.ok(signFound, 'letreiro na fachada');
    assert.ok(awningFound, 'toldo');

    // Mesas fora do corredor central de acesso.
    const doorCenterX = 0;
    const corridorHalf = parameters.doorWidth / 2 + 0.9;
    buildingGroup.traverse(object => {
      if (!object.name.startsWith('OutdoorTable_')) return;
      const box = new Box3().setFromObject(object);
      const centerX = (box.min.x + box.max.x) / 2;
      assert.ok(Math.abs(centerX - doorCenterX) > corridorHalf, `${object.name} bloqueia o acesso`);
    });
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});

test('a receita da cafeteria valida e a seed reproduz a variação', () => {
  const parameters = copyPreset('cafeRestaurant');
  const { shader } = createInitialState();
  const parsed = parseStudioDocument(serializeRecipeDocument(parameters, shader));
  assert.equal(parsed.ok, true);
  const invalid = parseStudioDocument(serializeRecipeDocument({ ...parameters, cafe: { outdoorSeating: true, umbrellas: true, tables: 99 } }, shader));
  assert.equal(invalid.ok, false);

  const first = randomizeCafe(parameters, 777);
  const repeated = randomizeCafe(copyPreset('cafeRestaurant'), 777);
  assert.deepEqual(repeated, first);
  assert.notDeepEqual(randomizeCafe(parameters, 778), first);
});