import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { createConcaveHipRoof } from '../src/building/concave-roof';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { createMiteredRailGeometry } from '../src/building/mitered-railing';
import { createSpatialIndex } from '../src/building/spatial-index';
import { planGarageMotion } from '../src/building/garage-motion';
import { planEntranceMotion } from '../src/building/entrance-layout';
import { orientedVolumesOverlap } from '../src/building/spatial-reservations';
import { fitFloorShutters } from '../src/building/window-shutter-layout';
import type { FloorWindowPlan } from '../src/building/window-layout';
import { getArchitectureOptions } from '../src/model/architecture';
import { copyPreset } from '../src/model/presets';
import type { WallOpenings, WallReservations } from '../src/building/wall-layout';

test('telhados L, T e U mantêm rincões, recessos e a mesma altura na malha e no apoio', () => {
  const material = new MeshBasicMaterial();
  for (const type of ['hipL', 'hipT', 'hipU'] as const) {
    const { geometry, sample } = createConcaveHipRoof(type, 8, 6, 1.7, 0.35);
    try {
      const mesh = new Mesh(geometry, material);
      const recess = type === 'hipU' ? 0 : 3.2;
      assert.equal(sample(recess, 2.2), undefined, type);
      if (type === 'hipU') {
        const spanningRecess = { left: -3.2, right: 3.2, back: 0.8, front: 2.4 };
        assert.ok(sample(-3.2, 0.8) && sample(3.2, 0.8) && sample(-3.2, 2.4) && sample(3.2, 2.4));
        assert.equal(sample.coversFootprint?.(spanningRecess), false);
      }
      let interiorSamples = 0;
      for (let x = -4.1; x < 4.25; x += 0.31) {
        for (let z = -3.1; z < 3.25; z += 0.29) {
          const expected = sample(x, z);
          const hit = new Raycaster(new Vector3(x, 5, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0];
          assert.equal(Boolean(hit), Boolean(expected), type);
          if (!hit || !expected) continue;
          assert.ok(Math.abs(hit.point.y - expected.height) < 0.00002, type);
          interiorSamples++;
        }
      }
      assert.ok(interiorSamples > 250);
      geometry.computeBoundingBox();
      assert.ok(Math.abs((geometry.boundingBox?.max.y ?? 0) - 1.7) < 0.00001);
      const perimeter = new Map<string, number>();
      const positions = geometry.getAttribute('position');
      const pointKey = (index: number) => [positions.getX(index), positions.getY(index), positions.getZ(index)]
        .map(value => Math.round(value * 1e5)).join(',');
      for (let index = 0; index < positions.count; index += 3) {
        const vertices = [pointKey(index), pointKey(index + 1), pointKey(index + 2)];
        for (let edge = 0; edge < 3; edge++) {
          const key = [vertices[edge], vertices[(edge + 1) % 3]].sort().join(' to ');
          perimeter.set(key, (perimeter.get(key) ?? 0) + 1);
        }
      }
      assert.ok([...perimeter.values()].every(count => count === 2), type);
    } finally {
      geometry.dispose();
    }
  }
  material.dispose();
});

test('os quatro traçados adicionais compartilham o patamar e o vão da escada', () => {
  const material = new MeshBasicMaterial();
  for (const stairLayout of ['corner', 'switchback', 'spiral', 'cantilever'] as const) {
    const preset = copyPreset('modernHouse');
    const model = generateBuilding({ ...preset, topSetback: false, balconySides: ['right'],
      architecture: { hasDetailedFacade: true, hasExternalStair: true, stairLayout } }, false, () => material);
    try {
      const plan = model.diagnostics.stair?.plan;
      assert.ok(plan, stairLayout);
      assert.equal(plan.layout, stairLayout);
      const door = model.diagnostics.floors[1]?.openings[plan.side].find(opening => opening.kind === 'stairs');
      assert.equal(door?.bottom, plan.landing.deckHeight);
      assert.ok(model.buildingGroup.getObjectByName('ExternalStairTopLanding'));
      const decisivePart = stairLayout === 'spiral' ? 'SpiralStairTread'
        : stairLayout === 'cantilever' ? 'ExternalStairCenterSpine' : 'ExternalStairTurnLanding';
      assert.ok(model.buildingGroup.getObjectByName(decisivePart), stairLayout);
      assert.ok(model.buildingGroup.getObjectByName('ExternalStairGroundLanding'));
    } finally {
      disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
    }
  }
  material.dispose();
});

test('a porta arqueada deixa o arco vazado e acompanha a rotação solicitada', () => {
  const preset = copyPreset('modernHouse');
  const material = new MeshBasicMaterial();
  const parameters = { ...preset, floors: 1, width: 7, doorPosition: 'center' as const, doorType: 'arch' as const, balconyType: 'none' as const,
    architecture: { entranceSwing: 'inward' as const } };
  const model = generateBuilding(parameters, false, () => material);
  try {
    const leaf = model.buildingGroup.getObjectByName('ArchedDoorLeaf');
    assert.equal(leaf?.parent?.parent?.rotation.y, Math.PI / 2);
    assert.ok(model.buildingGroup.getObjectByName('ArchedDoorFrame'));
    assert.ok(model.diagnostics.floors[0]?.openings.front.some(opening => opening.kind === 'entrance'));
    model.buildingGroup.updateMatrixWorld(true);
    const wall = model.buildingGroup.getObjectByName('WallPanel');
    assert.ok(wall);
    const front = parameters.depth / 2;
    const ray = new Raycaster(new Vector3(0, parameters.foundationHeight + 1.2, front + 0.4), new Vector3(0, 0, -1), 0, 0.7);
    assert.equal(ray.intersectObject(wall).length, 0);
    ray.ray.origin.x = parameters.doorWidth * 0.46;
    ray.ray.origin.y = parameters.foundationHeight + parameters.doorHeight - 0.04;
    assert.ok(ray.intersectObject(wall).length);
  } finally {
    disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
    material.dispose();
  }
});

test('a união chanfrada forma uma faixa contínua e mantém o meio do terraço vazado', () => {
  const geometry = createMiteredRailGeometry([[0, 0], [4, 0], [4, 2], [0, 2]], 0.16, 0.06, true);
  assert.ok(geometry);
  const material = new MeshBasicMaterial();
  const mesh = new Mesh(geometry, material);
  try {
    for (const [x, z, shouldHit] of [[0, 0, true], [3.98, 0.04, true], [2, 1, false]] as const) {
      assert.equal(new Raycaster(new Vector3(x, 1, z), new Vector3(0, -1, 0)).intersectObject(mesh).length > 0, shouldHit);
    }
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test('a veneziana consulta o guarda-corpo de uma fachada perpendicular', () => {
  const preset = copyPreset('modernHouse');
  const parameters = { ...preset, windowType: 'grid' as const, facadeWindowOptions: { front: { shutters: 'open' as const } } };
  const floor = { index: 1, width: 4, depth: 4, baseY: 2.8, isSetback: false, offsetZ: 0 };
  const windows: FloorWindowPlan = { front: [{ centerX: 1.36, centerY: 1.1, width: 1.36, height: 1.3, subdivisions: 1, allowFlowerBox: false }],
    right: [], left: [], back: [] };
  const openings: WallOpenings = { front: [], right: [], left: [], back: [] };
  const reservations: WallReservations = { front: [], left: [], back: [], right: [
    { source: 'balcony-railing', left: -2.62, right: -2.18, vertical: { minimum: 0.3, maximum: 1.3 }, depth: { minimum: 0.22, maximum: 0.55 } },
  ] };
  const adjustments = fitFloorShutters(parameters, floor, windows, openings, reservations, getArchitectureOptions(), []);
  assert.ok(adjustments.some(entry => entry.leaf === 'right' && entry.side === 'front' && entry.blockers.includes('balcony-railing')));
});

test('o índice espacial encontra os mesmos contatos que a busca direta', () => {
  const items = Array.from({ length: 360 }, (_, index) => ({ index, volume: {
    centerX: index % 30 * 0.67 - 9, centerZ: Math.floor(index / 30) * 1.17 - 6,
    halfWidth: 0.63, halfDepth: 0.19, rotationY: index * Math.PI / 19, vertical: { minimum: 0, maximum: 1.4 },
  } }));
  const query = createSpatialIndex(items);
  for (let offset = -7; offset < 7; offset += 0.57) {
    const region = { centerX: offset, centerZ: offset / 2, halfWidth: 1.1, halfDepth: 0.57, rotationY: offset,
      vertical: { minimum: 0.8, maximum: 1.5 } };
    const direct = items.filter(({ volume }) => orientedVolumesOverlap(volume, region));
    const indexed = query(region).filter(({ volume }) => orientedVolumesOverlap(volume, region));
    assert.deepEqual(new Set(indexed.map(({ index }) => index)), new Set(direct.map(({ index }) => index)));
    assert.ok(query(region).length < items.length / 4);
  }
});

test('o giro da entrada respeita as colunas e o portão ocupa o ângulo planejado', () => {
  const preset = copyPreset('modernHouse');
  const parameters = { ...preset, width: 3.2, doorWidth: 2.4, doorType: 'pointed' as const };
  const empty = { front: [], back: [], right: [], left: [] };
  const architecture = getArchitectureOptions({ entranceSwing: 'outward', hasPorch: true });
  const limited = planEntranceMotion(parameters, architecture, 0, empty, empty);
  assert.ok(limited.adjustments.some(adjustment => adjustment.blockers.includes('porch-column')));
  assert.ok(Math.abs(limited.angles?.[0] ?? 0) < Math.PI / 2);

  const garageSettings = getArchitectureOptions({ annexSide: 'left', garageDoor: 'raised' });
  const garage = planGarageMotion(preset, garageSettings, 0);
  assert.ok(garage && garage.angle < -1.4);
  const material = new MeshBasicMaterial();
  const model = generateBuilding({ ...preset, architecture: garageSettings }, false, () => material);
  try {
    const panel = model.buildingGroup.getObjectByName('GarageUpAndOverPanel');
    assert.equal(panel?.parent?.rotation.x, garage.angle);
  } finally {
    disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
    material.dispose();
  }
});
