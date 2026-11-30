import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';

test('P0: agente controla opções e inspeciona geometria sem print', () => {
  const studio = createAgentStudio('mountainChalet');
  assert.ok(studio.runCommand('commands.list').ok);
  assert.ok(studio.runCommand('state.get').ok);

  const set = studio.runCommand('parameters.set', { parameters: { width: 9.2 } });
  assert.ok(set.ok);
  const invalid = studio.runCommand('parameters.set', { parameters: { width: 999 } });
  assert.equal(invalid.ok, false);

  const posts = studio.runCommand('scene.query', { namePrefix: 'VerandaPost_' });
  assert.ok(posts.ok && Array.isArray(posts.result) && posts.result.length > 0);
  for (const post of posts.result as { name: string }[]) {
    const support = studio.runCommand('scene.supports', { name: post.name });
    assert.ok(support.ok);
    const result = support.result as { gap: number } | null;
    assert.ok(result && result.gap <= 0.15, `${post.name} sem apoio`);
  }

  const metrics = studio.runCommand('scene.metrics');
  assert.ok(metrics.ok);
  const validation = studio.runCommand('scene.validate');
  assert.ok(validation.ok);

  const obj = studio.runCommand('export.obj');
  assert.ok(obj.ok && typeof obj.result === 'string' && obj.result.includes('v '));
  const recipe = studio.runCommand('export.recipe');
  assert.ok(recipe.ok);

  const seed = studio.runCommand('seed.apply', { seed: 3138915095 });
  assert.ok(seed.ok);
  const unknown = studio.runCommand('does.not.exist');
  assert.equal(unknown.ok, false);
});

test('scene.intersections usa OBB: água rotacionada não acusa falso positivo', () => {
  const studio = createAgentStudio('barn');
  assert.ok(studio.runCommand('parameters.set', { parameters: { roofType: 'gable' } }).ok);

  const door = studio.runCommand('scene.part', { name: 'BarnLoftDoor' }).result as { bounds: { min: number[]; max: number[] } };
  const slope = studio.runCommand('scene.part', { name: 'GableSlopeL' }).result as { bounds: { min: number[]; max: number[] } };
  const aabbOverlap = [0, 1, 2].every(axis =>
    door.bounds.min[axis]! <= slope.bounds.max[axis]! && slope.bounds.min[axis]! <= door.bounds.max[axis]!);
  assert.ok(aabbOverlap, 'pré-condição: AABBs da porta e da água se sobrepõem');
  const hit = studio.runCommand('scene.intersections', { a: 'BarnLoftDoor', b: 'GableSlopeL' });
  assert.equal(hit.result, false, 'OBB não confunde o vazio do AABB da água');

  const real = studio.runCommand('scene.intersections', { a: 'BarnSilo', b: 'BarnSiloBase' });
  assert.equal(real.result, true, 'sobreposição real continua detectada');

  const missing = studio.runCommand('scene.intersections', { a: 'BarnLoftDoor', b: 'PecaInexistente' });
  assert.equal(missing.ok, false);
  assert.equal(missing.errors?.[0]?.code, 'part.missing');
});
