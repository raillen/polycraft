import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { serializeRecipe, serializeWavefrontObject } from '../src/export/serialize';
import { copyPreset, isPresetName, presets } from '../src/model/presets';
import originalPresets from './fixtures/original-presets.json' with { type: 'json' };
import roofCorrections from './fixtures/roof-corrections.json' with { type: 'json' };
import { randomizeBuilding } from '../src/model/randomize';
import { createInitialState } from '../src/model/studio';

// As referências vieram dos botões de seleção e exportação do HTML original.
assert.deepEqual(Object.keys(originalPresets), Object.keys(presets));

for (const presetName of Object.keys(originalPresets)) {
  test(`mantém a receita e verifica a geometria de ${presetName}`, () => {
    assert.ok(isPresetName(presetName));
    const original = originalPresets[presetName];
    assert.ok(original);
    const parameters = copyPreset(presetName);
    const { shader } = createInitialState();
    const material = new MeshBasicMaterial();
    const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
    try {
      const corrected: Partial<Record<string, (typeof roofCorrections.presets)[keyof typeof roofCorrections.presets]>> = roofCorrections.presets;
      const roofCorrection = corrected[presetName];
      assert.deepEqual(getBuildingStatistics(buildingGroup), {
        triangles: roofCorrection?.triangles ?? Number(original.triangles.replaceAll('.', '')),
        parts: roofCorrection?.parts ?? Number(original.parts),
      });
      assert.deepEqual(JSON.parse(serializeRecipe(parameters, shader)), original.recipe);

      const objectSource = serializeWavefrontObject(buildingGroup, presetName, new Date('2026-01-01T00:00:00Z'));
      const geometry = objectSource.replace(/Generated: .*/, 'Generated:');
      const geometryHash = createHash('sha256').update(geometry).digest('hex');
      assert.equal(geometryHash, roofCorrection?.geometryHash ?? original.geometryHash);
      if (roofCorrection) {
        const unmodifiedGeometry = createHash('sha256').update(excludeSolarGeometry(geometry)).digest('hex');
        assert.equal(unmodifiedGeometry, roofCorrection.geometryWithoutSolarHash);
      }
    } finally {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
      material.dispose();
    }
  });
}

function excludeSolarGeometry(geometry: string) {
  let skipsCurrentPart = false;
  let skippedVertices = 0;
  const retainedLines: string[] = [];
  for (const line of geometry.trim().split('\n')) {
    if (line.startsWith('o ')) skipsCurrentPart = /^o Solar(?:Frame|Cell|Stand[LR]?)$/.test(line);
    if (skipsCurrentPart) {
      if (line.startsWith('v ')) skippedVertices++;
      continue;
    }
    // Sem estes vértices, os índices do OBJ precisam ser ajustados nas faces seguintes.
    const face = line.startsWith('f ') ? line.slice(2).split(' ').map(index => Number(index) - skippedVertices) : undefined;
    retainedLines.push(face ? `f ${face.join(' ')}` : line);
  }
  return retainedLines.join('\n');
}

test('gera uma variação com dados independentes e vale para os dois extremos do sorteio', () => {
  const parameters = copyPreset('modernHouse');
  const compactBuilding = randomizeBuilding(parameters, () => 0);
  const tallBuilding = randomizeBuilding(parameters, () => 0.999999);

  assert.equal(compactBuilding.floors, 1);
  assert.equal(tallBuilding.floors, 8);
  assert.equal(parameters.floors, 2);
  assert.notStrictEqual(compactBuilding.colors, parameters.colors);
  assert.equal(compactBuilding.basePadding, parameters.basePadding);
  assert.equal(tallBuilding.basePadding, parameters.basePadding);
});
