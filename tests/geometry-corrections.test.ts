import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { createArchShapeGeometry } from '../src/building/geometry';
import type { BuildingParameters } from '../src/model/parameters';
import { copyPreset } from '../src/model/presets';

function prepareModel(parameters: BuildingParameters) {
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
  buildingGroup.updateMatrixWorld(true);
  const parts: Mesh[] = [];
  buildingGroup.traverse(part => { if (part instanceof Mesh) parts.push(part); });

  return {
    parts,
    [Symbol.dispose]() {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
      material.dispose();
    },
  };
}

function boundsOf(part: Mesh) {
  return new Box3().setFromObject(part);
}

function distantEnough(first: Box3, second: Box3) {
  return first.max.x < second.min.x || first.min.x > second.max.x
    || first.max.z < second.min.z || first.min.z > second.max.z;
}

test('janelas arqueadas largas mantêm a largura e a altura solicitadas', () => {
  const geometry = createArchShapeGeometry(2.4, 0.7, 0.12);
  try {
    geometry.computeBoundingBox();
    assert.ok(geometry.boundingBox);
    const { x: width, y: height } = geometry.boundingBox.getSize(new Vector3());
    assert.ok(Math.abs(width - 2.4) < 0.001);
    assert.ok(Math.abs(height - 0.7) < 0.001);
  } finally {
    geometry.dispose();
  }
});

test('a janela panorâmica superior se mantém no vão livre do painel ripado', () => {
  const parameters = { ...copyPreset('modernHouse'), topSetback: false };
  using model = prepareModel(parameters);
  const louver = model.parts.find(part => part.name === 'LouverBack_1');
  const window = model.parts.find(part => {
    if (part.name !== 'WinGlass') return false;
    const center = part.getWorldPosition(new Vector3());
    return center.z > parameters.depth / 2 && center.y > parameters.foundationHeight + parameters.floorHeight;
  });
  assert.ok(louver && window);
  const louverBounds = boundsOf(louver);
  const windowBounds = boundsOf(window);
  assert.ok(windowBounds.max.x < louverBounds.min.x || windowBounds.min.x > louverBounds.max.x);
  assert.ok(windowBounds.max.x - windowBounds.min.x > 0.85);
});

test('painéis solares acompanham a inclinação e os suportes alcançam a cobertura', () => {
  const roofPartNames = {
    flat: /^RoofDeck$/,
    gable: /^GableSlope/,
    hip: /^HipRoof$/,
    shed: /^ShedSlab$/,
  };
  for (const [roofType, roofParts] of Object.entries(roofPartNames)) {
    const parameters = { ...copyPreset('cartoonTownhouse'), roofType: roofType as BuildingParameters['roofType'],
      hasChimney: false, hasSolarPanels: true };
    using model = prepareModel(parameters);
    const covers = model.parts.filter(part => roofParts.test(part.name));
    const panels = model.parts.filter(part => part.name === 'SolarFrame');
    const stands = model.parts.filter(part => part.name.startsWith('SolarStand'));
    assert.ok(panels.length >= 2, roofType);
    assert.equal(stands.length, panels.length * 4, roofType);
    for (const panel of panels) {
      const center = panel.getWorldPosition(new Vector3());
      const sample = new Raycaster(center.clone().add(new Vector3(0, 10, 0)), new Vector3(0, -1, 0))
        .intersectObjects(covers)[0];
      assert.ok(sample?.face && center.y > sample.point.y, roofType);
      if (roofType !== 'flat') {
        const surfaceNormal = sample.face.normal.clone().transformDirection(sample.object.matrixWorld);
        const panelNormal = new Vector3(0, 1, 0).transformDirection(panel.matrixWorld);
        assert.ok(surfaceNormal.dot(panelNormal) > 0.999, roofType);
      }
    }
    for (const stand of stands) {
      const bounds = boundsOf(stand);
      const center = bounds.getCenter(new Vector3());
      const sample = new Raycaster(center.add(new Vector3(0, 10, 0)), new Vector3(0, -1, 0))
        .intersectObjects(covers)[0];
      assert.ok(sample && Math.abs(bounds.min.y - sample.point.y) < 0.04, roofType);
    }
  }
});

test('jardim e chaminé ocupam áreas distintas no deck plano', () => {
  const parameters = { ...copyPreset('modernHouse'), hasChimney: true, hasRoofGarden: true };
  using model = prepareModel(parameters);
  const chimney = model.parts.find(part => part.name === 'ChimneyCap');
  const garden = model.parts.find(part => part.name === 'RoofPlanter');
  const deck = model.parts.find(part => part.name === 'RoofDeck');
  assert.ok(chimney && garden && deck);
  const gardenBounds = boundsOf(garden);
  const deckBounds = boundsOf(deck);
  assert.ok(distantEnough(boundsOf(chimney), gardenBounds));
  assert.ok(gardenBounds.min.x >= deckBounds.min.x && gardenBounds.max.x <= deckBounds.max.x);
  assert.ok(gardenBounds.min.z >= deckBounds.min.z && gardenBounds.max.z <= deckBounds.max.z);
  for (const panel of model.parts.filter(part => part.name === 'SolarFrame')) {
    assert.ok(distantEnough(boundsOf(panel), gardenBounds));
  }
});

test('a passagem de uma sacada em L termina dentro da fachada e no nível do piso', () => {
  const parameters = { ...copyPreset('cartoonTownhouse'), width: 3.2, depth: 4.2, balconyDepth: 2,
    balconyType: 'wrap' as const, architecture: { balconyDoors: 'open' as const } };
  using model = prepareModel(parameters);
  const doorTracks = model.parts.filter(part => part.name === 'BalconyDoorTrack'
    && part.getWorldPosition(new Vector3()).z > parameters.depth / 2);
  const deck = model.parts.find(part => part.name === 'BalconyDeck_1');
  assert.ok(deck && doorTracks.length >= 2);
  const tracks = doorTracks.map(boundsOf);
  const lowerTrack = tracks.sort((first, second) => first.min.y - second.min.y)[0];
  assert.ok(lowerTrack);
  assert.ok(lowerTrack.max.x < parameters.width / 2, 'a porta deve preservar a extremidade da fachada');
  assert.ok(Math.abs(lowerTrack.min.y - boundsOf(deck).max.y) < 0.025, 'a soleira acompanha o piso da sacada');
});
