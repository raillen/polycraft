import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { serializeRecipe } from '../src/export/serialize';
import { getFacadeWindowOptions, setFacadeWindowOption } from '../src/model/facade-window-options';
import { copyPreset } from '../src/model/presets';
import { createInitialState } from '../src/model/studio';
import { setWindowColumnCount, setWindowLayoutEnabled, setWindowSideLink } from '../src/model/window-layout';

test('vincula as quantidades laterais nas duas direções e volta à receita automática', () => {
  const preset = copyPreset('modernHouse');
  const shader = createInitialState().shader;
  const manual = setWindowLayoutEnabled(preset, true);
  const asymmetric = setWindowColumnCount(setWindowColumnCount(manual, 'left', 0), 'right', 4);
  const linked = setWindowSideLink(asymmetric, true);
  assert.deepEqual(linked.windowLayout?.counts, { front: 3, back: 3, left: 0, right: 0 });

  const editedRight = setWindowColumnCount(linked, 'right', 2);
  assert.deepEqual(editedRight.windowLayout?.counts, { front: 3, back: 3, left: 2, right: 2 });
  const editedLeft = setWindowColumnCount(editedRight, 'left', 5);
  assert.deepEqual(editedLeft.windowLayout?.counts, { front: 3, back: 3, left: 5, right: 5 });
  const unlinked = setWindowColumnCount(setWindowSideLink(editedLeft, false), 'right', 1);
  assert.deepEqual(unlinked.windowLayout?.counts, { front: 3, back: 3, left: 5, right: 1 });

  assert.equal(setWindowColumnCount(unlinked, 'left', -1), unlinked);
  assert.equal(setWindowColumnCount(unlinked, 'left', 2.5), unlinked);
  assert.equal(setWindowColumnCount(unlinked, 'left', 7), unlinked);
  assert.equal(preset.windowLayout, undefined);
  assert.match(serializeRecipe(editedLeft, shader), /"windowLayout":[\s\S]*"linkSides": true/);
  assert.equal(serializeRecipe(setWindowLayoutEnabled(editedLeft, false), shader), serializeRecipe(preset, shader));
});

test('gera janelas por fachada e pavimento, redistribuindo a frente em torno da entrada', () => {
  const parameters = {
    ...copyPreset('modernHouse'), width: 9, depth: 7, floors: 2, topSetback: false,
    balconyType: 'none' as const, doorPosition: 'center' as const, doorWidth: 2.4, windowType: 'panoramic' as const,
    windowWidth: 1.4, hasLouvers: false, hasArchitecturalDetails: false, hasFloorTrim: false, showBase: false,
    architecture: { hasDetailedFacade: true },
    windowLayout: { counts: { front: 3, back: 0, left: 1, right: 2 }, linkSides: false },
  };
  const material = new MeshBasicMaterial();
  const model = generateBuilding(parameters, false, () => material);
  try {
    const expected = parameters.windowLayout.counts;
    for (const { windows } of model.diagnostics.floors) {
      assert.equal(windows.front.length, expected.front);
      assert.equal(windows.back.length, expected.back);
      assert.equal(windows.left.length, expected.left);
      assert.equal(windows.right.length, expected.right);
      assert.ok(windows.front.every(window => window.subdivisions === 1));
    }
    const [ground] = model.diagnostics.floors;
    assert.ok(ground);
    const entrance = ground.openings.front.find(opening => opening.kind === 'entrance');
    assert.ok(entrance);
    for (const window of ground.windows.front) {
      const left = window.centerX - window.width / 2;
      const right = window.centerX + window.width / 2;
      assert.ok(right < entrance.left || left > entrance.right);
    }
    let panes = 0;
    model.buildingGroup.traverse(part => {
      if (part instanceof Mesh && part.name === 'WinGlass') panes++;
    });
    assert.equal(panes, 12);
  } finally {
    disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
    material.dispose();
  }
});

test('salva os acessórios por fachada sem alterar o padrão das outras faces', () => {
  const preset = { ...copyPreset('modernHouse'), hasFlowerBoxes: true };
  const left = setFacadeWindowOption(preset, 'left', 'hasFlowerBoxes', true);
  const custom = setFacadeWindowOption(left, 'back', 'windowGlow', false);
  const shader = createInitialState().shader;
  assert.equal(getFacadeWindowOptions(custom, 'front', 'open').hasFlowerBoxes, true);
  assert.equal(getFacadeWindowOptions(custom, 'right', 'open').hasFlowerBoxes, false);
  assert.equal(getFacadeWindowOptions(custom, 'left', 'open').shutters, 'open');
  assert.deepEqual(JSON.parse(serializeRecipe(custom, shader)).params.facadeWindowOptions,
    { left: { hasFlowerBoxes: true }, back: { windowGlow: false } });
  const inherited = setFacadeWindowOption(setFacadeWindowOption(custom, 'left', 'hasFlowerBoxes', undefined),
    'back', 'windowGlow', undefined);
  assert.equal(serializeRecipe(inherited, shader), serializeRecipe(preset, shader));
});

test('a geometria aplica venezianas, floreiras e luz só às fachadas configuradas', () => {
  const preset = copyPreset('minimalLoft');
  const parameters = {
    ...preset, width: 8, depth: 7, floors: 1, balconyType: 'none' as const, windowWidth: 1.6, windowHeight: 1.2,
    hasFlowerBoxes: false, windowLayout: { counts: { front: 0, back: 1, right: 1, left: 1 }, linkSides: false },
    architecture: { hasDetailedFacade: true }, facadeWindowOptions: {
      left: { hasFlowerBoxes: true },
      right: { shutters: 'open' as const },
      back: { windowGlow: false },
    },
  };
  const created = new Set<MeshBasicMaterial>();
  const model = generateBuilding(parameters, true, color => {
    const material = new MeshBasicMaterial({ color });
    created.add(material);
    return material;
  });
  try {
    const windows = model.diagnostics.floors[0]?.windows;
    assert.ok(windows);
    assert.ok(windows.left[0]?.allowFlowerBox);
    assert.equal(windows.right[0]?.allowFlowerBox, false);
    model.buildingGroup.updateMatrixWorld(true);
    const groups = { shutter: [] as Mesh[], flower: [] as Mesh[], interiors: [] as Mesh[] };
    model.buildingGroup.traverse(part => {
      if (!(part instanceof Mesh)) return;
      if (part.name === 'ShutterHinge') groups.shutter.push(part);
      if (part.name === 'FlowerBox') groups.flower.push(part);
      if (part.name === 'WinArchBack') groups.interiors.push(part);
    });
    assert.equal(groups.shutter.length, 2);
    assert.ok(groups.shutter.every(part => part.getWorldPosition(new Vector3()).x > parameters.width / 2));
    assert.equal(groups.flower.length, 1);
    assert.ok(groups.flower.every(part => part.getWorldPosition(new Vector3()).x < -parameters.width / 2));
    assert.equal(groups.interiors.length, 3);
    for (const part of groups.interiors) {
      assert.ok(part.material instanceof MeshBasicMaterial);
      const isBack = part.getWorldPosition(new Vector3()).z < -parameters.depth / 2 + 0.18;
      assert.equal(part.material.color.getHexString(), isBack ? '232e3f' : 'ffe7a0');
    }
  } finally {
    disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
    for (const material of created) material.dispose();
  }
});
