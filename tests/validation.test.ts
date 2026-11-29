import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { validateGeometryGroup } from '../src/core/validation';
import { copyPreset } from '../src/model/presets';

test('a validação aceita a geometria gerada e conta malhas e triângulos', () => {
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(copyPreset('terraceHouse'), false, () => material);
  try {
    const report = validateGeometryGroup(buildingGroup);
    assert.equal(report.valid, true, JSON.stringify(report.issues));
    assert.ok(report.meshes > 50);
    assert.ok(report.triangles > 1_000);
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});

test('a validação detecta posições, normais, UVs e índices inválidos', () => {
  const cases: Array<[string, BufferGeometry, string]> = [];
  const nonFinitePosition = new BoxGeometry();
  nonFinitePosition.getAttribute('position').setX(0, Number.NaN);
  cases.push(['non-finite-position', nonFinitePosition, 'non-finite-position']);
  const nonFiniteNormal = new BoxGeometry();
  nonFiniteNormal.getAttribute('normal').setY(0, Number.POSITIVE_INFINITY);
  cases.push(['non-finite-normal', nonFiniteNormal, 'non-finite-normal']);
  const nonFiniteUv = new BoxGeometry();
  nonFiniteUv.getAttribute('uv').setX(0, Number.NaN);
  cases.push(['non-finite-uv', nonFiniteUv, 'non-finite-uv']);
  const invalidIndex = new BoxGeometry();
  invalidIndex.setIndex([0, 1, 999]);
  cases.push(['invalid-index', invalidIndex, 'invalid-index']);
  const empty = new BufferGeometry();
  cases.push(['empty-geometry', empty, 'empty-geometry']);

  for (const [name, geometry, code] of cases) {
    const group = new Group();
    group.add(new Mesh(geometry, new MeshBasicMaterial()));
    const report = validateGeometryGroup(group);
    assert.equal(report.valid, false, name);
    assert.ok(report.issues.some(issue => issue.code === code), name);
    geometry.dispose();
  }
});

test('a validação reconhece geometria sem índice e sem UV', () => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  const report = validateGeometryGroup(new Mesh(geometry, new MeshBasicMaterial()));
  assert.equal(report.valid, true);
  assert.equal(report.triangles, 1);
  geometry.dispose();
});
