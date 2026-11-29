import assert from 'node:assert/strict';
import { test } from 'node:test';
import { composeWornNormal, composeWornOrm, createWearFields } from '../src/rendering/wear-maps';
import type { WeatheringPlan } from '../src/building/weathering';

const plan: WeatheringPlan = { level: 'strong', intensity: 1.2, mossAmount: 0.8, seed: 42, surface: 'component' };

test('a mesma semente gera a mesma camada de desgaste', () => {
  assert.deepEqual(createWearFields(16, plan), createWearFields(16, plan));
  assert.notDeepEqual(createWearFields(16, plan), createWearFields(16, { ...plan, seed: 43 }));
});

test('o desgaste acrescenta relevo à normal sem perder o eixo Z', () => {
  const size = 8;
  const normal = new Uint8ClampedArray(size * size * 4);
  for (let index = 0; index < size * size; index++) {
    normal[index * 4] = 128;
    normal[index * 4 + 1] = 128;
    normal[index * 4 + 2] = 255;
    normal[index * 4 + 3] = 255;
  }
  const worn = composeWornNormal(normal, size, size, createWearFields(size, plan));
  assert.notDeepEqual(worn, normal);
  assert.ok(worn.every(value => Number.isFinite(value)));
  assert.ok(worn.filter((_value, index) => index % 4 === 2).every(value => value > 127));
});

test('o ORM altera oclusão e rugosidade, mas preserva metalicidade', () => {
  const size = 8;
  const orm = new Uint8ClampedArray(size * size * 4);
  for (let index = 0; index < size * size; index++) {
    orm[index * 4] = 255;
    orm[index * 4 + 1] = 90;
    orm[index * 4 + 2] = 235;
    orm[index * 4 + 3] = 255;
  }
  const worn = composeWornOrm(orm, size, size, createWearFields(size, plan));
  for (let index = 0; index < size * size; index++) {
    assert.equal(worn[index * 4 + 2], orm[index * 4 + 2]);
  }
  assert.notDeepEqual(worn, orm);
});
