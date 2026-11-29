import assert from 'node:assert/strict';
import { test } from 'node:test';
import { measurePerformance, summarizeDurations } from '../src/core/performance';

test('a medição retorna o resultado e um tempo finito não negativo', () => {
  const measurement = measurePerformance(() => 42);
  assert.equal(measurement.result, 42);
  assert.ok(Number.isFinite(measurement.durationMs));
  assert.ok(measurement.durationMs >= 0);
});

test('o resumo calcula mínima, média, máxima e percentil 95', () => {
  assert.deepEqual(summarizeDurations([]), { minimum: 0, average: 0, maximum: 0, percentile95: 0 });
  assert.deepEqual(summarizeDurations([5, 1, 4, 2, 3]), { minimum: 1, average: 3, maximum: 5, percentile95: 5 });
});
