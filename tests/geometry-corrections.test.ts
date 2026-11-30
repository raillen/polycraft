import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { createWindowProfile, extrudeWindowProfile } from '../src/building/window-profiles';
import { getAnnexDimensions, getBalconyPlan, stairLandingDepth } from '../src/building/placement';
import type { BuildingParameters } from '../src/model/parameters';
import { copyPreset } from '../src/model/presets';

function prepareModel(parameters: BuildingParameters) {
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup, diagnostics } = generateBuilding(parameters, false, () => material);
  buildingGroup.updateMatrixWorld(true);
  const parts: Mesh[] = [];
  buildingGroup.traverse(part => { if (part instanceof Mesh) parts.push(part); });

  return {
    parts, diagnostics,
    [Symbol.dispose]() {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
      material.dispose();
    },
  };
}

test('a escada inverte o lance para preservar o alpendre, o patamar inferior e a abertura', () => {
  const preset = copyPreset('modernHouse');
  const parameters = { ...preset, floors: 2, width: 6, depth: 4, floorHeight: 3.4, topSetback: false,
    balconyType: 'front' as const, showBase: true,
    architecture: { hasDetailedFacade: true, hasExternalStair: true, hasPorch: true, hasCommercialGroundFloor: true } };
  using model = prepareModel(parameters);
  const stair = model.diagnostics.stair;
  assert.ok(stair?.plan, 'a escada deve encontrar uma alternativa');
  assert.deepEqual(stair.blockers, ['alpendre']);
  assert.equal(stair.plan.side, 'right');
  assert.equal(stair.plan.direction, -1);
  const layout = model.diagnostics.floors[1]?.openings.right.find(opening => opening.kind === 'stairs');
  assert.ok(layout);
  assert.ok(layout.right - layout.left >= 1);
  assert.equal(layout.bottom, stair.plan.landing.deckHeight);
  const expectedPosition = (layout.left + layout.right) / 2;
  assert.ok(Math.abs(expectedPosition - stair.plan.landing.wallCenter) < 0.00001);
  const treads = model.parts.filter(part => part.name === 'ExternalStairTread').map(boundsOf);
  assert.equal(treads.length, stair.plan.riserCount - 1);
  for (const [index, tread] of treads.entries()) {
    const last = treads[index - 1];
    if (last) {
      const riser = last.max.y - tread.max.y;
      assert.ok(riser > 0 && riser <= 0.180001);
      assert.ok(tread.max.z < last.max.z);
    }
  }
  const landing = model.parts.find(part => part.name === 'ExternalStairGroundLanding');
  const lot = model.parts.find(part => part.name === 'TerrainGrass');
  assert.ok(landing && lot);
  const landingBounds = boundsOf(landing);
  const lotBounds = boundsOf(lot);
  assert.ok(landingBounds.min.z > lotBounds.min.z && landingBounds.max.x < lotBounds.max.x);
});

test('a escada abre a borda do terraço recuado nos três tipos de guarda-corpo', () => {
  for (const railingType of ['glass', 'bars', 'solid'] as const) {
    const parameters = { ...copyPreset('modernHouse'), railingType, floors: 2, topSetback: true,
      architecture: { hasDetailedFacade: true, hasExternalStair: true } };
    using model = prepareModel(parameters);
    const landing = model.parts.find(part => part.name === 'ExternalStairTopLanding');
    const deck = model.parts.find(part => part.name === 'PenthouseDeck');
    const plan = model.diagnostics.stair?.plan;
    assert.ok(landing && deck && plan?.landing.usesPenthouse);
    assert.ok(Math.abs(boundsOf(landing).max.y - boundsOf(deck).max.y) < 0.005);
    const railPlane = parameters.width / 2 - 0.08;
    const passage = new Box3(new Vector3(railPlane - 0.01, plan.rise + 0.15, plan.landingZ - 0.54),
      new Vector3(railPlane + 0.01, plan.rise + 0.76, plan.landingZ + 0.54));
    for (const part of model.parts.filter(mesh => /^(Rail|Handrail)/.test(mesh.name))) {
      assert.ok(!boundsOf(part).intersectsBox(passage), part.name);
    }
  }
});

test('uma escada sem altura livre no destino não abre uma porta sem acesso', () => {
  const parameters = { ...copyPreset('modernHouse'), floorHeight: 1.8, topSetback: false, balconyType: 'none' as const,
    architecture: { hasDetailedFacade: true, hasExternalStair: true } };
  using model = prepareModel(parameters);
  assert.ok(model.diagnostics.stair);
  assert.equal(model.diagnostics.stair.plan, undefined);
  assert.deepEqual(model.diagnostics.stair.blockers, ['altura insuficiente no vão']);
  assert.ok(!model.parts.some(part => part.name === 'ExternalStairTopLanding'));
  assert.ok(!model.diagnostics.floors[1]?.openings.right.some(opening => opening.kind === 'stairs'));
});

test('o telhado chanfrado cobre as paredes e oferece apoio aos quatro pés dos painéis', () => {
  const parameters = { ...copyPreset('terraceHouse'), width: 8, depth: 6, roofType: 'chamferedHip' as const,
    roofOverhang: 0.55, roofHeight: 1.55,
    architecture: { hasDetailedFacade: true, hasWaterTank: true } };
  using model = prepareModel(parameters);
  assert.ok(model.parts.some(part => part.name === 'ChamferedHipRoof'));
  const { roof } = model.diagnostics;
  for (const [x, z] of [[3.99, 2.99], [-3.99, 2.99], [-3.99, -2.99], [3.99, -2.99]] as const) assert.ok(roof.sample(x, z));
  assert.equal(roof.sample(4.52, 3.52), undefined);
  assert.ok(Math.abs((roof.sample(0, 0)?.height ?? 0) - roof.baseY - parameters.roofHeight) < 0.0001);
  const supports = model.parts.filter(part => part.name === 'SolarStand');
  assert.ok(supports.length >= 4);
  assert.equal(supports.length % 4, 0);
  for (const support of supports) {
    const center = support.getWorldPosition(new Vector3());
    const contact = roof.sample(center.x, center.z - roof.offsetZ);
    assert.ok(contact && Math.abs(contact.height - boundsOf(support).min.y) < 0.02);
  }
});

test('as arestas entre águas continuam apoiando acessórios em um telhado quadrado sem beiral', () => {
  const parameters = { ...copyPreset('modernHouse'), width: 3.2, depth: 3.2, roofOverhang: 0,
    roofType: 'chamferedHip' as const };
  using model = prepareModel(parameters);
  const top = model.diagnostics.floors.at(-1)?.floor;
  assert.ok(top);
  const { roof } = model.diagnostics;
  const nearEdge = top.width / 2 - 0.002;
  for (const x of [-nearEdge, nearEdge]) {
    for (const z of [-nearEdge, nearEdge]) {
      const sample = roof.sample(x, z);
      assert.ok(sample, 'o encontro das águas deve ter a mesma cobertura que o restante do contorno');
      assert.ok(sample.height > roof.baseY);
      assert.ok(Math.abs(sample.normal.length() - 1) < 0.000001);
    }
  }
  assert.equal(roof.sample(top.width / 2 + 0.002, 0), undefined);
});

function boundsOf(part: Mesh) {
  return new Box3().setFromObject(part);
}

function distantEnough(first: Box3, second: Box3) {
  return first.max.x < second.min.x || first.min.x > second.max.x
    || first.max.z < second.min.z || first.min.z > second.max.z;
}

test('um anexo lateral libera os vãos do térreo que ficariam dentro dele', () => {
  const preset = copyPreset('terraceHouse');
  const parameters = {
    ...preset, windowType: 'modern' as const,
    architecture: { ...preset.architecture, annexSide: 'right' as const },
  };
  using model = prepareModel(parameters);
  const slab = model.parts.find(part => part.name === 'AnnexSlab');
  assert.ok(slab);
  const annex = boundsOf(slab);
  const sideWindows = model.parts.filter(part => part.name === 'WinGlass' || part.name === 'CornerWindowGlass')
    .map(boundsOf).filter(box => box.min.x >= parameters.width / 2 - 0.18
      && box.max.x <= parameters.width / 2 + 0.18);
  assert.ok(sideWindows.some(window => window.min.y > annex.max.y));
  for (const window of sideWindows.filter(window => window.min.y < annex.max.y)) {
    assert.ok(window.max.z < annex.min.z || window.min.z > annex.max.z);
  }
});

test('as colunas do alpendre deixam livre a passagem de uma porta lateralizada', () => {
  const preset = copyPreset('modernHouse');
  const parameters = {
    ...preset, width: 9.8, doorWidth: 2.1, doorPosition: 'right' as const,
    architecture: { ...preset.architecture, hasPorch: true },
  };
  using model = prepareModel(parameters);
  const door = model.parts.find(part => part.name === 'DoorPanel');
  const columns = model.parts.filter(part => part.name === 'PorchColumnCap');
  assert.ok(door && columns.length >= 4);
  const entrance = boundsOf(door);
  for (const column of columns.map(boundsOf)) {
    assert.ok(column.max.x < entrance.min.x || column.min.x > entrance.max.x);
  }
});

test('o alpendre substitui o toldo da vitrine e preserva o acesso comercial', () => {
  const preset = copyPreset('modernHouse');
  using model = prepareModel({
    ...preset, architecture: { ...preset.architecture, hasPorch: true, hasCommercialGroundFloor: true },
  });
  assert.ok(model.parts.some(part => part.name === 'PorchRoof'));
  assert.ok(model.parts.some(part => part.name === 'ShopSlidingGlass'));
  assert.ok(model.parts.some(part => part.name === 'ShopFascia'));
  assert.ok(model.parts.every(part => part.name !== 'ShopLetter'));
  assert.ok(model.parts.every(part => part.name !== 'ShopAwningStripe' && part.name !== 'ShopEntryStep'));
});

test('janelas arqueadas largas mantêm a largura e a altura solicitadas', () => {
  const geometry = extrudeWindowProfile(createWindowProfile('arch', 2.4, 0.7), 0.12);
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
  const parameters = { ...copyPreset('modernHouse'), topSetback: false, architecture: { balconyDoors: 'none' as const } };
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

test('sacadas frontais têm acesso padrão e os guarda-corpos ficam fora das esquadrias', () => {
  const parameters = { ...copyPreset('modernHouse'), topSetback: false, hasLouvers: false };
  using model = prepareModel(parameters);
  assert.ok(model.parts.some(part => part.name === 'BalconyDoorTrack'));

  using withoutDoor = prepareModel({ ...parameters, architecture: { balconyDoors: 'none' } });
  assert.equal(withoutDoor.parts.filter(part => part.name === 'BalconyDoorTrack').length, 0);
  const upperFront = (part: Mesh) => {
    const position = part.getWorldPosition(new Vector3());
    return position.y > parameters.foundationHeight + parameters.floorHeight && position.z > parameters.depth / 2;
  };
  const windows = withoutDoor.parts.filter(part => /^(WinFrame[LR]|WinSill)$/.test(part.name) && upperFront(part));
  const railings = withoutDoor.parts.filter(part => part.name === 'Handrail' && upperFront(part));
  assert.ok(windows.length > 0 && railings.length > 0);
  for (const window of windows) {
    for (const railing of railings) assert.ok(!boundsOf(window).intersectsBox(boundsOf(railing)));
  }
});

test('a cobertura da entrada se adapta à sacada no pavimento imediatamente acima', () => {
  const parameters = { ...copyPreset('modernHouse'), floorHeight: 2.1, topSetback: false, doorPosition: 'center' as const };
  using model = prepareModel(parameters);
  const slab = model.parts.find(part => part.name === 'BalconySlab_1');
  const entrance = model.parts.find(part => part.name === 'DoorPanel');
  assert.ok(slab && entrance);
  const balconyBounds = boundsOf(slab);
  const canopies = model.parts.filter(part => part.name.startsWith('Canopy') || part.name.startsWith('Awning'));
  for (const canopy of canopies) assert.ok(!boundsOf(canopy).intersectsBox(balconyBounds), canopy.name);
});

test('o patamar da escada coincide com o piso e a ala lateral da sacada em L', () => {
  const parameters = { ...copyPreset('cartoonTownhouse'), balconyType: 'wrap' as const, architecture: { hasExternalStair: true } };
  using model = prepareModel(parameters);
  const landing = model.parts.find(part => part.name === 'ExternalStairTopLanding');
  const sideDeck = model.parts.filter(part => part.name === 'BalconyDeck_1')
    .find(part => part.getWorldPosition(new Vector3()).x > parameters.width / 2);
  assert.ok(landing && sideDeck);
  const landingBounds = boundsOf(landing);
  const deckBounds = boundsOf(sideDeck);
  assert.ok(landingBounds.min.z >= deckBounds.min.z && landingBounds.max.z <= deckBounds.max.z);
  assert.ok(Math.abs(landingBounds.max.y - deckBounds.max.y) < 0.005);
});

test('uma sacada rasa mantém a circulação livre das janelas salientes', () => {
  const parameters = { ...copyPreset('cartoonTownhouse'), width: 7.8, balconyDepth: 0.6,
    architecture: { hasBayWindows: true, balconyDoors: 'none' as const } };
  using model = prepareModel(parameters);
  const deck = model.parts.find(part => part.name === 'BalconyDeck_1');
  assert.ok(deck);
  const deckBounds = boundsOf(deck);
  const windows = model.parts.filter(part => part.name === 'BayWindowGlass');
  assert.ok(windows.some(window => boundsOf(window).max.y < deckBounds.min.y));
  for (const glass of windows) {
    const window = boundsOf(glass);
    if (window.min.y < deckBounds.max.y) continue;
    assert.ok(window.max.x < deckBounds.min.x || window.min.x > deckBounds.max.x);
  }
});

test('a calha vertical segue a parede do pavimento recuado', () => {
  const parameters = copyPreset('modernHouse');
  using model = prepareModel(parameters);
  const setbackY = parameters.foundationHeight + parameters.floorHeight;
  const pipes = model.parts.filter(part => part.name === 'Downspout');
  const upper = pipes.find(pipe => boundsOf(pipe).min.y > setbackY);
  assert.equal(pipes.length, 2);
  assert.ok(upper);
  const position = upper.getWorldPosition(new Vector3());
  assert.ok(Math.abs(position.x + parameters.width * 0.78 / 2 + 0.07) < 0.002);
  assert.ok(Math.abs(position.z - (parameters.depth * 0.78 / 2 - 0.22)) < 0.002);
});

test('o terraço do anexo substitui a ala lateral conflitante e recebe o acesso', () => {
  const parameters = { ...copyPreset('cartoonTownhouse'), balconyType: 'wrap' as const,
    architecture: { annexSide: 'right' as const, hasAnnexTerrace: true } };
  using model = prepareModel(parameters);
  const terrace = model.parts.find(part => part.name === 'AnnexTerraceDeck');
  const access = model.parts.filter(part => part.name === 'AnnexTerraceDoorTrack')
    .sort((first, second) => boundsOf(first).min.y - boundsOf(second).min.y)[0];
  const wings = model.parts.filter(part => part.name === 'BalconySlab_1');
  assert.ok(terrace && access);
  assert.equal(wings.length, 1);
  const landing = boundsOf(terrace);
  const threshold = boundsOf(access);
  assert.ok(Math.abs(landing.max.y - threshold.min.y) < 0.01);
  assert.ok(threshold.min.z > landing.min.z && threshold.max.z < landing.max.z);
});

test('as quatro fachadas podem receber sacadas independentes com portas e retornos no piso correto', () => {
  const parameters = {
    ...copyPreset('modernHouse'), width: 8, depth: 7, floors: 2, topSetback: false, showBase: false,
    balconyType: 'none' as const, balconySides: ['front', 'back', 'left', 'right'] as const,
    architecture: { hasDetailedFacade: true, balconyDoors: 'open' as const },
  };
  using model = prepareModel(parameters);
  const upper = model.diagnostics.floors[1];
  assert.ok(upper);
  const { wings } = getBalconyPlan(upper.floor, parameters);
  const slabs = model.parts.filter(part => part.name === 'BalconySlab_1');
  assert.equal(slabs.length, 4);
  for (const wing of wings) {
    const slab = slabs.find(part => part.parent?.rotation.y === wing.rotationY);
    const door = upper.openings[wing.side].find(opening => opening.kind === 'balcony');
    assert.ok(door && slab, wing.side);
    assert.ok(door.left > wing.wallCenter - wing.width / 2 && door.right < wing.wallCenter + wing.width / 2);
    assert.equal(upper.reservations[wing.side].filter(reservation => reservation.source === 'balcony-railing').length, 2);
    for (const window of upper.windows[wing.side]) {
      assert.ok(window.centerX + window.width / 2 <= door.left || window.centerX - window.width / 2 >= door.right);
    }
  }
  for (const [index, slab] of slabs.entries()) {
    assert.ok(slabs.slice(index + 1).every(other => !boundsOf(slab).intersectsBox(boundsOf(other))));
  }
  using omitted = prepareModel({ ...parameters, balconyType: 'wrap', balconySides: [] });
  assert.equal(omitted.parts.filter(part => part.name.startsWith('BalconySlab_')).length, 0);
  assert.ok(omitted.diagnostics.floors[1]?.openings.back.every(opening => opening.kind !== 'balcony'));
});

test('a sacada encontra espaço fora do anexo e explica quando precisa ser omitida', () => {
  const architecture = { annexSide: 'right' as const, hasAnnexTerrace: true, hasDetailedFacade: true };
  const parameters = {
    ...copyPreset('modernHouse'), floors: 3, topSetback: false, depth: 11, balconySides: ['right'] as const, architecture,
  };
  using long = prepareModel(parameters);
  const upper = long.diagnostics.floors[1];
  assert.ok(upper);
  assert.ok(upper.openings.right.some(opening => opening.kind === 'balcony'));
  assert.ok(upper.openings.right.some(opening => opening.kind === 'annex-terrace'));
  const platform = long.parts.find(part => part.name === 'BalconySlab_1');
  assert.ok(platform);
  const annex = getAnnexDimensions(parameters, architecture);
  assert.ok(boundsOf(platform).max.z < annex.frontZ - annex.depth);
  assert.ok(upper.facadePlacementAdjustments.some(adjustment => adjustment.source === 'balcony-platform'
    && adjustment.side === 'right' && adjustment.change === 'narrowed'));

  using short = prepareModel({ ...parameters, depth: 4.8 });
  assert.equal(short.parts.find(part => part.name === 'BalconySlab_1'), undefined);
  assert.ok(short.parts.some(part => part.name === 'BalconySlab_2'));
  assert.ok(short.diagnostics.floors[1]?.facadePlacementAdjustments.some(adjustment => adjustment.source === 'balcony-platform'
    && adjustment.change === 'omitted' && adjustment.blockers.includes('annex')));
});

test('a escada à esquerda encontra a sacada personalizada e abre passagem no guarda-corpo', () => {
  const parameters = {
    ...copyPreset('modernHouse'), width: 8, depth: 7, topSetback: false, balconySides: ['left'] as const,
    railingType: 'glass' as const, architecture: { annexSide: 'right' as const, hasExternalStair: true, hasDetailedFacade: true },
  };
  using model = prepareModel(parameters);
  const stair = model.diagnostics.stair?.plan;
  const door = model.diagnostics.floors[1]?.openings.left.find(opening => opening.kind === 'stairs');
  const deck = model.parts.find(part => part.name === 'BalconyDeck_1');
  const landing = model.parts.find(part => part.name === 'ExternalStairTopLanding');
  assert.ok(stair && door && deck && landing);
  assert.equal(stair.side, 'left');
  assert.equal(stair.landing.usesBalcony, true);
  assert.ok(Math.abs(door.bottom - stair.landing.deckHeight) < 0.001);
  assert.ok(Math.abs(boundsOf(landing).max.y - boundsOf(deck).max.y) < 0.005);

  const outerEdge = -parameters.width / 2 - parameters.balconyDepth;
  const crossing = model.parts.filter(part => part.name === 'RailingGlass'
    && Math.abs(part.getWorldPosition(new Vector3()).x - outerEdge) < 0.1);
  assert.ok(crossing.length > 0);
  for (const glass of crossing) {
    const bounds = boundsOf(glass);
    assert.ok(bounds.max.z <= stair.landingZ - stairLandingDepth / 2
      || bounds.min.z >= stair.landingZ + stairLandingDepth / 2);
  }
});
