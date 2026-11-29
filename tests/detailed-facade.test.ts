import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { createFacadeWall } from '../src/building/facade-wall';
import { planFacadeWear } from '../src/building/facade-wear';
import { getWallObstacles } from '../src/building/wall-layout';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { isAssetMesh } from '../src/building/parts';
import type { FacadePoint } from '../src/building/window-profiles';
import { copyPreset } from '../src/model/presets';

test('o trecho da fachada só é bloqueado quando as alturas e as profundidades se cruzam', () => {
  const low = { left: -0.4, right: 0.4, vertical: { minimum: 0, maximum: 0.9 }, depth: { minimum: 0, maximum: 1 } };
  const distant = { ...low, vertical: { minimum: 1.1, maximum: 2 }, depth: { minimum: 0.7, maximum: 1.1 } };
  const near = { ...distant, depth: { minimum: 0.06, maximum: 0.7 } };
  const tall = { left: -0.4, right: 0.4 };
  assert.deepEqual(getWallObstacles([low, distant, near, tall], { minimum: 1.05, maximum: 2.5 },
    { minimum: -0.18, maximum: 0.18 }), [near, tall]);
});

test('os escorridos acompanham o contorno e a posição do peitoril', () => {
  const contour: FacadePoint[] = [[-1, 1.5], [0, 0.5], [1, 1.5], [0, 2.5]];
  const shifted: FacadePoint[] = contour.map(([x, y]) => [x + 0.75, y + 0.2]);
  const light = planFacadeWear(6, 3, false, 'light', 1, 0, 1, [], [contour]);
  const strong = planFacadeWear(6, 3, true, 'strong', 1, 0, 1, [], [shifted]);
  assert.ok(light && strong);
  assert.equal(light.runoff.length, 2);
  assert.equal(strong.runoff.length, 2);
  assert.equal(light.nearGround, false);
  assert.equal(strong.nearGround, true);
  for (const [index, runoff] of light.runoff.entries()) {
    const moved = strong.runoff[index];
    assert.ok(moved);
    assert.ok(Math.abs(runoff.y - (0.5 + Math.abs(runoff.x))) < 0.00001);
    assert.ok(Math.abs(moved.x - runoff.x - 0.75) < 0.00001);
    assert.ok(Math.abs(moved.y - runoff.y - 0.2) < 0.00001);
    assert.ok(moved.length > runoff.length);
  }
  assert.equal(planFacadeWear(6, 3, true, 'clean', 1, 0, 1, [], [contour]), undefined);
  assert.equal(planFacadeWear(6, 3, false, 'strong', 1, 0, 1, [], []), undefined);
});

test('o mapa de desgaste recebe apenas os triângulos externos da parede', () => {
  const window = { left: -0.8, right: 0.9, bottom: 0.7, top: 2.4 };
  const clean = createFacadeWall(6, 3, 0.18, [window]);
  const worn = createFacadeWall(6, 3, 0.18, [window], [], true);
  assert.ok(clean && worn);
  try {
    assert.equal(clean.groups.length, 0);
    assert.deepEqual(worn.groups.map(group => group.materialIndex), [1, 0]);
    const cleanPositions = clean.getAttribute('position');
    const wornPositions = worn.getAttribute('position');
    const wornCoordinates = worn.getAttribute('uv');
    const cleanCoordinates = clean.getAttribute('uv');
    const cleanNormals = clean.getAttribute('normal');
    const wornIndices = worn.getIndex();
    const [exterior, interior] = worn.groups;
    assert.ok(exterior && interior && wornIndices);
    assert.equal(exterior.count + interior.count, cleanPositions.count);
    let exteriorIndex = exterior.start;
    let interiorIndex = interior.start;
    for (let index = 0; index < cleanPositions.count; index++) {
      const isExterior = cleanNormals.getZ(index) > 0.99;
      const positionIndex: number = wornIndices.getX(isExterior ? exteriorIndex++ : interiorIndex++);
      assert.equal(positionIndex, index);
      assert.equal(wornPositions.getX(positionIndex), cleanPositions.getX(index));
      assert.equal(wornPositions.getY(positionIndex), cleanPositions.getY(index));
      assert.equal(wornPositions.getZ(positionIndex), cleanPositions.getZ(index));
      const expectedU = isExterior ? cleanPositions.getX(index) / 6 + 0.5 : cleanCoordinates.getX(index);
      const expectedV = isExterior ? cleanPositions.getY(index) / 3 : cleanCoordinates.getY(index);
      assert.ok(Math.abs(wornCoordinates.getX(positionIndex) - expectedU) < 0.00001);
      assert.ok(Math.abs(wornCoordinates.getY(positionIndex) - expectedV) < 0.00001);
    }
  } finally {
    clean.dispose();
    worn.dispose();
  }
});

test('a parede mantém os dois vãos alinhados na vertical e as fiadas no mesmo referencial', () => {
  const geometry = createFacadeWall(6, 3, 0.18, [
    { left: -0.9, right: 1, bottom: 0, top: 1.9 },
    { left: -0.6, right: 0.7, bottom: 2.15, top: 2.7 },
  ]);
  assert.ok(geometry);
  const material = new MeshBasicMaterial();
  const wall = new Mesh(geometry, material);
  try {
    for (const [x, y, expected] of [[0.2, 0.6, false], [0.2, 2.36, false], [0.2, 1.99, true], [1.3, 0.6, true]] as const) {
      const ray = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1));
      assert.equal(ray.intersectObject(wall).length > 0, expected);
    }

    const reveal = new Raycaster(new Vector3(0.5, 0.8, -0.09), new Vector3(1, 0, 0), 0, 0.8);
    assert.ok(reveal.intersectObject(wall).some(hit => Math.abs(hit.point.x - 1) < 0.00001));

    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const texture = geometry.getAttribute('uv');
    for (let index = 0; index < positions.count; index++) {
      if (normals.getZ(index) < 0.99) continue;
      assert.ok(Math.abs(texture.getX(index) - positions.getX(index) * 1.25) < 0.00001);
      assert.ok(Math.abs(texture.getY(index) - positions.getY(index) * 1.25) < 0.00001);
    }
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test('a Casa Terraço mantém a porta da sacada quando a janela saliente precisa ceder espaço', () => {
  const preset = copyPreset('terraceHouse');
  const material = new MeshBasicMaterial();
  const defaultModel = generateBuilding(preset, false, () => material);
  const shallowModel = generateBuilding({ ...preset, balconyDepth: 0.6 }, false, () => material);
  try {
    const upperFloor = preset.foundationHeight + preset.floorHeight;
    for (const { buildingGroup } of [defaultModel, shallowModel]) buildingGroup.updateMatrixWorld(true);
    const listPartsAboveFloor = ({ buildingGroup }: typeof defaultModel, name: string) => {
      const found: Mesh[] = [];
      buildingGroup.traverse(object => {
        if (isAssetMesh(object) && object.name === name && new Box3().setFromObject(object).max.y > upperFloor) found.push(object);
      });
      return found;
    };

    assert.equal(listPartsAboveFloor(defaultModel, 'BayWindowGlass').length, 1);
    assert.equal(listPartsAboveFloor(shallowModel, 'BayWindowGlass').length, 0);
    assert.equal(listPartsAboveFloor(shallowModel, 'BalconySlidingGlass').length, 2);
    assert.deepEqual(shallowModel.facadeAdjustments.find(adjustment => adjustment.floorNumber === 2), {
      floorNumber: 2, change: 'omitted', reason: 'circulation',
    });
  } finally {
    disposeBuildingGeometry(defaultModel.buildingGroup, defaultModel.smokeGroup, shallowModel.buildingGroup, shallowModel.smokeGroup);
    material.dispose();
  }
});

test('os cinco tipos de janela recortam a fachada detalhada e embutem o vidro', () => {
  const preset = copyPreset('minimalLoft');
  const material = new MeshBasicMaterial();
  for (const windowType of ['modern', 'grid', 'panoramic', 'arch', 'round'] as const) {
    const { buildingGroup, smokeGroup } = generateBuilding({
      ...preset, windowType, windowWidth: 1.6, windowHeight: 1.2,
      architecture: { ...preset.architecture, hasDetailedFacade: true },
    }, false, () => material);
    try {
      buildingGroup.updateMatrixWorld(true);
      const glassName = windowType === 'arch' ? 'WinArchGlass' : windowType === 'round' ? 'WinRoundGlass' : 'WinGlass';
      const walls: Mesh[] = [];
      const panes: Mesh[] = [];
      buildingGroup.traverse(object => {
        if (!isAssetMesh(object)) return;
        if (object.name === 'WallPanel') walls.push(object);
        if (object.name === glassName) panes.push(object);
      });
      const pane = panes.find(mesh => mesh.getWorldPosition(new Vector3()).z < -preset.depth / 2 + 0.16);
      assert.ok(pane, windowType);
      const bounds = new Box3().setFromObject(pane);
      const center = bounds.getCenter(new Vector3());
      assert.ok(center.z > -preset.depth / 2 && center.z < -preset.depth / 2 + 0.18, windowType);
      const ray = new Raycaster(new Vector3(center.x, center.y, -preset.depth / 2 - 0.25), new Vector3(0, 0, 1), 0, 0.5);
      assert.equal(ray.intersectObjects(walls).length, 0, windowType);
      assert.ok(ray.intersectObject(pane).length > 0, windowType);
      if (windowType === 'arch' || windowType === 'round') {
        ray.ray.origin.x = bounds.max.x - 0.02;
        ray.ray.origin.y = bounds.max.y - 0.02;
        assert.ok(ray.intersectObjects(walls).length > 0, windowType);
      }
    } finally {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
    }
  }
  material.dispose();
});

test('o arco tem caixilho vazado e vidro recuado nos modos com e sem vãos reais', () => {
  const material = new MeshBasicMaterial();
  for (const hasDetailedFacade of [false, true]) {
    const { buildingGroup, smokeGroup } = generateBuilding({
      ...copyPreset('minimalLoft'), windowWidth: 1.45, windowHeight: 1.55,
      architecture: { hasDetailedFacade },
    }, false, () => material);
    try {
      buildingGroup.updateMatrixWorld(true);
      const frame = buildingGroup.getObjectByName('WinArchFrame');
      const group = frame?.parent;
      const glass = group?.getObjectByName('WinArchGlass');
      const transom = group?.getObjectByName('WinArchTransom');
      const seal = group?.getObjectByName('WinArchSeal');
      assert.ok(frame && group && glass instanceof Mesh && transom && seal);
      glass.geometry.computeBoundingBox();
      const halfWidth = glass.geometry.boundingBox?.max.x;
      assert.ok(halfWidth);
      const sightLine = new Raycaster(
        group.localToWorld(new Vector3(halfWidth * 0.45, transom.position.y + 0.09, 0.5)),
        new Vector3(0, 0, -1).transformDirection(group.matrixWorld),
      );
      assert.equal(sightLine.intersectObjects([frame, seal]).length, 0);
      assert.ok(sightLine.intersectObject(glass).length > 0);
      assert.ok(frame.position.z + 0.07 > glass.position.z);
      assert.equal(group.children.filter(part => part.name === 'WinArchFanBar').length, 3);
    } finally {
      disposeBuildingGeometry(buildingGroup, smokeGroup);
    }
  }
  material.dispose();
});

test('as folhas das venezianas seguem os perfis curvos e giram para fora ao abrir', () => {
  const material = new MeshBasicMaterial();
  for (const windowType of ['arch', 'round'] as const) {
    for (const shutters of ['closed', 'open'] as const) {
      const { buildingGroup, smokeGroup } = generateBuilding({
        ...copyPreset('minimalLoft'), windowType, windowWidth: 1.5, windowHeight: 1.6,
        windowLayout: { counts: { front: 0, back: 1, left: 0, right: 0 }, linkSides: false },
        architecture: { hasDetailedFacade: true, shutters },
      }, false, () => material);
      try {
        buildingGroup.updateMatrixWorld(true);
        const leaf = buildingGroup.getObjectByName('ShutterFrame')?.parent;
        const assembly = leaf?.parent;
        const frame = assembly?.getObjectByName(windowType === 'arch' ? 'WinArchFrame' : 'WinRoundFrame');
        const pane = assembly?.getObjectByName(windowType === 'arch' ? 'WinArchGlass' : 'WinRoundGlass');
        assert.ok(leaf && assembly && frame && pane);
        const frameBounds = new Box3().setFromObject(frame);
        const paneBounds = new Box3().setFromObject(pane);
        const shutterBounds = new Box3().setFromObject(leaf);
        assert.ok(frameBounds.max.y > shutterBounds.max.y);
        assert.ok(shutterBounds.max.y > frameBounds.min.y + (frameBounds.max.y - frameBounds.min.y) * 0.8);
        const upperLouvers = leaf.children.filter(part => part.name === 'ShutterLouver'
          && new Box3().setFromObject(part).max.y > paneBounds.min.y + (paneBounds.max.y - paneBounds.min.y) * 0.8);
        assert.ok(upperLouvers.length > 0);
        assert.equal(leaf.rotation.y === 0, shutters === 'closed');
        if (shutters === 'closed') {
          const visibleCorner = new Raycaster(
            assembly.localToWorld(new Vector3(-0.44 * (paneBounds.max.x - paneBounds.min.x),
              shutterBounds.max.y - assembly.getWorldPosition(new Vector3()).y - 0.05, 0.7)),
            new Vector3(0, 0, -1).transformDirection(assembly.matrixWorld),
          );
          assert.equal(visibleCorner.intersectObject(leaf, true).length, 0, windowType);
        }
      } finally {
        disposeBuildingGeometry(buildingGroup, smokeGroup);
      }
    }
  }
  material.dispose();
});

test('piso e teto ficam livres dos frisos e do estrado do terraço no interior', () => {
  const preset = copyPreset('modernHouse');
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding({
    ...preset, floors: 2, topSetback: true,
    architecture: { hasDetailedFacade: true, balconyDoors: 'open' },
  }, false, () => material);
  try {
    buildingGroup.updateMatrixWorld(true);
    const surfaces: Mesh[] = [];
    buildingGroup.traverse(part => {
      if (part instanceof Mesh && /InteriorFloor|InteriorCeiling|FoundationLedge|PenthouseDeck|Trim|ShadowLine/.test(part.name)) {
        surfaces.push(part);
      }
    });
    for (const baseY of [preset.foundationHeight, preset.foundationHeight + preset.floorHeight]) {
      const floorRay = new Raycaster(new Vector3(0.2, baseY + 0.22, 0.31), new Vector3(0, -1, 0), 0, 0.27);
      assert.equal(floorRay.intersectObjects(surfaces)[0]?.object.name, 'InteriorFloor');
      const ceilingRay = new Raycaster(new Vector3(0.2, baseY + preset.floorHeight - 0.31, 0.31), new Vector3(0, 1, 0), 0, 0.3);
      assert.equal(ceilingRay.intersectObjects(surfaces)[0]?.object.name, 'InteriorCeiling');
    }
    const terraceRay = new Raycaster(new Vector3(0.43, preset.foundationHeight + preset.floorHeight + 0.3, preset.depth * 0.44),
      new Vector3(0, -1, 0), 0, 0.27);
    assert.equal(terraceRay.intersectObjects(surfaces)[0]?.object.name, 'PenthouseDeck');
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});
