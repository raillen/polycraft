import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getShutterMounts, getShutterVolumes, resolveShutterMotion } from '../src/building/shutter-motion';
import { orientedVolumesOverlap } from '../src/building/spatial-reservations';
import { copyPreset } from '../src/model/presets';

test('a caixa orientada separa um obstáculo que só toca o retângulo alinhado aos eixos', () => {
  const leaf = {
    centerX: 0, centerZ: 0, halfWidth: 1, halfDepth: 0.03, rotationY: Math.PI / 4,
    vertical: { minimum: 0.4, maximum: 1.4 },
  };
  const obstacle = {
    centerX: 0.55, centerZ: 0.55, halfWidth: 0.04, halfDepth: 0.04, rotationY: 0,
    vertical: { minimum: 0, maximum: 1 },
  };
  assert.equal(orientedVolumesOverlap(leaf, obstacle), false);
  const onLeaf = { ...obstacle, centerZ: -0.55 };
  assert.equal(orientedVolumesOverlap(leaf, onLeaf), true);
  assert.equal(orientedVolumesOverlap(leaf, { ...onLeaf, vertical: { minimum: 1.5, maximum: 2 } }), false);
});

test('a veneziana para antes do obstáculo mesmo quando a posição final está livre', () => {
  const parameters = { ...copyPreset('modernHouse'), windowType: 'grid' as const };
  const [left, right] = getShutterMounts(parameters, { centerX: 0, centerY: 1.1, width: 1.6, height: 1.2 });
  assert.ok(left && right);
  const guard = { centerX: 0.8, centerZ: 0.67, halfWidth: 0.14, halfDepth: 0.025, rotationY: 0,
    vertical: { minimum: 0.2, maximum: 1.02 } };
  const obstacles = [{ source: 'railing', volume: guard }];
  const unobstructed = resolveShutterMotion(right, true, []);
  assert.ok(unobstructed.angle);
  assert.ok(getShutterVolumes(right, unobstructed.angle).every(pose => !orientedVolumesOverlap(pose, guard)));
  assert.ok(getShutterVolumes(right, Math.PI / 2).some(pose => orientedVolumesOverlap(pose, guard)));
  const result = resolveShutterMotion(right, true, obstacles);
  assert.ok(result.angle && result.angle < Math.PI / 2);
  assert.deepEqual(result.blockers, ['railing']);
  assert.deepEqual(resolveShutterMotion(left, true, obstacles).blockers, []);

  const closed = resolveShutterMotion(right, false, [{
    source: 'annex', volume: { ...guard, centerX: 0.43, centerZ: 0.205 },
  }]);
  assert.equal(closed.angle, null);
  assert.deepEqual(closed.blockers, ['annex']);
});
