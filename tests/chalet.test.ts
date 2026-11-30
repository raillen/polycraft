import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { createBuildingMaterials } from '../src/building/materials';
import { createAgentStudio } from '../src/core/agent-api';
import { copyPreset } from '../src/model/presets';
import { randomizeChalet } from '../src/model/randomize';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';
import type { BuildingParameters } from '../src/model/parameters';

function generate(parameters: BuildingParameters) {
  const material = new MeshBasicMaterial();
  const generated = generateBuilding(parameters, false, () => material);
  return { material, ...generated };
}

function findPart(group: ReturnType<typeof generate>['buildingGroup'], prefix: string) {
  let found: unknown;
  group.traverse(object => {
    if (!found && object.name.startsWith(prefix)) found = object;
  });
  return found;
}

test('o chalé de montanha gera volume, cobertura, varanda e detalhes', () => {
  const parameters = copyPreset('mountainChalet');
  const { buildingGroup, smokeGroup, material } = generate(parameters);
  try {
    const statistics = getBuildingStatistics(buildingGroup);
    assert.ok(statistics.triangles > 1000 && statistics.parts > 40);
    for (const name of ['Foundation', 'GableWall', 'GableSlopeL', 'GableSlopeR', 'RoofRidge', 'Chimney']) {
      assert.ok(buildingGroup.getObjectByName(name), name);
    }
    assert.ok(findPart(buildingGroup, 'EaveBracketL_'), 'suportes do beiral');
    assert.ok(findPart(buildingGroup, 'GableWindowFrame_F'), 'janela da cumeeira');
    assert.ok(findPart(buildingGroup, 'VerandaPost_'), 'postes da varanda');
    assert.ok(findPart(buildingGroup, 'Dormer'), 'mansarda');

    const leftSlope = buildingGroup.getObjectByName('GableSlopeL');
    const rightSlope = buildingGroup.getObjectByName('GableSlopeR');
    assert.ok(leftSlope && rightSlope);
    const leftBox = new Box3().setFromObject(leftSlope);
    const rightBox = new Box3().setFromObject(rightSlope);
    assert.ok(leftBox.min.x < -parameters.width / 2, 'beiral esquerdo cobre a parede');
    assert.ok(rightBox.max.x > parameters.width / 2, 'beiral direito cobre a parede');
    const ridge = buildingGroup.getObjectByName('RoofRidge');
    assert.ok(ridge);
    const ridgeBox = new Box3().setFromObject(ridge);
    const wallTop = parameters.foundationHeight + parameters.floors * parameters.floorHeight;
    assert.ok(ridgeBox.max.y > wallTop + parameters.roofHeight * 0.8, 'cumeeira acima das paredes');
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});

test('a fundação de pedra usa a superfície stone', () => {
  const parameters = copyPreset('mountainChalet');
  const textureKeys: string[] = [];
  const material = new MeshBasicMaterial();
  const materials = createBuildingMaterials(parameters, false, (_color, options) => {
    if (options?.textureKey) textureKeys.push(options.textureKey);
    return material;
  });
  try {
    assert.ok(materials.foundation);
    assert.ok(textureKeys.includes('stone'), 'superfície de pedra presente');
  } finally {
    material.dispose();
  }
});

test('a receita do chalé preserva o bloco chalet e valida', () => {
  const parameters = copyPreset('mountainChalet');
  const { shader } = createInitialState();
  const document = serializeRecipeDocument(parameters, shader, { name: 'Chalé', basePreset: 'mountainChalet', seed: null });
  const parsed = parseStudioDocument(document);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.data.params, parameters);

  const invalidVariant = parseStudioDocument({ ...document, params: { ...parameters, chalet: { ...parameters.chalet, variant: 'castle' } } });
  assert.equal(invalidVariant.ok, false);
  const unknownField = parseStudioDocument({ ...document, params: { ...parameters, chalet: { ...parameters.chalet, pool: true } } });
  assert.equal(unknownField.ok, false);
});

test('a mesma seed reproduz a variação do chalé', () => {
  const parameters = copyPreset('mountainChalet');
  const first = randomizeChalet(parameters, 424242);
  const repeated = randomizeChalet(copyPreset('mountainChalet'), 424242);
  assert.deepEqual(repeated, first);
  assert.ok(first.chalet);
  const different = randomizeChalet(parameters, 424243);
  assert.notDeepEqual(different, first);
});

test('postes da varanda não atravessam telhados nem flutuam', () => {
  const parameters = copyPreset('mountainChalet');
  const { buildingGroup, smokeGroup, material } = generate(parameters);
  try {
    const posts: { name: string; box: Box3 }[] = [];
    const overhead: Box3[] = [];
    buildingGroup.traverse(object => {
      if (object.name.startsWith('VerandaPost_') && !object.name.endsWith('_Base') && !object.name.endsWith('_Footing')) {
        posts.push({ name: object.name, box: new Box3().setFromObject(object) });
      }
      if (/Roof|Porch|Awning|Canopy|Dormer/.test(object.name) && !object.name.startsWith('VerandaPost')) {
        overhead.push(new Box3().setFromObject(object));
      }
    });
    assert.ok(posts.length > 0, 'varanda com postes');
    for (const post of posts) {
      assert.ok(post.box.min.y >= -0.01, `${post.name} abaixo do solo`);
      for (const box of overhead) {
        assert.ok(!post.box.intersectsBox(box), `${post.name} atravessa cobertura`);
      }
    }
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});

test('as variantes A-frame e refúgio geram sem erro', () => {
  const aFrame = copyPreset('mountainChalet');
  aFrame.roofType = 'aFrame';
  aFrame.chalet = { ...aFrame.chalet!, variant: 'aFrame' };
  const aFrameResult = generate(aFrame);
  try {
    assert.ok(aFrameResult.buildingGroup.getObjectByName('GableWall'));
    assert.ok(getBuildingStatistics(aFrameResult.buildingGroup).triangles > 1000);
  } finally {
    disposeBuildingGeometry(aFrameResult.buildingGroup, aFrameResult.smokeGroup);
    aFrameResult.material.dispose();
  }

  const refuge = copyPreset('mountainChalet');
  refuge.floors = 1;
  refuge.balconyType = 'none';
  refuge.chalet = { ...refuge.chalet!, variant: 'refuge' };
  const refugeResult = generate(refuge);
  try {
    assert.ok(refugeResult.buildingGroup.getObjectByName('GableWall'));
    assert.equal(findPart(refugeResult.buildingGroup, 'VerandaPost_'), undefined);
  } finally {
    disposeBuildingGeometry(refugeResult.buildingGroup, refugeResult.smokeGroup);
    refugeResult.material.dispose();
  }
});

test('postes da varanda não cruzam coberturas nas seeds reportadas', () => {
  const studio = createAgentStudio('mountainChalet');
  const structure = /(Wall|Roof|Gable|Gambrel|Parapet|Trim|Fascia|Awning|Downspout|Gutter|Hip|Shed|Eave)/;
  for (const seed of [3352879382, 3591455047, 3138915095, 7919, 15838, 23757]) {
    assert.ok(studio.runCommand('seed.apply', { seed }).ok);
    const parts = studio.runCommand('scene.graph').result as { name: string }[];
    const posts = parts.filter(part => /^VerandaPost_\d+$/.test(part.name));
    const structures = parts.filter(part => structure.test(part.name) && !part.name.startsWith('VerandaPost'));
    for (const post of posts) {
      for (const structurePart of structures) {
        const hit = studio.runCommand('scene.intersections', { a: post.name, b: structurePart.name }).result;
        assert.equal(hit, false, `seed ${seed}: ${post.name} cruza ${structurePart.name}`);
      }
    }
  }
});
