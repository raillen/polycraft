import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getArchitectureOptions } from '../src/model/architecture';
import { optionValues } from '../src/model/parameters';
import { randomizeStudio, randomizeStudioFromSeed } from '../src/model/randomize';
import { createInitialState } from '../src/model/studio';
import { facadeSides, maximumWindowColumns } from '../src/model/window-layout';

test('o sorteio cobre modelo, arquitetura e aparência sem alterar o shader', () => {
  let seed = 19;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const initial = createInitialState();
  const variations = Array.from({ length: 256 }, () => randomizeStudio(initial, random));
  const distinct = (values: readonly unknown[]) => new Set(values.map(value => JSON.stringify(value)));
  const model = variations.map(variation => variation.parameters);
  const architecture = model.map(parameters => getArchitectureOptions(parameters.architecture));

  for (const key of Object.keys(initial.parameters) as Array<keyof typeof initial.parameters>) {
    assert.ok(distinct(model.map(parameters => parameters[key])).size > 1, key);
  }
  for (const key of Object.keys(getArchitectureOptions()) as Array<keyof ReturnType<typeof getArchitectureOptions>>) {
    // Letreiro é campo personalizado: não entra na cobertura do sorteio.
    if (key === 'hasNeonSign' || key === 'signText') continue;
    assert.ok(distinct(architecture.map(options => options[key])).size > 1, key);
  }
  for (const [name, options] of Object.entries(optionValues)) {
    const observed = new Set(model.map(parameters => parameters[name as keyof typeof optionValues]));
    for (const option of options) assert.ok(observed.has(option), `${name} / ${option}`);
  }
  assert.ok(variations.every(variation => JSON.stringify(variation.shader) === JSON.stringify(initial.shader)));
  assert.deepEqual(new Set(variations.map(variation => variation.viewport.isNight)), new Set([true, false]));
  const layouts = model.flatMap(parameters => parameters.windowLayout ? [parameters.windowLayout] : []);
  assert.ok(layouts.length > 0 && layouts.length < model.length);
  assert.deepEqual(new Set(layouts.map(layout => layout.linkSides)), new Set([true, false]));
  for (const layout of layouts) {
    if (layout.linkSides) assert.equal(layout.counts.left, layout.counts.right);
    for (const side of facadeSides) {
      assert.ok(Number.isInteger(layout.counts[side]) && layout.counts[side] >= 0 && layout.counts[side] <= maximumWindowColumns);
    }
  }
  for (const side of facadeSides) assert.ok(distinct(layouts.map(layout => layout.counts[side])).size > 1);
  const modelsWithCustomBalconies = model.filter(parameters => parameters.floors > 1 && parameters.balconySides !== undefined);
  for (const side of facadeSides) {
    assert.deepEqual(new Set(modelsWithCustomBalconies.map(parameters => parameters.balconySides?.includes(side))), new Set([true, false]));
    const options = model.map(parameters => parameters.facadeWindowOptions?.[side]);
    assert.deepEqual(new Set(options.map(values => values?.shutters)), new Set([undefined, 'none', 'open', 'closed']));
    assert.deepEqual(new Set(options.map(values => values?.windowGlow)), new Set([undefined, true, false]));
    assert.deepEqual(new Set(options.map(values => values?.hasFlowerBoxes)), new Set([undefined, true, false]));
  }
  assert.ok(model.some(parameters => parameters.balconySides === undefined));
  assert.ok(model.every(parameters => parameters.floors > 1 || parameters.balconySides?.every(side => side === 'front') !== false));
});

test('a mesma seed restaura a mesma variação convencional e orgânica', () => {
  const initial = createInitialState();
  const first = randomizeStudioFromSeed(initial, 123_456_789);
  const repeated = randomizeStudioFromSeed(createInitialState(), 123_456_789);
  assert.deepEqual(repeated, first);
  assert.equal(first.seed, 123_456_789);
  assert.match(first.documentName, /123456789/);
  assert.notDeepEqual(randomizeStudioFromSeed(initial, 123_456_790).parameters, first.parameters);

  const mushroom = createInitialState('mushroomHouse');
  const mushroomFirst = randomizeStudioFromSeed(mushroom, 42);
  const mushroomRepeated = randomizeStudioFromSeed(createInitialState('mushroomHouse'), 42);
  assert.deepEqual(mushroomRepeated.parameters, mushroomFirst.parameters);
  assert.equal(mushroomFirst.seed, 42);
});

test('o sorteio usa combinações aplicáveis e preserva controles de câmera e inspeção', () => {
  const initial = createInitialState();
  const viewport = { ...initial.viewport, wireframe: true, showGrid: false, showDiagnostics: true, autoRotate: true };
  for (const random of [0, 0.2, 0.49, 0.68, 0.85, 0.99999]) {
    const { parameters, viewport: presentation } = randomizeStudio({ ...initial, viewport }, () => random);
    const options = getArchitectureOptions(parameters.architecture);
    if (options.annexSide === 'none') assert.equal(options.hasAnnexTerrace, false);
    if (parameters.floors === 1) assert.equal(options.hasExternalStair, false);
    if (!parameters.showBase) assert.equal(parameters.showFoliage, false);
    if (parameters.roofType !== 'flat') assert.equal(parameters.hasRoofGarden, false);
    assert.deepEqual({ ...presentation, isNight: viewport.isNight }, viewport);
  }
});
