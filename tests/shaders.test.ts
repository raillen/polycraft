import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { createInitialState } from '../src/model/studio';
import { createMaterialSet } from '../src/rendering/materials';
import { shaderDefinitions } from '../src/rendering/shaders';
import type { ProceduralTextures } from '../src/rendering/textures';
import type { RealisticTextureSet, RealisticTextures } from '../src/rendering/realistic-textures';
import { deriveSurfaceMaps } from '../src/rendering/pbr-maps';
import { prepareAmbientOcclusionCoordinates } from '../src/rendering/realistic-material';

test('mantém o shader padrão e disponibiliza Realistic Low Poly sem contornos', () => {
  assert.equal(createInitialState().shader.mode, 'standard');
  assert.equal(shaderDefinitions.realisticLowPoly.name, 'Realistic Low Poly');
  assert.equal(shaderDefinitions.realisticLowPoly.usesOutline, false);
});

test('Realistic Low Poly mantém materiais PBR, vidro, relevo e modo sem textura', () => {
  const state = createInitialState();
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const surfaceNormal = new Three.CanvasTexture({} as HTMLCanvasElement);
  const surfaceRoughness = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = {
    map,
    bump,
    getSurfaceMaps: () => ({ normalMap: surfaceNormal, roughnessMetalnessMap: surfaceRoughness }),
  };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair,
    fungalCap: pair,
    fungalVelvet: pair,
    fungalWeathered: pair,
    fungalStem: pair,
    fungalGill: pair,
    fungalSpot: pair,
    fungalVeined: pair,
    fungalScaled: pair,
    fungalFibrous: pair,
    fungalMoss: pair,
  };
  const normal = new Three.CanvasTexture({} as HTMLCanvasElement);
  const orm = new Three.CanvasTexture({} as HTMLCanvasElement);
  const realistic: RealisticTextureSet = { map, height: bump, normal, orm };
  const realisticTextures: RealisticTextures = {
    stucco: realistic, brick: realistic, concrete: realistic, wood: realistic,
    roof: realistic, pavement: realistic, grass: realistic, solar: realistic,
    fungalCap: realistic,
    fungalVelvet: realistic,
    fungalWeathered: realistic,
    fungalStem: realistic,
    fungalGill: realistic,
    fungalSpot: realistic,
    fungalVeined: realistic,
    fungalScaled: realistic,
    fungalFibrous: realistic,
    fungalMoss: realistic,
  };
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: { ...state.parameters, textureStrength: 1 },
    shader: { ...state.shader, mode: 'realisticLowPoly' },
    viewport: state.viewport, textures, realisticTextures, environment,
  });
  try {
    const wall = materials.createMaterial('#ffffff', { textureKey: 'brick', bumpScale: 0.04 });
    assert.ok(wall instanceof Three.MeshStandardMaterial);
    assert.equal(wall.map, map);
    assert.equal(wall.bumpMap, null);
    assert.equal(wall.normalMap, normal);
    assert.equal(wall.aoMap, orm);
    assert.equal(wall.roughnessMap, orm);
    assert.equal(wall.metalnessMap, orm);
    assert.equal(wall.flatShading, true);
    assert.equal(wall.normalScale.x, 1);
    assert.equal(wall.aoMapIntensity, 1);
    const geometry = new Three.BoxGeometry();
    try {
      const mesh = new Three.Mesh(geometry, wall);
      prepareAmbientOcclusionCoordinates(mesh);
      assert.deepEqual(geometry.getAttribute('uv2').array, geometry.getAttribute('uv').array);
      assert.notStrictEqual(geometry.getAttribute('uv2'), geometry.getAttribute('uv'));
    } finally {
      geometry.dispose();
    }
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
    surfaceNormal.dispose();
    surfaceRoughness.dispose();
    normal.dispose();
    orm.dispose();
    environment.dispose();
  }
});

test('height uniforme gera normal neutra e ORM dielétrico', () => {
  const pixels = new Uint8ClampedArray([128, 128, 128, 255, 128, 128, 128, 255]);
  const { normal, orm } = deriveSurfaceMaps(pixels, 2, 1, 0.8, 1);
  assert.deepEqual([...normal], [128, 128, 255, 255, 128, 128, 255, 255]);
  assert.deepEqual([...orm], [255, 204, 0, 255, 255, 204, 0, 255]);
  assert.throws(() => deriveSurfaceMaps(pixels, 3, 1, 0.8, 1));
});

test('normais usam diferenças periódicas nas bordas', () => {
  const pixels = new Uint8ClampedArray([0, 0, 0, 255, 128, 128, 128, 255, 255, 255, 255, 255]);
  const { normal, orm } = deriveSurfaceMaps(pixels, 3, 1, 0.8, 1);
  assert.ok((normal[0] ?? 0) > 128);
  assert.ok((normal[4] ?? 255) < 128);
  assert.ok((orm[0] ?? 255) < 255);
});

import { organicSurfaceKeys, createOrganicSurfacePixels, sampleOrganicSurface } from '../src/rendering/organic-surface-data';

test('superfícies orgânicas periódicas, distintas e determinísticas', () => {
  const signatures = new Set<string>();
  for (const key of organicSurfaceKeys) {
    const pixels = createOrganicSurfacePixels(key, 32);
    assert.deepEqual(pixels, createOrganicSurfacePixels(key, 32));
    signatures.add(pixels.height.join(','));
    assert.deepEqual(sampleOrganicSurface(key, 0, 0.31), sampleOrganicSurface(key, 1, 0.31));
    assert.deepEqual(sampleOrganicSurface(key, 0.42, 0), sampleOrganicSurface(key, 0.42, 1));
  }
  assert.equal(signatures.size, organicSurfaceKeys.length);
});
