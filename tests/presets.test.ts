import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, estimateModelMegabytes, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { serializeRecipe, serializeWavefrontObject } from '../src/export/serialize';
import { copyPreset, isPresetName } from '../src/model/presets';
import originalPresets from './fixtures/original-presets.json' with { type: 'json' };
import facadeCorrections from './fixtures/facade-corrections.json' with { type: 'json' };
import { randomizeBuilding } from '../src/model/randomize';
import { parseStudioDocument, recipeSchemaVersion } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

const facadeReferences: Partial<Record<string, (typeof facadeCorrections.presets)[keyof typeof facadeCorrections.presets]>> =
  facadeCorrections.presets;

for (const [presetName, original] of Object.entries(originalPresets)) {
  test(`mantém a receita e verifica a geometria de ${presetName}`, () => {
    assert.ok(isPresetName(presetName));
    const parameters = copyPreset(presetName);
    const { shader } = createInitialState();
    const material = new MeshBasicMaterial();
    const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
    try {
      const reference = facadeReferences[presetName];
      assert.ok(reference, presetName);
      assert.deepEqual(getBuildingStatistics(buildingGroup), { triangles: reference.triangles, parts: reference.parts });
      const megabytes = estimateModelMegabytes(buildingGroup);
      assert.ok(Number.isFinite(megabytes) && megabytes > 0.05 && megabytes < 100, `tamanho inesperado: ${megabytes}`);
      const exported = JSON.parse(serializeRecipe(parameters, shader)) as unknown;
      const parsedExport = parseStudioDocument(exported);
      assert.equal(parsedExport.ok, true);
      if (parsedExport.ok) {
        assert.equal(parsedExport.data.schemaVersion, recipeSchemaVersion);
        assert.deepEqual(parsedExport.data.params, parameters);
      }
      const migrated = parseStudioDocument(original.recipe);
      assert.equal(migrated.ok, true);
      if (migrated.ok) assert.deepEqual(migrated.data.params, parameters);

      const objectSource = serializeWavefrontObject(buildingGroup, presetName, new Date('2026-01-01T00:00:00Z'));
      const geometry = objectSource.replace(/Generated: .*/, 'Generated:');
      const geometryHash = createHash('sha256').update(geometry).digest('hex');
      assert.equal(geometryHash, reference.geometryHash);
      const preservedGeometry = excludeObjectGeometry(geometry, new Set(reference.changedObjects));
      assert.equal(createHash('sha256').update(preservedGeometry).digest('hex'), reference.preservedGeometryHash);
    } finally {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
      material.dispose();
    }
  });
}

function excludeObjectGeometry(geometry: string, excludedObjects: ReadonlySet<string>) {
  let skipsCurrentPart = false;
  let skippedVertices = 0;
  const retainedLines: string[] = [];
  for (const line of geometry.trim().split('\n')) {
    if (line.startsWith('o ')) skipsCurrentPart = excludedObjects.has(line.slice(2));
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
  const compactBuilding = randomizeBuilding(() => 0);
  const tallBuilding = randomizeBuilding(() => 0.999999);

  assert.equal(compactBuilding.floors, 1);
  assert.equal(tallBuilding.floors, 8);
  assert.equal(parameters.floors, 2);
  assert.notStrictEqual(compactBuilding.colors, parameters.colors);
  assert.equal(compactBuilding.basePadding, 1);
  assert.equal(tallBuilding.basePadding, 4);
});
