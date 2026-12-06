import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { resolveAssetFamily } from '../src/core/asset-family';
import { computeGroupGeometryFingerprint } from '../src/core/geometry-fingerprint';
import { validateGeometryGroup } from '../src/core/validation';
import { copyPreset, presets } from '../src/model/presets';
import type { PresetName } from '../src/model/presets';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

interface BaselineFixture {
  baselinePhase: string;
  presetCount: number;
  presets: Record<
    string,
    {
      preset: string;
      familyId: string;
      fingerprint: {
        hash: string;
        meshes: number;
        triangles: number;
        vertices: number;
        bounds: {
          min: [number, number, number];
          max: [number, number, number];
          size: [number, number, number];
        };
      };
      validationValid: boolean;
      validationIssues: number;
      recipeV1RoundtripValid: boolean;
    }
  >;
}

const baselineFixture = JSON.parse(
  readFileSync(resolve('tests/fixtures/baseline-r0.json'), 'utf8'),
) as BaselineFixture;

const presetNames = Object.keys(presets) as PresetName[];
const lockedBaselinePresets = Object.keys(baselineFixture.presets) as PresetName[];

test('R0 baseline fixture covers all 10 existing presets deterministically', () => {
  assert.equal(baselineFixture.baselinePhase, 'R0');
  assert.equal(baselineFixture.presetCount, 10);
  assert.ok(presetNames.length >= 10);

  const material = new MeshBasicMaterial();
  try {
    for (const presetName of lockedBaselinePresets) {
      const expected = baselineFixture.presets[presetName];
      assert.ok(expected, `Missing baseline fixture for preset ${presetName}`);

      const parameters = copyPreset(presetName);
      const firstRun = generateBuilding(parameters, false, () => material);
      const secondRun = generateBuilding(parameters, false, () => material);

      try {
        const family = resolveAssetFamily(parameters);
        const firstFingerprint = computeGroupGeometryFingerprint(firstRun.buildingGroup);
        const secondFingerprint = computeGroupGeometryFingerprint(secondRun.buildingGroup);
        const validation = validateGeometryGroup(firstRun.buildingGroup);

        assert.equal(family.id, expected.familyId, `Family mismatch on ${presetName}`);
        assert.deepEqual(
          firstFingerprint,
          secondFingerprint,
          `Non-deterministic generation detected on ${presetName}`,
        );
        assert.deepEqual(
          firstFingerprint,
          expected.fingerprint,
          `Geometry regression detected on ${presetName}`,
        );
        assert.equal(validation.valid, true, `Validation failed on ${presetName}`);
        assert.equal(validation.issues.length, 0, `Unexpected validation issues on ${presetName}`);

        const state = createInitialState(presetName);
        const v1 = serializeRecipeDocument(parameters, state.shader, {
          name: presetName,
          basePreset: presetName,
          seed: parameters.seed ?? null,
        });
        const parsed = parseStudioDocument(v1);
        assert.equal(parsed.ok, true, `V1 recipe roundtrip failed on ${presetName}`);
      } finally {
        disposeBuildingGeometry(firstRun.buildingGroup, firstRun.smokeGroup);
        disposeBuildingGeometry(secondRun.buildingGroup, secondRun.smokeGroup);
      }
    }
  } finally {
    material.dispose();
  }
});
