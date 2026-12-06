import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/building/generate';
import { listAssetFamilies, resolveAssetFamily } from '../src/core/asset-family';
import { hiveDefaults } from '../src/model/hive';
import { copyPreset } from '../src/model/presets';

test('o registro de famílias resolve o arquétipo correto', () => {
  assert.deepEqual(listAssetFamilies().map(family => family.id), ['mushroomHouse', 'hiveHouse', 'chalet', 'barn', 'cafe', 'tavern', 'rectangularBuilding']);
  assert.equal(resolveAssetFamily({ ...copyPreset('minimalLoft'), hive: { ...hiveDefaults } }).id, 'hiveHouse');
  assert.equal(resolveAssetFamily(copyPreset('barn')).id, 'barn');
  assert.equal(resolveAssetFamily(copyPreset('cafeRestaurant')).id, 'cafe');
  assert.equal(resolveAssetFamily(copyPreset('fantasyTavern')).id, 'tavern');
  assert.equal(resolveAssetFamily(copyPreset('mushroomHouse')).id, 'mushroomHouse');
  assert.equal(resolveAssetFamily(copyPreset('mountainChalet')).id, 'chalet');
  assert.equal(resolveAssetFamily(copyPreset('modernHouse')).id, 'rectangularBuilding');
  assert.equal(resolveAssetFamily(copyPreset('terraceHouse')).id, 'rectangularBuilding');
});