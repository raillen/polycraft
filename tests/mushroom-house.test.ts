import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { generateBuilding, disposeBuildingGeometry, getBuildingStatistics } from '../src/building/generate';
import { serializeRecipe, serializeWavefrontObject } from '../src/export/serialize';
import { copyPreset } from '../src/model/presets';
import { createInitialState } from '../src/model/studio';
import { mushroomDefaults, mushroomRanges, normalizeMushroom } from '../src/model/mushroom-house';
import { randomizeBuilding } from '../src/model/randomize';
import { isAssetMesh } from '../src/building/parts';

function inspect(profile: 'rounded' | 'umbrella' | 'bell' | 'conical', extreme: 'min' | 'max' | 'default') {
  const parameters = copyPreset('mushroomHouse');
  assert.ok(parameters.mushroom);
  const input = { ...parameters.mushroom, capProfile: profile };
  if (extreme !== 'default') {
    for (const key of Object.keys(mushroomRanges) as (keyof typeof mushroomRanges)[]) input[key] = mushroomRanges[key][extreme];
  }
  parameters.mushroom = input;
  const material = new Three.MeshBasicMaterial();
  const groups = generateBuilding(parameters, false, () => material);
  try {
    const names: string[] = [];
    groups.buildingGroup.traverse(object => {
      if (!isAssetMesh(object)) return;
      names.push(object.name);
      const geometry = object.geometry;
      const positions = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      const uv = geometry.getAttribute('uv');
      assert.equal(positions.count, normal.count);
      assert.equal(positions.count, uv.count);
      for (const value of Array.from(positions.array)) assert.ok(Number.isFinite(value), object.name);
      for (const value of Array.from(normal.array)) assert.ok(Number.isFinite(value), object.name);
      for (const value of Array.from(uv.array)) assert.ok(Number.isFinite(value), object.name);
      if (object.name === 'MushroomCap' || object.name.startsWith('StemWall') || object.name.startsWith('ArchWall')) {
        for (let i = 0; i < positions.count; i += 3) {
          const a = new Three.Vector3().fromBufferAttribute(positions, i);
          const b = new Three.Vector3().fromBufferAttribute(positions, i + 1);
          const c = new Three.Vector3().fromBufferAttribute(positions, i + 2);
          assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-12, object.name);
        }
      }
    });
    assert.ok(names.includes('MushroomCap'));
    assert.ok(names.includes('CapUnderside'));
    assert.equal(names.includes('OrganicChimneyStack'), input.chimney === true);
    assert.ok(names.includes('Door_Inset'));
    assert.equal(names.filter(name => /^Window_\d+_Inset$/.test(name)).length, input.windowCount);
    assert.equal(names.filter(name => name.startsWith('OpeningReveal_')).length, input.windowCount + 1);
    const stats = getBuildingStatistics(groups.buildingGroup);
    assert.ok(stats.triangles > 1000 && stats.triangles < 55000, String(stats.triangles));
    const bounds = new Three.Box3().setFromObject(groups.buildingGroup);
    assert.ok(bounds.max.y > input.stemHeight);
    const recipe = JSON.parse(serializeRecipe(parameters, createInitialState().shader));
    assert.equal(recipe.generatorId, 'mushroomHouse');
    assert.equal(recipe.generatorVersion, 2);
    assert.deepEqual(recipe.params.mushroom, input);
    const obj = serializeWavefrontObject(groups.buildingGroup, 'mushroomHouse', new Date(0));
    assert.ok(obj.includes('o MushroomCap'));
    assert.ok(!obj.includes('NaN'));
    return obj;
  } finally {
    disposeBuildingGeometry(groups.buildingGroup, groups.smokeGroup);
    material.dispose();
  }
}

test('casa-cogumelo: perfis, extremos, vãos, UV e exportação', () => {
  for (const profile of ['rounded', 'umbrella', 'bell', 'conical'] as const) {
    for (const extreme of ['min', 'default', 'max'] as const) inspect(profile, extreme);
  }
});

test('casa-cogumelo: geração determinística e cópias independentes', () => {
  assert.equal(inspect('rounded', 'default'), inspect('rounded', 'default'));
  const first = copyPreset('mushroomHouse');
  const second = copyPreset('mushroomHouse');
  assert.ok(first.mushroom && second.mushroom);
  first.mushroom.stemHeight = 4.5;
  assert.equal(second.mushroom.stemHeight, mushroomDefaults.stemHeight);
  assert.equal(copyPreset('modernHouse').mushroom, undefined);
  for (const random of [() => 0, () => 0.999999]) {
    const result = randomizeBuilding(second, random);
    assert.ok(result.mushroom);
    assert.deepEqual(result.mushroom, normalizeMushroom(result.mushroom));
    assert.equal(result.floors, 1);
    assert.notEqual(result.mushroom, second.mushroom);
  }
});

test('preview initial state can select the organic preset without changing the default', () => {
  assert.equal(createInitialState().activePreset, 'modernHouse');
  assert.equal(createInitialState('mushroomHouse').activePreset, 'mushroomHouse');
  assert.ok(createInitialState('mushroomHouse').parameters.mushroom);
});

import { deformOrganicPoint } from '../src/building/mushroom-deformation';

test('bend, escala e torção preservam a base e deslocam o topo', () => {
  const parameters = { ...mushroomDefaults, bendX: 1.5, bendZ: -1, widthScale: 2, depthScale: 1.5, twist: 25 };
  assert.deepEqual(deformOrganicPoint(new Three.Vector3(1, 0.22, 2), parameters, false).toArray(), [2, 0.22, 3]);
  assert.deepEqual(deformOrganicPoint(new Three.Vector3(0, 10, 0), parameters, false).toArray(), [1.5, 10, -1]);
  assert.deepEqual(deformOrganicPoint(new Three.Vector3(0, 10, 0), parameters, true).toArray(), [0, 10, 0]);
});
