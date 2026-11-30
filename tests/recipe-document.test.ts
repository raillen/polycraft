import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serializeProject, serializeRecipe } from '../src/export/serialize';
import { copyPreset, presets } from '../src/model/presets';
import { parseStudioDocument } from '../src/model/recipe-document';
import { randomizeBuildingFromSeed, randomizeStudio } from '../src/model/randomize';
import { deriveSubSeeds } from '../src/core/seed';
import { createInitialState } from '../src/model/studio';
import { shaderModes } from '../src/model/settings';

test('receitas versionadas preservam todos os presets no roundtrip', () => {
  const { shader } = createInitialState();
  for (const name of Object.keys(presets)) {
    const parameters = copyPreset(name as keyof typeof presets);
    const parsed = parseStudioDocument(JSON.parse(serializeRecipe(parameters, shader)) as unknown);
    assert.equal(parsed.ok, true, name);
    if (parsed.ok) {
      assert.equal(parsed.data.kind, 'recipe');
      assert.deepEqual(parsed.data.params, parameters);
      assert.deepEqual(parsed.data.shader, shader);
    }
  }
});

test('a migração legada converte aliases sem perder dados', () => {
  const parameters = copyPreset('modernHouse');
  const { shader } = createInitialState();
  const legacy = {
    generator: 'PolyCraft Studio',
    category: 'Houses & Buildings',
    shader,
    params: {
      ...parameters,
      hasArchDetails: parameters.hasArchitecturalDetails,
      hasAcUnits: parameters.hasAirConditioningUnits,
      windowCols: parameters.windowColumns,
      doorPos: parameters.doorPosition,
    },
  };
  delete (legacy.params as Partial<typeof parameters>).hasArchitecturalDetails;
  delete (legacy.params as Partial<typeof parameters>).hasAirConditioningUnits;
  delete (legacy.params as Partial<typeof parameters>).windowColumns;
  delete (legacy.params as Partial<typeof parameters>).doorPosition;
  const parsed = parseStudioDocument(legacy);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.deepEqual(parsed.data.params, parameters);
    assert.ok(parsed.warnings.some(warning => warning.code === 'schema.migrated'));
  }
});

test('o parser rejeita tipos, faixas, enums, chaves e versões inválidas', () => {
  const parameters = copyPreset('modernHouse');
  const { shader } = createInitialState();
  const valid = JSON.parse(serializeRecipe(parameters, shader)) as Record<string, unknown>;
  const invalidCases: Array<[string, (document: Record<string, unknown>) => void]> = [
    ['versão futura', document => { document.schemaVersion = 2; }],
    ['campo desconhecido', document => { document.unknown = true; }],
    ['número inválido', document => { (document.params as Record<string, unknown>).width = '6'; }],
    ['faixa inválida', document => { (document.params as Record<string, unknown>).floors = 0; }],
    ['enum inválido', document => { (document.params as Record<string, unknown>).roofType = 'invalid'; }],
    ['cor inválida', document => { ((document.params as Record<string, unknown>).colors as Record<string, unknown>).wall = 'red'; }],
    ['shader inválido', document => { (document.shader as Record<string, unknown>).mode = 'invalid'; }],
  ];
  for (const [name, mutate] of invalidCases) {
    const document = structuredClone(valid);
    mutate(document);
    const parsed = parseStudioDocument(document);
    assert.equal(parsed.ok, false, name);
    if (!parsed.ok) assert.ok(parsed.errors.length > 0, name);
  }
});

test('projetos versionados restauram viewport, câmera e proporção', () => {
  const state = createInitialState();
  const camera = { target: [1, 2, 3] as const, orbit: { radius: 18, theta: 0.4, phi: 1.1 } };
  const viewport = { ...state.viewport, renderQuality: 'high' as const };
  const source = serializeProject(state.parameters, state.shader, viewport, camera, 1.5, {
    name: 'Projeto de teste', basePreset: 'modernHouse', seed: 42,
  });
  const parsed = parseStudioDocument(JSON.parse(source) as unknown);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.kind, 'project');
    if (parsed.data.kind === 'project') {
      assert.deepEqual(parsed.data.viewport, viewport);
      assert.deepEqual(parsed.data.camera, camera);
      assert.equal(parsed.data.aspect, 1.5);
    }
  }
});

test('a seed reproduz parâmetros e desgaste e preserva o shader', () => {
  const state = createInitialState();
  const first = randomizeStudio(state, () => 0.25);
  const repeated = randomizeStudio(state, () => 0.25);
  assert.deepEqual(first, repeated);
  assert.equal(first.seed, repeated.seed);
  assert.equal(first.parameters.seed, first.seed);
  assert.equal(first.parameters.architecture?.weatheringSeed, deriveSubSeeds(first.seed!).wear);
  assert.notDeepEqual(randomizeBuildingFromSeed(1), randomizeBuildingFromSeed(2));
});

test('todos os modos de shader e o SSAO sobrevivem ao roundtrip', () => {
  const state = createInitialState();
  for (const mode of shaderModes) {
    const shader = { ...state.shader, mode, ambientOcclusion: true };
    const parsed = parseStudioDocument(JSON.parse(serializeRecipe(state.parameters, shader)) as unknown);
    assert.equal(parsed.ok, true, mode);
    if (parsed.ok) assert.deepEqual(parsed.data.shader, shader);
  }
});

test('o projeto legado recebe qualidade equilibrada por padrão', () => {
  const state = createInitialState();
  const viewport: Partial<typeof state.viewport> = { ...state.viewport };
  delete viewport.renderQuality;
  const parsed = parseStudioDocument({
    schemaVersion: 1, kind: 'project', generator: 'PolyCraft Studio', generatorVersion: 1,
    category: 'Houses & Buildings', name: 'Projeto legado', basePreset: null, seed: null,
    shader: state.shader, params: state.parameters, viewport,
    camera: { target: [0, 0, 0], orbit: { radius: 10, theta: 0, phi: 1 } }, aspect: 1,
  });
  assert.equal(parsed.ok, true);
  if (parsed.ok && parsed.data.kind === 'project') assert.equal(parsed.data.viewport.renderQuality, 'balanced');
});

test('a receita legada recebe SSAO desligado por padrão', () => {
  const state = createInitialState();
  const legacyShader: Partial<typeof state.shader> = { ...state.shader };
  delete legacyShader.ambientOcclusion;
  const parsed = parseStudioDocument({
    generator: 'PolyCraft Studio', category: 'Houses & Buildings', shader: legacyShader, params: state.parameters,
  });
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.data.shader.ambientOcclusion, false);
});

test('seeds de 32 bits permanecem válidas na receita e no desgaste', () => {
  const state = createInitialState();
  const variation = randomizeStudio(state, () => 0.9);
  assert.ok(variation.seed !== null && variation.seed > 2_147_483_647);
  assert.equal(variation.parameters.architecture?.weatheringSeed, deriveSubSeeds(variation.seed!).wear);
  const parsed = parseStudioDocument(JSON.parse(serializeRecipe(variation.parameters, variation.shader, {
    name: variation.documentName, basePreset: null, seed: variation.seed,
  })) as unknown);
  assert.equal(parsed.ok, true);
});
