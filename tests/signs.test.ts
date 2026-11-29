import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { fitSignTypography, getNaturalSignPanelWidth, getSignTextColumns } from '../src/building/sign-font';
import { serializeRecipe } from '../src/export/serialize';
import { copyPreset } from '../src/model/presets';
import { parseStudioDocument } from '../src/model/recipe-document';
import { maximumSignTextLength, normalizeSignText } from '../src/model/signs';
import { createInitialState } from '../src/model/studio';

function prepareModel(parameters: ReturnType<typeof copyPreset>) {
  const materials: MeshBasicMaterial[] = [];
  const model = generateBuilding(parameters, false, (color, options) => {
    const material = new MeshBasicMaterial({ color });
    material.userData.textureKey = options?.textureKey;
    materials.push(material);
    return material;
  });
  model.buildingGroup.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  model.buildingGroup.traverse(object => { if (object instanceof Mesh) meshes.push(object); });
  return {
    ...model,
    parts: (name: string) => meshes.filter(mesh => mesh.name === name),
    [Symbol.dispose]() {
      disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
      for (const material of materials) material.dispose();
    },
  };
}

test('o texto da placa é normalizado e limitado', () => {
  assert.equal(normalizeSignText('  Casa & Café 42!  '), 'CASA & CAFE 42');
  assert.equal(normalizeSignText('***'), '');
  assert.equal(normalizeSignText('A'.repeat(40)).length, maximumSignTextLength);
});

test('a tipografia cresce com o texto e cabe no espaço disponível', () => {
  assert.ok(getNaturalSignPanelWidth('CASA & BAR') > getNaturalSignPanelWidth('CASA'));
  assert.ok(getSignTextColumns('CASA') > getSignTextColumns('A'));
  const fitted = fitSignTypography('CASA & BAR', 2.4);
  assert.ok(fitted);
  assert.ok(fitted.width <= 2.4);
  assert.ok(fitted.cellSize > 0);
  const narrowed = fitSignTypography('CASA & BAR', 0.9);
  assert.ok(narrowed);
  assert.ok(narrowed.width <= 0.9);
  assert.ok(narrowed.text.length < 'CASA & BAR'.length);
  assert.ok(narrowed.text.endsWith('...'));
});

test('placa pendurada de madeira projeta para fora da fachada', () => {
  const parameters = copyPreset('cartoonTownhouse');
  parameters.architecture = { hasNeonSign: true, signText: 'CASA & BAR', signStyle: 'wood', signPlacement: 'hanging' };
  using model = prepareModel(parameters);
  const [panel] = model.parts('SignPanel');
  assert.ok(panel);
  assert.equal(model.parts('SignBracket').length, 2);
  assert.ok(model.parts('SignLetter').length > 0);
  assert.equal((panel.material as MeshBasicMaterial).userData.textureKey, 'wood');
  const bounds = new Box3().setFromObject(panel);
  assert.ok(bounds.min.z > parameters.depth / 2);
  const size = bounds.getSize(new Vector3());
  assert.ok(size.x <= parameters.width * 0.72 + 0.02);
  const [bracket] = model.parts('SignBracket');
  assert.ok(bracket);
  assert.ok(Math.abs(new Box3().setFromObject(bracket).min.z - parameters.depth / 2) < 0.02);
});

test('placa metálica de fachada usa montagem apoiada e reserva o vão', () => {
  const parameters = copyPreset('terraceHouse');
  parameters.architecture = { hasNeonSign: true, signText: 'ESTUDIO', signStyle: 'metal', signPlacement: 'facade' };
  using model = prepareModel(parameters);
  const [panel] = model.parts('SignPanel');
  assert.ok(panel);
  assert.equal(model.parts('SignMount').length, 1);
  assert.equal(model.parts('SignBracket').length, 0);
  assert.equal((panel.material as MeshBasicMaterial).userData.textureKey, 'metal');
  const floor = model.diagnostics.floors.at(-1);
  assert.ok(floor);
  const reservation = floor.reservations.front.find(item => item.source === 'sign');
  assert.ok(reservation?.vertical);
  for (const opening of floor.openings.front) {
    const verticalOverlap = opening.top + 0.05 > reservation.vertical.minimum
      && opening.bottom - 0.05 < reservation.vertical.maximum;
    if (!verticalOverlap) continue;
    assert.ok(opening.right + 0.05 <= reservation.left || reservation.right + 0.05 <= opening.left,
      `A placa não pode atravessar a abertura ${opening.kind}.`);
  }
});

test('placa de cobertura cresce com o texto sem ultrapassar o limite', () => {
  const parameters = copyPreset('cartoonTownhouse');
  parameters.architecture = { hasNeonSign: true, signText: 'A', signStyle: 'neon', signPlacement: 'roof' };
  using short = prepareModel(parameters);
  const shortWidth = new Box3().setFromObject(short.parts('SignPanel')[0]!).getSize(new Vector3()).x;
  assert.equal(short.parts('SignSupport').length, 2);

  parameters.architecture = { ...parameters.architecture, signText: 'CASA & BAR 24' };
  using long = prepareModel(parameters);
  const [panel] = long.parts('SignPanel');
  assert.ok(panel);
  const longWidth = new Box3().setFromObject(panel).getSize(new Vector3()).x;
  assert.ok(longWidth > shortWidth);
  assert.ok(longWidth <= Math.min(6.2, parameters.width * 0.78) + 0.02);
  assert.ok(modelHasSignReservation(long));
});

test('a placa da cobertura fica fora do volume do telhado, inclusive sem beiral', () => {
  for (const roofType of ['gable', 'flat'] as const) {
    for (const roofOverhang of [0, 0.65]) {
      const parameters = copyPreset('cartoonTownhouse');
      parameters.roofType = roofType;
      parameters.roofOverhang = roofOverhang;
      parameters.architecture = { hasNeonSign: true, signText: 'CASA & BAR', signStyle: 'neon', signPlacement: 'roof' };
      using model = prepareModel(parameters);
      const [panel] = model.parts('SignPanel');
      assert.ok(panel, `${roofType}/${roofOverhang}: painel`);
      const panelBounds = new Box3().setFromObject(panel);
      const roofParts = model.buildingGroup.children.flatMap(child => {
        if (!(child instanceof Mesh) || !/Roof|Gable|Parapet|ShedSlab/.test(child.name)) return [];
        return [child];
      });
      assert.ok(roofParts.length > 0);
      for (const roofPart of roofParts) {
        assert.equal(panelBounds.intersectsBox(new Box3().setFromObject(roofPart)), false, `${roofType}/${roofOverhang}: ${roofPart.name}`);
      }
    }
  }
});

test('a placa de fachada preserva as janelas planejadas', () => {
  const withoutSign = copyPreset('terraceHouse');
  withoutSign.architecture = { hasNeonSign: false };
  using base = prepareModel(withoutSign);
  const withSign = copyPreset('terraceHouse');
  withSign.architecture = { hasNeonSign: true, signText: 'ESTUDIO', signStyle: 'metal', signPlacement: 'facade' };
  using signed = prepareModel(withSign);
  const baseFloor = base.diagnostics.floors.at(-1);
  const signedFloor = signed.diagnostics.floors.at(-1);
  assert.ok(baseFloor && signedFloor);
  assert.equal(signedFloor.windows.front.length, baseFloor.windows.front.length);
  const reservation = signedFloor.reservations.front.find(item => item.source === 'sign');
  if (!reservation?.vertical) return;
  for (const window of signedFloor.windows.front) {
    const span = { left: window.centerX - window.width / 2, right: window.centerX + window.width / 2 };
    const vertical = { minimum: window.centerY - window.height / 2, maximum: window.centerY + window.height / 2 };
    const overlapsVertical = vertical.maximum + 0.05 > reservation.vertical.minimum
      && vertical.minimum - 0.05 < reservation.vertical.maximum;
    if (!overlapsVertical) continue;
    assert.ok(span.right + 0.05 <= reservation.left || reservation.right + 0.05 <= span.left);
  }
});

test('textos curtos continuam visíveis em painéis pequenos', () => {
  const parameters = copyPreset('modernHouse');
  parameters.architecture = { hasNeonSign: true, signText: '.', signStyle: 'wood', signPlacement: 'roof' };
  using model = prepareModel(parameters);
  const [panel] = model.parts('SignPanel');
  assert.ok(panel);
  assert.ok(new Box3().setFromObject(panel).getSize(new Vector3()).x >= 0.4);
  assert.ok(model.parts('SignLetter').length > 0);
});

test('texto, material e posição sobrevivem à receita e valores inválidos são rejeitados', () => {
  const parameters = copyPreset('modernHouse');
  parameters.architecture = { hasNeonSign: true, signText: 'CAFE 42', signStyle: 'wood', signPlacement: 'hanging' };
  const document = JSON.parse(serializeRecipe(parameters, createInitialState().shader));
  const parsed = parseStudioDocument(document);
  assert.ok(parsed.ok);
  assert.equal(parsed.data.params.architecture?.signText, 'CAFE 42');
  assert.equal(parsed.data.params.architecture?.signStyle, 'wood');
  assert.equal(parsed.data.params.architecture?.signPlacement, 'hanging');

  document.params.architecture.signText = '***';
  assert.equal(parseStudioDocument(document).ok, false);
  document.params.architecture.signText = 'CAFE';
  document.params.architecture.signStyle = 'plastic';
  assert.equal(parseStudioDocument(document).ok, false);
});

function modelHasSignReservation(model: ReturnType<typeof prepareModel>) {
  return model.diagnostics.roof.footprints.some(footprint => footprint.source === 'sign');
}
