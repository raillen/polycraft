import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';
import type { FamilyControl } from '../src/families/schema';
import { hiveSchema } from '../src/families/schemas';
import { hiveRanges } from '../src/model/hive';
import type { HiveParameters } from '../src/model/hive';
import type { BuildingParameters } from '../src/model/parameters';
import { copyPreset } from '../src/model/presets';
import { randomizeStudioFromSeed } from '../src/model/randomize';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

const { shader } = createInitialState();

function validateRecipe(parameters: BuildingParameters) {
  return parseStudioDocument(serializeRecipeDocument(parameters, shader));
}

function hiveOf(parameters: BuildingParameters): HiveParameters {
  const hive = parameters.hive;
  assert.ok(hive, 'parâmetros sem receita de colmeia');
  return hive;
}

// Valor diferente do atual para cada tipo de controle, sem inventar opções.
function alternativeValue(control: FamilyControl, parameters: BuildingParameters): number | string | boolean {
  if (control.kind === 'number') return control.min + control.step;
  if (control.kind === 'select') {
    const current = control.read(parameters);
    return control.options.find(option => option.value !== current)?.value ?? current;
  }
  return !control.read(parameters);
}

function writeControl(control: FamilyControl, parameters: BuildingParameters, value: number | string | boolean) {
  if (control.kind === 'number') return control.write(parameters, value as number);
  if (control.kind === 'select') return control.write(parameters, value as string);
  return control.write(parameters, value as boolean);
}

test('a receita da casa-colmeia valida, preserva a colmeia e rejeita campos inválidos', () => {
  const parameters = copyPreset('hiveHouse');
  const hive = hiveOf(parameters);

  const parsed = validateRecipe(parameters);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.data.params.hive, hive);

  const document = serializeRecipeDocument(parameters, shader);
  assert.equal(document.generatorVersion, 1, 'a colmeia usa a versão de gerador padrão');
  assert.equal(document.generatorId, undefined, 'a colmeia não introduz generatorId próprio');

  const invalidCases: [string, BuildingParameters][] = [
    ['variante desconhecida', { ...parameters, hive: { ...hive, variant: 'nope' } as never }],
    ['campo desconhecido', { ...parameters, hive: { ...hive, pool: true } as never }],
    ['raio fora da faixa', { ...parameters, hive: { ...hive, cellRadius: hiveRanges.cellRadius.max + 1 } }],
    ['células fracionárias', { ...parameters, hive: { ...hive, cellCount: 2.5 } }],
    ['material inválido', { ...parameters, hive: { ...hive, wallMaterial: 'glass' } as never }],
    ['booleano inválido', { ...parameters, hive: { ...hive, hasMullions: 'sim' } as never }],
  ];
  for (const [label, invalid] of invalidCases) {
    assert.equal(validateRecipe(invalid).ok, false, label);
  }

  const unknownField = validateRecipe({ ...parameters, hive: { ...hive, pool: true } as never });
  assert.equal(unknownField.ok, false);
  if (!unknownField.ok) assert.ok(unknownField.errors.some(error => error.code === 'params.hive.unknown'));

  const outOfRange = validateRecipe({ ...parameters, hive: { ...hive, cellRadius: hiveRanges.cellRadius.max + 1 } });
  assert.equal(outOfRange.ok, false);
  if (!outOfRange.ok) {
    assert.ok(outOfRange.errors.some(error => error.code === 'number.range' && error.path === 'params.hive.cellRadius'));
  }
});

test('a seed reproduz a variação da casa-colmeia dentro das faixas', () => {
  const first = randomizeStudioFromSeed(createInitialState('hiveHouse'), 7351);
  const repeated = randomizeStudioFromSeed(createInitialState('hiveHouse'), 7351);
  assert.deepEqual(repeated, first);
  assert.equal(first.isVariation, true);
  assert.equal(first.seed, 7351);

  const hive = hiveOf(first.parameters);
  assert.ok(hive.cellCount >= hiveRanges.cellCount.min && hive.cellCount <= hiveRanges.cellCount.max, 'células fora da faixa');
  assert.ok(hive.cellDepth >= hiveRanges.cellDepth.min && hive.cellDepth <= hiveRanges.cellDepth.max, 'profundidade fora da faixa');

  const other = randomizeStudioFromSeed(createInitialState('hiveHouse'), 7352);
  assert.notDeepEqual(other.parameters.hive, hive);
});

test('o registro expõe hive.set, o schema da família e a receita exportável', () => {
  const studio = createAgentStudio('hiveHouse');
  const listed = studio.runCommand('commands.list').result as { id: string }[];
  assert.ok(listed.some(spec => spec.id === 'hive.set'), 'comando hive.set ausente');

  const applied = studio.runCommand('hive.set', { options: { cellCount: 9 } });
  assert.ok(applied.ok);
  assert.equal(studio.getState().parameters.hive?.cellCount, 9);

  const rejected = studio.runCommand('hive.set', { options: 'nove' });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.errors?.[0]?.code, 'hive.invalid');

  const control = studio.runCommand('family.control.set', { family: 'hiveHouse', control: 'hive-cellCount', value: 5 });
  assert.ok(control.ok);
  assert.equal(studio.getState().parameters.hive?.cellCount, 5);

  const wrongType = studio.runCommand('family.control.set', { family: 'hiveHouse', control: 'hive-cellCount', value: '5' });
  assert.equal(wrongType.ok, false);
  assert.equal(wrongType.errors?.[0]?.code, 'control.type');

  const variant = studio.runCommand('family.control.set', { family: 'hiveHouse', control: 'hive-variant', value: 'alveolar' });
  assert.ok(variant.ok);
  assert.equal(studio.getState().parameters.hive?.variant, 'alveolar');

  const schemas = studio.runCommand('schema.list');
  assert.ok(schemas.ok);
  assert.ok(Object.hasOwn(schemas.result as object, 'hiveHouse'), 'schema hiveHouse ausente');

  const loaded = studio.runCommand('preset.load', { preset: 'hiveHouse' });
  assert.ok(loaded.ok);
  assert.equal(studio.getState().activePreset, 'hiveHouse');

  const exported = studio.runCommand('export.recipe');
  assert.ok(exported.ok);
  const document = exported.result as { params: { hive?: HiveParameters }; generatorVersion: number };
  assert.ok(document.params.hive, 'receita exportada sem colmeia');
  assert.equal(document.generatorVersion, 1);
});

test('o schema da colmeia dirige a UI e cada controle é acionável pelo registro', () => {
  const studio = createAgentStudio('hiveHouse');
  const parameters = studio.getState().parameters;
  const identifiers = hiveSchema.controls.map(control => control.id);
  assert.equal(hiveSchema.id, 'hiveHouse');
  assert.equal(new Set(identifiers).size, identifiers.length, 'ids de controle duplicados');

  for (const control of hiveSchema.controls) {
    assert.ok(control.id.startsWith('hive-'), control.id);
    assert.ok(control.label.length > 0, control.id);
    const value = alternativeValue(control, parameters);
    assert.equal(control.read(writeControl(control, parameters, value)), value, `${control.id} não reflete o valor escrito`);

    const applied = studio.runCommand('family.control.set', { family: 'hiveHouse', control: control.id, value });
    assert.ok(applied.ok, `${control.id} rejeitado pelo registro`);
    assert.equal(control.read(studio.getState().parameters), value, `${control.id} divergiu no estado`);
  }
});

test('a casa-colmeia gera painéis hexagonais e exporta malha', () => {
  const studio = createAgentStudio('hiveHouse');
  const panels = studio.runCommand('scene.query', { namePrefix: 'HiveShell_' });
  assert.ok(panels.ok);
  assert.ok(Array.isArray(panels.result) && panels.result.length > 0, 'nenhuma casca HiveShell_ gerada');

  const metrics = studio.runCommand('scene.metrics');
  assert.ok(metrics.ok);
  assert.ok((metrics.result as { triangles: number }).triangles > 0, 'malha vazia');

  const objectSource = studio.runCommand('export.obj');
  assert.ok(objectSource.ok);
  assert.ok(typeof objectSource.result === 'string' && objectSource.result.includes('v '), 'OBJ sem vértices');

  const validation = studio.runCommand('scene.validate');
  assert.ok(validation.ok);
});
