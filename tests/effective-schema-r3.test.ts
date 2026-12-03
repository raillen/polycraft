import assert from 'node:assert/strict';
import test from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';
import type { EffectiveSchemaSnapshot } from '../src/core/effective-schema';

test('R3: schema.effective returns 100% JSON-serializable metadata with zero callbacks across families', () => {
  for (const preset of ['terraceHouse', 'mushroomHouse', 'hiveHouse', 'mountainChalet'] as const) {
    const studio = createAgentStudio(preset);
    const response = studio.runCommand('schema.effective');
    assert.equal(response.ok, true);
    const schema = response.result as EffectiveSchemaSnapshot;

    const roundtripped = JSON.parse(JSON.stringify(schema)) as EffectiveSchemaSnapshot;
    assert.deepEqual(roundtripped, schema, `Effective schema not cleanly JSON-serializable for ${preset}`);
    assert.ok(schema.parameterCount > 0);
    assert.equal(schema.parameters.length, schema.parameterCount);

    for (const descriptor of schema.parameters) {
      assert.equal(typeof descriptor.id, 'string');
      assert.equal(typeof descriptor.label, 'string');
      assert.equal(typeof descriptor.group, 'string');
      assert.equal(typeof descriptor.editable, 'boolean');
      assert.equal(typeof descriptor.locked, 'boolean');
    }

    if (preset === 'mushroomHouse') {
      assert.equal(schema.familyId, 'mushroomHouse');
      assert.ok(schema.parameters.some((p) => p.id === 'parameters.mushroom.stemRadius'));
      assert.equal(schema.parameters.some((p) => p.id === 'parameters.floors'), false);
    }
    if (preset === 'hiveHouse') {
      assert.equal(schema.familyId, 'hiveHouse');
      assert.ok(schema.parameters.some((p) => p.id === 'parameters.hive.cellCount'));
      assert.equal(schema.parameters.some((p) => p.id === 'parameters.roofType'), false);
    }
  }
});

test('R3: locks.set enforces immutability of lockedPaths across seed.apply and seed.randomize', () => {
  const studio = createAgentStudio('modernHouse');
  assert.equal(
    studio.runCommand('parameters.set', {
      parameters: { width: 8.6, floors: 3, wallTexture: 'stone' },
    }).ok,
    true,
  );
  assert.equal(
    studio.runCommand('architecture.set', { options: { foundationShape: 'lShape' } }).ok,
    true,
  );

  const lockResult = studio.runCommand('locks.set', {
    paths: ['parameters.width', 'parameters.floors', 'parameters.architecture.foundationShape'],
    mode: 'replace',
  });
  assert.equal(lockResult.ok, true);
  assert.deepEqual(lockResult.result, [
    'parameters.width',
    'parameters.floors',
    'parameters.architecture.foundationShape',
  ]);

  const effective = studio.runCommand('schema.effective').result as EffectiveSchemaSnapshot;
  assert.equal(effective.parameters.find((p) => p.id === 'parameters.width')?.locked, true);
  assert.equal(effective.parameters.find((p) => p.id === 'parameters.depth')?.locked, false);

  for (const seed of [101, 2026, 987654]) {
    const randomized = studio.runCommand('seed.apply', { seed });
    assert.equal(randomized.ok, true);
    const nextState = randomized.result as {
      parameters: { width: number; floors: number; roofType: string; architecture?: { foundationShape?: string } };
    };
    assert.equal(nextState.parameters.width, 8.6);
    assert.equal(nextState.parameters.floors, 3);
    assert.equal(nextState.parameters.architecture?.foundationShape, 'lShape');
    assert.equal(nextState.parameters.roofType, 'hipL');
  }

  const removed = studio.runCommand('locks.set', { paths: ['parameters.width'], mode: 'remove' });
  assert.equal(removed.ok, true);
  assert.deepEqual(removed.result, ['parameters.floors', 'parameters.architecture.foundationShape']);

  const invalid = studio.runCommand('locks.set', { paths: ['bad path with spaces!'] });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.errors?.[0]?.code, 'locks.invalid');
});
