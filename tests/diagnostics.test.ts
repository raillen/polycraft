import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LineSegments, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { cantileverDepths, getArchitectureOptions } from '../src/model/architecture';
import { copyPreset } from '../src/model/presets';
import { createDiagnosticOverlay } from '../src/rendering/diagnostics';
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
