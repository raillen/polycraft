import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LineSegments, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { cantileverDepths, getArchitectureOptions } from '../src/model/architecture';
import { copyPreset } from '../src/model/presets';
import { createDiagnosticOverlay } from '../src/rendering/diagnostics';
import { getDiagnosticOutlines } from '../src/rendering/diagnostic-outlines';
import type { DiagnosticOutline } from '../src/rendering/diagnostic-outlines';
import { pickDiagnosticOutline } from '../src/rendering/diagnostic-picking';

test('o diagnóstico explica o vidro de canto bloqueado pelo anexo e o ripado que cede ao vidro', () => {
  const preset = copyPreset('terraceHouse');
  const material = new MeshBasicMaterial();
  for (const annexSide of ['none', 'right'] as const) {
    const parameters = { ...preset, hasLouvers: true,
      architecture: { ...preset.architecture, annexSide, hasCornerWindows: true } };
    const { buildingGroup, smokeGroup, diagnostics } = generateBuilding(parameters, false, () => material);
    const overlay = createDiagnosticOverlay(parameters, diagnostics);
    try {
      const expected = annexSide === 'right' ? 'corner' : 'louvers';
      const blocker = annexSide === 'right' ? 'annex' : 'corner';
      assert.ok(overlay.entries.some(entry => entry.facadeAdjustment?.source === expected
        && entry.facadeAdjustment.blockers.includes(blocker)), expected);
    } finally {
      overlay.dispose();
      disposeBuildingGeometry(buildingGroup, smokeGroup);
    }
  }
  material.dispose();
});

test('o diagnóstico marca a posição rejeitada da janela e acompanha o avanço da fachada', () => {
  const parameters = { ...copyPreset('terraceHouse'), balconyDepth: 0.6 };
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup, facadeAdjustments, diagnostics } = generateBuilding(parameters, false, () => material);
  const overlay = createDiagnosticOverlay(parameters, diagnostics);
  try {
    assert.ok(facadeAdjustments.some(adjustment => adjustment.floorNumber === 2 && adjustment.reason === 'circulation'));
    const placement = diagnostics.floors[1];
    assert.ok(placement?.bayCirculation?.length && placement.rejectedBayWindow);
    assert.ok(placement.rejectedBayWindow.blockers.includes('circulation'));
    assert.ok(!placement.openings.front.some(opening => opening.kind === 'bay'));
    assert.ok(placement.openings.front.some(opening => opening.kind === 'balcony'));

    for (const name of ['opening', 'reservation', 'rejected', 'roof']) {
      const line = overlay.group.getObjectByName(name);
      assert.ok(line instanceof LineSegments);
      assert.ok(line.geometry.getAttribute('position').count > 0);
    }
    const rejected = overlay.group.getObjectByName('rejected');
    assert.ok(rejected instanceof LineSegments);
    const positions = rejected.geometry.getAttribute('position');
    const front = parameters.depth / 2 + cantileverDepths[getArchitectureOptions(parameters.architecture).cantilever];
    assert.ok(Array.from({ length: positions.count }, (_, index) => positions.getZ(index))
      .some(depth => Math.abs(depth - front - 0.09) < 0.00001));
    assert.equal(overlay.group.parent, null);
    assert.equal(buildingGroup.getObjectByName('rejected'), undefined);
    assert.ok(overlay.entries.some(entry => entry.kind === 'roof' && entry.source === 'pergola'));
    assert.ok(overlay.entries.some(entry => entry.kind === 'roof' && entry.source === 'solar-panel'));
    assert.ok(overlay.entries.some(entry => entry.kind === 'rejected' && entry.facadeAdjustment?.source === 'ordinary-window' && entry.facadeAdjustment.blockers.length));
    assert.ok(overlay.entries.some(entry => entry.kind === 'rejected' && entry.roofAdjustment));
    assert.ok(overlay.entries.some(entry => entry.kind === 'reservation' && entry.source === 'circulation'));
  } finally {
    overlay.dispose();
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});

test('a seleção do visor prioriza a rejeição e permite passar ao contorno visível', () => {
  const camera = new PerspectiveCamera(45, 1, 0.1, 50);
  camera.position.z = 10;
  camera.updateMatrixWorld();
  const points = [new Vector3(-1, 0, 0), new Vector3(1, 0, 0), new Vector3(1, 1, 0)];
  const outlines: DiagnosticOutline[] = [
    { kind: 'opening', source: 'ordinary-window', points },
    { kind: 'rejected', source: 'bay', points: points.map(point => point.clone().setZ(0.1)) },
    { kind: 'reservation', source: 'annex', points, facing: new Vector3(0, 0, -1) },
  ];
  const click = { x: 200, y: 200, width: 400, height: 400 };
  assert.equal(pickDiagnosticOutline(outlines, camera, click), 1);
  assert.equal(pickDiagnosticOutline(outlines, camera, click, point => point.z < 0.05), 0);
  assert.equal(pickDiagnosticOutline(outlines, camera, { ...click, x: 40 }), undefined);
});

test('o guarda-corpo raso limita as folhas e mantém o vão da janela', () => {
  const preset = copyPreset('modernHouse');
  const parameters = {
    ...preset, floors: 2, topSetback: false, width: 8, depth: 6, windowWidth: 2.2, windowHeight: 1.6,
    windowType: 'grid' as const, hasLouvers: false, hasFlowerBoxes: false, balconySides: ['front'] as const,
    windowLayout: { counts: { front: 1, back: 0, left: 0, right: 0 }, linkSides: false },
    architecture: { hasDetailedFacade: true, balconyDoors: 'none' as const },
    facadeWindowOptions: { front: { shutters: 'open' as const } },
  };
  const material = new MeshBasicMaterial();
  const shallow = generateBuilding({ ...parameters, balconyDepth: 0.6 }, false, () => material);
  const deep = generateBuilding({ ...parameters, balconyDepth: 2 }, false, () => material);
  try {
    const shallowFloor = shallow.diagnostics.floors[1];
    const shallowWindow = shallowFloor?.windows.front[0];
    const deepWindow = deep.diagnostics.floors[1]?.windows.front[0];
    assert.ok(shallowFloor && shallowWindow?.shutterAngles && deepWindow?.shutterAngles);
    assert.equal(shallowWindow.width, deepWindow.width);
    assert.equal(shallowWindow.centerX, deepWindow.centerX);
    const preferred = Math.PI * 6 / 7;
    assert.deepEqual(deepWindow.shutterAngles, [-preferred, preferred]);
    assert.ok(shallowWindow.shutterAngles.every(angle => angle !== null && Math.abs(angle) > 0 && Math.abs(angle) < Math.PI / 2));
    const renderedAngles: number[] = [];
    shallow.buildingGroup.traverse(part => {
      if (part.name !== 'ShutterFrame' || !part.parent || part.getWorldPosition(new Vector3()).y < shallowFloor.floor.baseY) return;
      renderedAngles.push(part.parent.rotation.y);
    });
    assert.deepEqual(renderedAngles, shallowWindow.shutterAngles);

    const rejected = getDiagnosticOutlines(parameters, shallow.diagnostics)
      .filter(outline => outline.wall?.floorNumber === 2 && outline.shutterAdjustment);
    assert.equal(rejected.length, 2);
    for (const outline of rejected) {
      assert.ok(outline.shutterAdjustment?.blockers.includes('balcony-railing'));
      const [first, second] = outline.points;
      assert.ok(first && second && Math.abs(first.z - second.z) > 0.2);
    }
  } finally {
    disposeBuildingGeometry(shallow.buildingGroup, shallow.smokeGroup, deep.buildingGroup, deep.smokeGroup);
    material.dispose();
  }
});
