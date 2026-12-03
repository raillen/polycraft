import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { createAgentStudio } from '../src/core/agent-api';
import { computeGroupGeometryFingerprint } from '../src/core/geometry-fingerprint';
import { copyPreset, presets } from '../src/model/presets';
import type { PresetName } from '../src/model/presets';
import { serializeRecipeDocument } from '../src/model/recipe-document';
import { migrateV1ToV2, migrateV2ToV1 } from '../src/model/recipe-migration';
import { parseRecipeV2 } from '../src/model/recipe-v2';
import { createInitialState } from '../src/model/studio';

const presetNames = Object.keys(presets) as PresetName[];

test('R1: all 10 presets roundtrip V1 -> V2 -> V1 with identical geometry hashes', () => {
  const material = new MeshBasicMaterial();
  try {
    for (const presetName of presetNames) {
      const parameters = copyPreset(presetName);
      const state = createInitialState(presetName);
      const v1 = serializeRecipeDocument(parameters, state.shader, {
        name: presetName,
        basePreset: presetName,
        seed: parameters.seed ?? null,
      });

      const migrated = migrateV1ToV2(v1);
      assert.equal(migrated.ok, true, `V1->V2 migration failed for ${presetName}`);
      if (!migrated.ok) continue;

      assert.equal(migrated.data.schemaVersion, 2);
      const jsonRoundtrip = parseRecipeV2(JSON.parse(JSON.stringify(migrated.data)));
      assert.equal(jsonRoundtrip.ok, true, `V2 JSON roundtrip failed for ${presetName}`);

      const downgraded = migrateV2ToV1(migrated.data);
      assert.equal(downgraded.ok, true, `V2->V1 downgrade failed for ${presetName}`);
      if (!downgraded.ok) continue;

      const before = generateBuilding(parameters, false, () => material);
      const after = generateBuilding(downgraded.data.params, false, () => material);
      try {
        const beforeHash = computeGroupGeometryFingerprint(before.buildingGroup);
        const afterHash = computeGroupGeometryFingerprint(after.buildingGroup);
        assert.deepEqual(afterHash, beforeHash, `Geometry changed after V1->V2->V1 on ${presetName}`);
      } finally {
        disposeBuildingGeometry(before.buildingGroup, before.smokeGroup);
        disposeBuildingGeometry(after.buildingGroup, after.smokeGroup);
      }
    }
  } finally {
    material.dispose();
  }
});

test('R1: migration rejects ambiguous multi-family V1 documents and resolves with explicit preferredFamilyId', () => {
  const state = createInitialState('mushroomHouse');
  const hivePreset = copyPreset('hiveHouse');
  const ambiguousParams = { ...state.parameters, hive: hivePreset.hive };
  const ambiguousV1 = serializeRecipeDocument(ambiguousParams, state.shader, {
    name: 'Ambigua',
    basePreset: 'mushroomHouse',
    seed: null,
  });

  const rejected = migrateV1ToV2(ambiguousV1);
  assert.equal(rejected.ok, false);
  if (!rejected.ok) {
    assert.ok(rejected.errors.some((error) => error.code === 'recipe.ambiguousFamily'));
  }

  const disambiguated = migrateV1ToV2(ambiguousV1, { preferredFamilyId: 'hiveHouse' });
  assert.equal(disambiguated.ok, true);
  if (disambiguated.ok) {
    assert.equal(disambiguated.data.generator.familyId, 'hiveHouse');
    assert.equal(disambiguated.data.generator.generatorVersion, 1);
    assert.equal(disambiguated.data.parameters.mushroom, undefined);
    assert.ok(disambiguated.warnings.some((warning) => warning.code === 'recipe.familyDisambiguated'));
  }
});

test('R1: parseRecipeV2 rejects unknown keys, invalid family versions, duplicate lockedPaths, and mismatched family blocks', () => {
  const studio = createAgentStudio('terraceHouse');
  const exported = studio.runCommand('recipe.v2.export');
  assert.equal(exported.ok, true);
  const valid = exported.result as Record<string, unknown>;

  const unknownField = parseRecipeV2({ ...valid, mysteryField: true });
  assert.equal(unknownField.ok, false);

  const duplicateLock = parseRecipeV2({ ...valid, lockedPaths: ['parameters.width', 'parameters.width'] });
  assert.equal(duplicateLock.ok, false);

  const wrongFamily = parseRecipeV2({
    ...valid,
    generator: { name: 'PolyCraft Studio', familyId: 'mushroomHouse', generatorVersion: 9 },
  });
  assert.equal(wrongFamily.ok, false);
});

test('R1: agent commands recipe.migrate and recipe.v2.export expose happy and error paths headlessly', () => {
  const studio = createAgentStudio('hiveHouse');
  const v2Result = studio.runCommand('recipe.v2.export');
  assert.equal(v2Result.ok, true);
  const v2 = v2Result.result as { schemaVersion: number; generator: { familyId: string }; structuralArchetypeId: string };
  assert.equal(v2.schemaVersion, 2);
  assert.equal(v2.generator.familyId, 'hiveHouse');
  assert.equal(v2.structuralArchetypeId, 'hexagonal-cellular');

  const migratedCurrent = studio.runCommand('recipe.migrate');
  assert.equal(migratedCurrent.ok, true);

  const invalidFamily = studio.runCommand('recipe.migrate', { preferredFamilyId: 'spaceship' });
  assert.equal(invalidFamily.ok, false);
  assert.equal(invalidFamily.errors?.[0]?.code, 'recipe.family.invalid');
});
