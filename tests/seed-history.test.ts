import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSeedValue, parseSeedHistory, parseSeedInput, rememberSeed, seedHistoryLimit } from '../src/model/seed-history';
import type { SeedHistoryEntry } from '../src/model/seed-history';

test('a entrada aceita apenas inteiros positivos de 32 bits', () => {
  assert.equal(parseSeedInput('1'), 1);
  assert.equal(parseSeedInput(' 4294967295 '), 4_294_967_295);
  for (const value of ['', '0', '-1', '1.5', '4294967296', 'abc', '1e3', '0x10']) {
    assert.equal(parseSeedInput(value), null, value);
  }
  assert.equal(isSeedValue(1), true);
  assert.equal(isSeedValue(0), false);
  assert.equal(isSeedValue(4_294_967_296), false);
});

test('o histórico preserva a ordem, remove duplicatas e limita o tamanho', () => {
  assert.deepEqual(parseSeedHistory(null), []);
  assert.deepEqual(parseSeedHistory('não é json'), []);
  assert.deepEqual(parseSeedHistory('{"seed":1}'), []);
  assert.deepEqual(parseSeedHistory('[3,"x",1,3,2,0]'), [
    { seed: 3, preset: null },
    { seed: 1, preset: null },
    { seed: 2, preset: null },
  ]);
  assert.deepEqual(parseSeedHistory('[{"seed":7,"preset":"mushroomHouse"},{"seed":7,"preset":"modernHouse"}]'), [
    { seed: 7, preset: 'mushroomHouse' },
    { seed: 7, preset: 'modernHouse' },
  ]);

  const entries: SeedHistoryEntry[] = [{ seed: 1, preset: 'modernHouse' }, { seed: 2, preset: 'modernHouse' }];
  assert.deepEqual(rememberSeed(entries, 2, 'modernHouse'), [
    { seed: 2, preset: 'modernHouse' },
    { seed: 1, preset: 'modernHouse' },
  ]);
  assert.deepEqual(rememberSeed(entries, 2, 'mushroomHouse'), [
    { seed: 2, preset: 'mushroomHouse' },
    { seed: 1, preset: 'modernHouse' },
    { seed: 2, preset: 'modernHouse' },
  ]);

  const full = Array.from({ length: seedHistoryLimit }, (_, index) => ({ seed: index + 1, preset: 'modernHouse' }));
  const limited = rememberSeed(full, 99, 'modernHouse');
  assert.equal(limited.length, seedHistoryLimit);
  assert.deepEqual(limited[0], { seed: 99, preset: 'modernHouse' });
  assert.equal(limited.some(entry => entry.seed === seedHistoryLimit), false);
});