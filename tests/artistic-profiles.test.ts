import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyArtisticProfile, applyArtisticProfileColor, getArtisticProfileSettings, resolveArtisticFinish,
} from '../src/model/artistic-profiles';
import type { AssetColors } from '../src/model/parameters';

const colors: AssetColors = {
  wall: '#d6d3ce', accent: '#78716c', roof: '#292524', frame: '#1c1917', door: '#92400e', glass: '#a5f3fc',
};

test('o perfil natural preserva a paleta e os acabamentos', () => {
  assert.deepEqual(applyArtisticProfile(colors, 'natural'), colors);
  assert.deepEqual(getArtisticProfileSettings('natural'), {
    saturation: 1, contrast: 1, tint: [1, 1, 1], textureStrengthDelta: 0, roughnessDelta: 0, metalnessDelta: 0,
  });
});

test('o perfil monocromático iguala os canais e o quente altera o equilíbrio', () => {
  const monochrome = applyArtisticProfile(colors, 'monochrome');
  for (const color of Object.values(monochrome)) {
    assert.equal(color.slice(1, 3), color.slice(3, 5));
    assert.equal(color.slice(3, 5), color.slice(5, 7));
  }
  assert.notDeepEqual(applyArtisticProfile(colors, 'warm'), colors);
  assert.ok(getArtisticProfileSettings('dramatic').metalnessDelta > 0);
});

test('cores fixas e acabamentos também recebem o perfil artístico', () => {
  const fixedColor = applyArtisticProfileColor('#34a853', 'monochrome');
  assert.equal(fixedColor.slice(1, 3), fixedColor.slice(3, 5));
  assert.equal(fixedColor.slice(3, 5), fixedColor.slice(5, 7));
  assert.deepEqual(resolveArtisticFinish(0.4, 0.2, 'dramatic'), { roughness: 0.32, metalness: 0.28 });
  assert.deepEqual(resolveArtisticFinish(0.02, -0.2, 'monochrome'), { roughness: 0.06, metalness: 0 });
});
