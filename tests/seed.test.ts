import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseValue, createSeededRandom, deriveSubSeeds, hashSeed, normalizeSeed, sampleRange } from '../src/core/seed';

test('a mesma seed reproduz a mesma sequência e seeds diferentes divergem', () => {
  const first = createSeededRandom(42);
  const repeated = createSeededRandom(42);
  const different = createSeededRandom(43);
  const firstSequence = Array.from({ length: 12 }, first);
  assert.deepEqual(Array.from({ length: 12 }, repeated), firstSequence);
  assert.notDeepEqual(Array.from({ length: 12 }, different), firstSequence);
  assert.ok(firstSequence.every(value => value >= 0 && value < 1));
});

test('a normalização preserva valores de 32 bits e rejeita entradas inválidas', () => {
  assert.equal(normalizeSeed(0), 1);
  assert.equal(normalizeSeed(-1), 4_294_967_295);
  assert.equal(normalizeSeed(Number.NaN), 0);
  assert.equal(normalizeSeed(Number.POSITIVE_INFINITY), 0);
  assert.equal(hashSeed('PolyCraft'), hashSeed('PolyCraft'));
  assert.notEqual(hashSeed('PolyCraft'), hashSeed('PolyCraft Studio'));
});

test('sub-seeds são determinísticas e independentes por subsistema', () => {
  const first = deriveSubSeeds(42);
  const repeated = deriveSubSeeds(42);
  assert.deepEqual(repeated, first);
  const values = Object.values(first);
  assert.equal(new Set(values).size, values.length);
  const different = deriveSubSeeds(43);
  assert.notDeepEqual(different, first);
  for (const value of values) assert.ok(value >= 1 && value <= 4_294_967_295);
});

test('intervalos e escolhas respeitam passos, limites e coleções vazias', () => {
  const random = createSeededRandom(7);
  const values = Array.from({ length: 50 }, () => sampleRange(random, 0, 1, 0.05));
  assert.ok(values.every(value => Math.abs(value * 20 - Math.round(value * 20)) < 1e-9 && value >= 0 && value <= 1));
  assert.equal(sampleRange(random, 5, 4), 5);
  const firstChoices = createSeededRandom(7);
  const repeatedChoices = createSeededRandom(7);
  assert.deepEqual(
    Array.from({ length: 20 }, () => chooseValue(firstChoices, ['a', 'b', 'c'] as const)),
    Array.from({ length: 20 }, () => chooseValue(repeatedChoices, ['a', 'b', 'c'] as const)),
  );
  assert.throws(() => chooseValue(random, []), /empty collection/);
});
