import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Vector3 } from 'three';
import { createAxisAlignedOrientedBox, orientedBoxesIntersect } from '../src/building/obb';
import type { OrientedBox } from '../src/building/obb';

function boxAt(center: readonly [number, number, number], half: readonly [number, number, number]): OrientedBox {
  return createAxisAlignedOrientedBox(
    new Vector3(center[0] - half[0], center[1] - half[1], center[2] - half[2]),
    new Vector3(center[0] + half[0], center[1] + half[1], center[2] + half[2]),
  );
}

test('caixas separadas não intersectam e caixas sobrepostas intersectam', () => {
  const first = boxAt([0, 0, 0], [1, 1, 1]);
  assert.equal(orientedBoxesIntersect(first, boxAt([3, 0, 0], [1, 1, 1])), false);
  assert.equal(orientedBoxesIntersect(first, boxAt([1.5, 0, 0], [1, 1, 1])), true);
});

test('contato face a face é reportado como interseção conservadora', () => {
  const first = boxAt([0, 0, 0], [1, 1, 1]);
  assert.equal(orientedBoxesIntersect(first, boxAt([2, 0, 0], [1, 1, 1])), true);
});

test('placa rotacionada não intersecta caixa dentro do AABB mas fora da placa', () => {
  const diagonal = Math.SQRT1_2;
  const plate: OrientedBox = {
    center: new Vector3(0, 0, 0),
    half: new Vector3(2, 0.1, 1),
    axes: [new Vector3(diagonal, diagonal, 0), new Vector3(-diagonal, diagonal, 0), new Vector3(0, 0, 1)],
  };
  const plateAabb = new Box3(new Vector3(-1.485, -1.485, -1), new Vector3(1.485, 1.485, 1));
  const cornerBox = boxAt([1.3, -1.3, 0], [0.1, 0.1, 0.1]);
  const cornerAabb = new Box3(new Vector3(1.2, -1.4, -0.1), new Vector3(1.4, -1.2, 0.1));
  assert.ok(plateAabb.intersectsBox(cornerAabb), 'pré-condição: os AABBs se sobrepõem');
  assert.equal(orientedBoxesIntersect(plate, cornerBox), false, 'OBB ignora o vazio do AABB da placa');
  assert.equal(orientedBoxesIntersect(plate, boxAt([diagonal, diagonal, 0], [0.1, 0.1, 0.1])), true, 'caixa sobre a placa intersecta');
});
