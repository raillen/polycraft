import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { copyPreset } from '../src/model/presets';
import { randomizeCafe, randomizeStudio } from '../src/model/randomize';
import { createInitialState } from '../src/model/studio';

test('a geração procedural não sorteia texto de placa', () => {
  const variation = randomizeStudio(createInitialState(), () => 0.42);
  assert.equal(variation.parameters.architecture?.hasNeonSign, false);
  assert.equal(variation.parameters.architecture?.signText ?? '', '');
});

test('o texto personalizado sobrevive ao sorteio', () => {
  const state = createInitialState();
  state.parameters = {
    ...state.parameters,
    architecture: { ...state.parameters.architecture, hasNeonSign: true, signText: 'MY CAFE', signStyle: 'neon', signPlacement: 'facade' },
  };
  const variation = randomizeStudio(state, () => 0.42);
  assert.equal(variation.parameters.architecture?.signText, 'MY CAFE');
  assert.equal(variation.parameters.architecture?.hasNeonSign, true);

  const cafe = copyPreset('cafeRestaurant');
  cafe.architecture = { ...cafe.architecture, signText: 'BISTRÔ 9' };
  const cafeVariation = randomizeCafe(cafe, 4242);
  assert.equal(cafeVariation.architecture?.signText, 'BISTRÔ 9');
});

test('placa sem texto não gera letreiro', () => {
  const parameters = copyPreset('cafeRestaurant');
  parameters.architecture = { ...parameters.architecture, signText: '' };
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
  try {
    let letters = 0;
    buildingGroup.traverse(object => {
      if (object.name.startsWith('SignLetter') || object.name === 'ShopLetter') letters++;
    });
    assert.equal(letters, 0);
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});