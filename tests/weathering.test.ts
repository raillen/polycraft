import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { applyWeatheringColors, createWeatheringPlan } from '../src/building/weathering';
import type { BuildingParameters } from '../src/model/parameters';
import { copyPreset } from '../src/model/presets';

function colorValues(geometry: BoxGeometry) {
  const colors = geometry.getAttribute('color');
  assert.ok(colors);
  return Array.from(colors.array);
}

test('o desgaste por vértices é determinístico, visível e limitado à intensidade', () => {
  const firstGeometry = new BoxGeometry(2, 3, 0.2);
  const repeatedGeometry = new BoxGeometry(2, 3, 0.2);
  const lightGeometry = new BoxGeometry(2, 3, 0.2);
  const firstPlan = createWeatheringPlan('strong', 1.4, 0.9, 42, 'door');
  assert.ok(firstPlan);
  applyWeatheringColors(firstGeometry, firstPlan);
  applyWeatheringColors(repeatedGeometry, firstPlan);
  applyWeatheringColors(lightGeometry, createWeatheringPlan('light', 0.4, 0.2, 42, 'door')!);
  assert.deepEqual(colorValues(firstGeometry), colorValues(repeatedGeometry));
  assert.notDeepEqual(colorValues(firstGeometry), colorValues(lightGeometry));
  assert.ok(colorValues(firstGeometry).every(value => Number.isFinite(value) && value >= 0 && value <= 1));
  assert.ok(colorValues(firstGeometry).some(value => value < 0.7));
});

test('portas, caixilhos e peitoris recebem desgaste sem atingir vidro e ferragens', () => {
  const parameters: BuildingParameters = {
    ...copyPreset('terraceHouse'),
    architecture: {
      hasDetailedFacade: true,
      facadeWear: 'strong',
      facadeWearIntensity: 1.5,
      facadeMossAmount: 1,
      doorWear: 'strong',
      windowWear: 'strong',
      weatheringSeed: 42,
    },
  };
  const materials: MeshBasicMaterial[] = [];
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, (color, options) => {
    const material = new MeshBasicMaterial({ color });
    material.userData.weathering = options?.weathering;
    materials.push(material);
    return material;
  });
  try {
    const meshes: Mesh[] = [];
    buildingGroup.traverse(object => { if (object instanceof Mesh) meshes.push(object); });
    for (const name of ['DoorPanel', 'WinProfileFrame', 'WinSill']) {
      const mesh = meshes.find(candidate => candidate.name === name);
      assert.ok(mesh, name);
      assert.ok(mesh.geometry.getAttribute('color'), name);
    }
    for (const name of ['DoorHandle', 'WinGlass']) {
      const mesh = meshes.find(candidate => candidate.name === name);
      assert.ok(mesh, name);
      assert.equal(mesh.geometry.getAttribute('color'), undefined, name);
    }
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    for (const material of materials) material.dispose();
  }
});
