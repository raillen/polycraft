import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { serializeRecipe, serializeWavefrontObject } from '../src/export/serialize';
import { setArchitectureOption, setFloorWallTexture } from '../src/model/architecture';
import type { ArchitectureOptions } from '../src/model/architecture';
import type { BuildingParameters } from '../src/model/parameters';
import { copyPreset } from '../src/model/presets';
import { createInitialState } from '../src/model/studio';

function prepareModel(parameters: BuildingParameters) {
  const materials: MeshBasicMaterial[] = [];
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, (color, options) => {
    const material = new MeshBasicMaterial({ color });
    material.userData.textureKey = options?.textureKey;
    material.userData.hasFacadeWear = Boolean(options?.facadeWear);
    materials.push(material);
    return material;
  });
  buildingGroup.updateMatrixWorld(true);

  const meshes: Mesh[] = [];
  buildingGroup.traverse(object => { if (object instanceof Mesh) meshes.push(object); });
  return {
    group: buildingGroup,
    parts: (name: string) => meshes.filter(mesh => mesh.name === name),
    [Symbol.dispose]() {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
      for (const material of materials) material.dispose();
    },
  };
}

test('o desgaste usa o material do andar e continua opcional na receita', () => {
  const preset = copyPreset('terraceHouse');
  const woodUpperFloor = setFloorWallTexture(preset, 2, 'wood');
  const weathered = setArchitectureOption(woodUpperFloor, 'facadeWear', 'strong');
  const { shader } = createInitialState();
  assert.match(serializeRecipe(weathered, shader), /"facadeWear": "strong"/);
  assert.equal(serializeRecipe(setArchitectureOption(weathered, 'facadeWear', 'clean'), shader),
    serializeRecipe(woodUpperFloor, shader));

  using detailed = prepareModel(weathered);
  using simplified = prepareModel(setArchitectureOption(weathered, 'hasDetailedFacade', false));
  const wornWalls = detailed.parts('WallPanel').filter(wall => Array.isArray(wall.material));
  assert.ok(wornWalls.length > 0);
  const wornTextures = new Set<string>();
  for (const { material } of wornWalls) {
    assert.ok(Array.isArray(material));
    const [base, exterior] = material;
    assert.ok(base && exterior);
    assert.equal(base.userData.textureKey, exterior.userData.textureKey);
    assert.equal(exterior.userData.hasFacadeWear, true);
    wornTextures.add(exterior.userData.textureKey);
  }
  assert.deepEqual(wornTextures, new Set(['brick', 'wood']));
  assert.ok(simplified.parts('WallPanel').every(wall => !Array.isArray(wall.material)));
});

test('o anexo tem vão livre e a cobertura acompanha o segundo andar em balanço', () => {
  const parameters = copyPreset('modernHouse');
  using model = prepareModel({
    ...parameters,
    architecture: { annexSide: 'right', garageDoor: 'open', cantilever: 'deep', pergola: 'terrace' },
  });
  assert.equal(model.parts('GarageJamb').length, 2);
  assert.equal(model.parts('GarageSlattedPanel').length, 0);
  assert.equal(model.parts('GarageUpAndOverPanel').length, 0);
  assert.equal(model.parts('AnnexTerraceDeck').length, 1);
  assert.equal(model.parts('PergolaPost').length, 4);

  const [roof] = model.parts('RoofSlab');
  const upperWalls = model.parts('WallPanel').filter(part =>
    part.getWorldPosition(new Vector3()).y > parameters.foundationHeight + parameters.floorHeight);
  assert.ok(upperWalls.length && roof);
  const upperFront = Math.max(...upperWalls.map(part => new Box3().setFromObject(part).max.z));
  const roofFront = new Box3().setFromObject(roof).max.z;
  assert.ok(Math.abs(upperFront - parameters.depth / 2 - 1.6) < 0.02);
  assert.ok(roofFront >= upperFront);

  using withBalcony = prepareModel({ ...parameters, architecture: { cantilever: 'deep', balconyDoors: 'open' } });
  const [doorPanel] = withBalcony.parts('BalconySlidingGlass');
  const [deck] = withBalcony.parts('BalconyDeck_1');
  assert.ok(doorPanel && deck);
  assert.ok(new Box3().setFromObject(deck).max.z > new Box3().setFromObject(doorPanel).max.z + 0.5);

  for (const [door, mesh] of [['slatted', 'GarageTimberSlat'], ['tilt', 'GarageUpAndOverPanel']] as const) {
    using garage = prepareModel({ ...parameters, architecture: { annexSide: 'left', garageDoor: door } });
    assert.ok(garage.parts(mesh).length);
  }
});

test('edícula e volume secundário usam fachadas distintas da garagem', () => {
  const parameters = copyPreset('modernHouse');
  using outbuilding = prepareModel({ ...parameters, architecture: { annexSide: 'left', annexUse: 'outbuilding' } });
  using secondary = prepareModel({ ...parameters, architecture: { annexSide: 'right', annexUse: 'secondary' } });
  assert.equal(outbuilding.parts('AnnexWindowGlass').length, 1);
  assert.equal(secondary.parts('AnnexWindowGlass').length, 0);
  for (const model of [outbuilding, secondary]) {
    assert.equal(model.parts('AnnexDoor').length, 1);
    assert.equal(model.parts('AnnexTerraceDeck').length, 1);
    assert.equal(model.parts('GarageJamb').length, 0);
  }
});

test('vitrines e portas abertas ocupam vãos na parede e são exportadas no OBJ', () => {
  const parameters = copyPreset('cartoonTownhouse');
  using model = prepareModel({
    ...parameters,
    architecture: { hasCommercialGroundFloor: true, balconyDoors: 'open', hasExternalStair: true },
  });
  const front = parameters.depth / 2;
  const ground = new Raycaster(new Vector3(parameters.width * 0.31, parameters.foundationHeight + 0.8, front + 0.38),
    new Vector3(0, 0, -1), 0, 0.8);
  const balcony = new Raycaster(new Vector3(parameters.width * 0.11, parameters.foundationHeight + parameters.floorHeight + 0.8, front + 0.45),
    new Vector3(0, 0, -1), 0, 0.8);
  assert.ok(ground.intersectObjects(model.parts('ShopDisplayGlass')).length > 0);
  assert.equal(ground.intersectObjects(model.parts('WallPanel')).length, 0);
  assert.equal(balcony.intersectObjects(model.parts('WallPanel')).length, 0);
  assert.equal(balcony.intersectObjects(model.parts('BalconySlidingGlass')).length, 0);
  assert.ok(model.parts('ShopAwningStripe').length > 1);
  assert.ok(model.parts('ShopFascia').length > 0);
  assert.equal(model.parts('ShopLetter').length, 0);
  assert.ok(model.parts('ExternalStairTread').length > 1);
  const object = serializeWavefrontObject(model.group, 'cartoonTownhouse', new Date('2026-01-01T00:00:00Z'));
  assert.match(object, /\no ShopDisplayGlass\n/);
  assert.match(object, /\no BalconySlidingGlass\n/);
});

test('janelas de canto têm vidro nos dois planos e o vão saliente sai da fachada', () => {
  const parameters = { ...copyPreset('cartoonTownhouse'), width: 8 };
  using model = prepareModel({
    ...parameters,
    architecture: { hasBayWindows: true, hasCornerWindows: true, shutters: 'open' },
  });
  const cornerGlass = model.parts('CornerWindowGlass');
  assert.equal(cornerGlass.length, parameters.floors * 2);
  assert.ok(cornerGlass.some(mesh => mesh.getWorldPosition(new Vector3()).z > parameters.depth / 2));
  assert.ok(cornerGlass.some(mesh => mesh.getWorldPosition(new Vector3()).x > parameters.width / 2));
  assert.ok(model.parts('BayWindowGlass').some(mesh => mesh.getWorldPosition(new Vector3()).z > parameters.depth / 2 + 0.4));
  assert.ok(model.parts('ShutterLouver').length > 0);

  using closed = prepareModel({ ...parameters, architecture: { shutters: 'closed' } });
  assert.ok(closed.parts('ShutterLouver').length > 0);
  assert.equal(model.parts('Pillar_0_3').length, 0);
});

test('a janela saliente usa o espaço restante ao lado de uma entrada larga', () => {
  const parameters = { ...copyPreset('cartoonTownhouse'), doorWidth: 2.1, architecture: { hasBayWindows: true } };
  using model = prepareModel(parameters);
  const groundWindows = model.parts('BayWindowGlass').filter(mesh =>
    mesh.getWorldPosition(new Vector3()).y < parameters.foundationHeight + parameters.floorHeight);

  assert.equal(groundWindows.length, 1);
  const [window] = groundWindows;
  assert.ok(window);
  const bounds = new Box3().setFromObject(window);
  assert.ok(bounds.max.x < -parameters.doorWidth / 2 || bounds.min.x > parameters.doorWidth / 2);
});

test('pergolado e painéis solares dividem a cobertura sem invadir a claraboia ou o jardim', () => {
  using model = prepareModel({ ...copyPreset('modernHouse'), width: 7.8, depth: 6.4, topSetback: false,
    hasAirConditioningUnits: false, architecture: { pergola: 'terrace' } });
  const [platform] = model.parts('PergolaPlatform');
  const [garden] = model.parts('RoofPlanter');
  const [skylight] = model.parts('SkylightCurb');
  const [deck] = model.parts('RoofDeck');
  const panels = model.parts('SolarFrame');
  assert.ok(platform && garden && skylight && deck);
  assert.ok(panels.length > 0);
  const footprint = new Box3().setFromObject(platform);
  const deckBounds = new Box3().setFromObject(deck);
  assert.ok(Math.abs(footprint.min.y - deckBounds.max.y) < 0.001);
  for (const rafter of model.parts('PergolaRafter')) footprint.expandByObject(rafter);
  assert.ok(footprint.min.x > deckBounds.min.x && footprint.max.x < deckBounds.max.x);
  assert.ok(footprint.min.z > deckBounds.min.z && footprint.max.z < deckBounds.max.z);
  for (const obstacle of [garden, skylight, ...panels]) {
    const bounds = new Box3().setFromObject(obstacle);
    assert.ok(footprint.max.x < bounds.min.x || footprint.min.x > bounds.max.x
      || footprint.max.z < bounds.min.z || footprint.min.z > bounds.max.z, obstacle.name);
  }
});

test('Casa Terraço tem sacada acessível, janelas de canto e cobertura equipada', () => {
  const parameters = copyPreset('terraceHouse');
  using model = prepareModel(parameters);
  assert.equal(model.parts('CantileverSoffit').length, 1);
  assert.equal(model.parts('BayWindowGlass').length, 2);
  assert.equal(model.parts('CornerWindowGlass').length, 4);
  assert.equal(model.parts('PergolaPost').length, 4);
  assert.equal(model.parts('RoofPlanter').length, 1);
  assert.ok(model.parts('SolarFrame').length > 0);

  const balcony = new Raycaster(
    new Vector3(0.55, parameters.foundationHeight + parameters.floorHeight + 0.8, parameters.depth / 2 + 1.1),
    new Vector3(0, 0, -1), 0, 0.7,
  );
  assert.equal(balcony.intersectObjects(model.parts('WallPanel')).length, 0);
  assert.equal(balcony.intersectObjects(model.parts('BalconySlidingGlass')).length, 0);
  assert.equal(model.parts('BalconySlidingGlass').length, 2);
  assert.notStrictEqual(parameters.architecture, copyPreset('terraceHouse').architecture);
});

test('águas-furtadas, suportes técnicos, letreiro e alpendre funcionam com telhados de duas e quatro águas', () => {
  const options: Partial<ArchitectureOptions> = {
    hasDormers: true, hasElevatorTower: true, hasWaterTank: true, hasAntennas: true, hasNeonSign: true,
    signText: 'TESTE',
    hasPorch: true, pergola: 'yard',
  };
  for (const roofType of ['gable', 'hip'] as const) {
    using model = prepareModel({ ...copyPreset('cartoonTownhouse'), roofType, architecture: options });
    for (const name of ['DormerGlass', 'RoofEquipmentSupport', 'ElevatorTower', 'WaterTank', 'AntennaMast',
      'SignLetter', 'PorchColumn', 'PergolaBeam']) {
      assert.ok(model.parts(name).length > 0, `${roofType}: ${name}`);
    }
  }
  using flat = prepareModel({ ...copyPreset('modernHouse'), architecture: { ...options, pergola: 'terrace' } });
  assert.equal(flat.parts('DormerGlass').length, 0);
  assert.equal(flat.parts('RoofEquipmentSupport').length, 0);
  assert.equal(flat.parts('WaterTank').length, 1);
  assert.equal(flat.parts('PergolaPost').length, 4);
});

test('revestimento individual prevalece sobre o grupo e a receita omite opções restauradas', () => {
  const base = copyPreset('urbanBuilding');
  const ground = setArchitectureOption(base, 'groundWallTexture', 'concrete');
  const upper = setArchitectureOption(ground, 'upperWallTexture', 'stucco');
  const parameters = setFloorWallTexture(upper, 2, 'wood');
  using model = prepareModel(parameters);
  for (const [index, texture] of [[0, 'concrete'], [1, 'wood'], [2, 'stucco']] as const) {
    const baseY = parameters.foundationHeight + index * parameters.floorHeight;
    const floor = model.parts(`Floor_${index + 1}_Body`)[0] ?? model.parts('WallPanel').find(part => {
      const height = part.getWorldPosition(new Vector3()).y;
      return height > baseY && height < baseY + parameters.floorHeight;
    });
    assert.ok(floor);
    assert.ok(!Array.isArray(floor.material));
    assert.equal(floor.material.userData.textureKey, texture);
  }

  const { shader } = createInitialState();
  assert.match(serializeRecipe(parameters, shader), /"floorWallTextures":\s*{\s*"2": "wood"/);
  const restored = setFloorWallTexture(setArchitectureOption(upper, 'upperWallTexture', 'inherit'), 2, 'inherit');
  assert.deepEqual(restored.architecture, { groundWallTexture: 'concrete' });
  assert.equal(setArchitectureOption(restored, 'groundWallTexture', 'inherit').architecture, undefined);
  assert.equal(base.architecture, undefined);
});
