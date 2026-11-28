import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { createInitialState } from '../src/model/studio';
import { createMaterialSet } from '../src/rendering/materials';
import { shaderDefinitions } from '../src/rendering/shaders';
import type { ProceduralTextures } from '../src/rendering/textures';

test('mantém o shader padrão e disponibiliza Realistic Low Poly sem contornos', () => {
  assert.equal(createInitialState().shader.mode, 'standard');
  assert.equal(shaderDefinitions.realisticLowPoly.name, 'Realistic Low Poly');
  assert.equal(shaderDefinitions.realisticLowPoly.usesOutline, false);
});

test('Realistic Low Poly mantém materiais PBR, vidro, relevo e modo sem textura', () => {
  const state = createInitialState();
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = { map, bump };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair,
  };
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: { ...state.parameters, textureStrength: 1 },
    shader: { ...state.shader, mode: 'realisticLowPoly' },
    viewport: state.viewport, textures, environment,
  });
  try {
    const wall = materials.createMaterial('#ffffff', { textureKey: 'brick', bumpScale: 0.04 });
    assert.ok(wall instanceof Three.MeshStandardMaterial);
    assert.equal(wall.map, map);
    assert.equal(wall.bumpMap, bump);
    assert.equal(wall.flatShading, true);
    assert.ok(Math.abs(wall.bumpScale - 0.05) < 1e-8);
    const untextured = materials.createMaterial('#ffffff');
    assert.ok(untextured instanceof Three.MeshStandardMaterial);
    assert.equal(untextured.map, null);
    const glass = materials.createMaterial('#ffffff', { isGlass: true, opacity: 0.4 });
    assert.ok(glass instanceof Three.MeshPhysicalMaterial);
    assert.equal(glass.opacity, 0.4);
    assert.equal(glass.depthWrite, false);
    assert.equal(materials.outlineMaterial, null);
  } finally {
    materials.dispose();
    map.dispose();
    bump.dispose();
    environment.dispose();
  }
});
