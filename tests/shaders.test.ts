import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { createInitialState } from '../src/model/studio';
import { createMaterialSet } from '../src/rendering/materials';
import { outlineVertexShader, shaderDefinitions } from '../src/rendering/shaders';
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
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair, stone: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair, metal: pair, soil: pair, foliage: pair,
    fungalCap: pair, fungalVelvet: pair, fungalWeathered: pair, fungalStem: pair, fungalGill: pair,
    fungalSpot: pair, fungalVeined: pair, fungalScaled: pair, fungalFibrous: pair, fungalMoss: pair,
  };
  const normal = new Three.CanvasTexture({} as HTMLCanvasElement);
  const orm = new Three.CanvasTexture({} as HTMLCanvasElement);
  const realistic: RealisticTextureSet = { map, height: bump, normal, orm };
  const realisticTextures: RealisticTextures = {
    stucco: realistic, brick: realistic, concrete: realistic, wood: realistic, stone: realistic,
    roof: realistic, pavement: realistic, grass: realistic, solar: realistic,
    metal: realistic, soil: realistic, foliage: realistic,
    fungalCap: realistic, fungalVelvet: realistic, fungalWeathered: realistic, fungalStem: realistic,
    fungalGill: realistic, fungalSpot: realistic, fungalVeined: realistic, fungalScaled: realistic,
    fungalFibrous: realistic, fungalMoss: realistic,
  };
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: { ...state.parameters, textureStrength: 1 },
    shader: { ...state.shader, mode: 'realisticLowPoly' },
    viewport: state.viewport, textures, realisticTextures, environment, precision: 'highp',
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

test('os shaders estilizados aplicam correção de cor, normal e anti-aliasing', () => {
  const customModes = ['toon', 'comic', 'clay', 'blueprint', 'holo', 'xray', 'sketch', 'dither'] as const;
  for (const mode of customModes) {
    const definition = shaderDefinitions[mode];
    assert.match(definition.vertexSource, /normalMatrix \* normal/, mode);
    assert.match(definition.fragmentSource, /#include <tonemapping_fragment>/, mode);
    assert.match(definition.fragmentSource, /#include <encodings_fragment>/, mode);
    assert.equal(definition.lightingModel, 'stylized', mode);
    assert.equal(definition.receivesShadows, false, mode);
  }
  assert.doesNotMatch(shaderDefinitions.comic.fragmentSource, /smoothstep\(0\.26,\s*-0\.05/);
  for (const mode of ['toon', 'comic', 'blueprint', 'holo', 'xray', 'sketch'] as const) {
    assert.match(shaderDefinitions[mode].fragmentSource, /fwidth\(/, mode);
  }
});

test('o material estilizado recebe precisão e derivadas do renderer', () => {
  const state = createInitialState();
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = { map, bump, getSurfaceMaps: () => ({ normalMap: map, roughnessMetalnessMap: bump }) };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair, stone: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair, metal: pair, soil: pair, foliage: pair,
    fungalCap: pair, fungalVelvet: pair, fungalWeathered: pair, fungalStem: pair, fungalGill: pair,
    fungalSpot: pair, fungalVeined: pair, fungalScaled: pair, fungalFibrous: pair, fungalMoss: pair,
  };
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: state.parameters,
    shader: { ...state.shader, mode: 'toon' },
    viewport: state.viewport,
    textures,
    environment,
    precision: 'mediump',
  });
  try {
    const material = materials.createMaterial('#ffffff');
    assert.ok(material instanceof Three.ShaderMaterial);
    assert.equal(material.precision, 'mediump');
    assert.equal(material.extensions.derivatives, true);
    assert.equal(material.userData.lightingModel, 'stylized');
    assert.equal(material.userData.receivesShadows, false);
    const resolution = material.uniforms.screenResolution;
    assert.ok(resolution);
    assert.ok(resolution.value instanceof Three.Vector2);
  } finally {
    materials.dispose();
    map.dispose();
    bump.dispose();
    environment.dispose();
  }
});

test('o contorno usa deslocamento em clip space', () => {
  assert.match(outlineVertexShader, /clipPosition/);
  assert.match(outlineVertexShader, /clipNormal/);
  assert.doesNotMatch(outlineVertexShader, /position \+ normal \* outlineWidth/);
});

test('os modos PBR expõem o material nativo e declaram sombras', () => {
  for (const mode of ['standard', 'realisticLowPoly', 'triplanar'] as const) {
    const definition = shaderDefinitions[mode];
    assert.equal(definition.lightingModel, 'physical', mode);
    assert.equal(definition.receivesShadows, true, mode);
    assert.ok(definition.nativeMaterial, mode);
    assert.ok(definition.description, mode);
  }
});

test('Matcap, X-Ray e Triplanar criam os materiais esperados', () => {
  const state = createInitialState();
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const normal = new Three.CanvasTexture({} as HTMLCanvasElement);
  const orm = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = { map, bump, getSurfaceMaps: () => ({ normalMap: map, roughnessMetalnessMap: bump }) };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair, stone: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair, metal: pair, soil: pair, foliage: pair,
    fungalCap: pair, fungalVelvet: pair, fungalWeathered: pair, fungalStem: pair, fungalGill: pair,
    fungalSpot: pair, fungalVeined: pair, fungalScaled: pair, fungalFibrous: pair, fungalMoss: pair,
  };
  const realisticSet: RealisticTextureSet = { map, height: bump, normal, orm };
  const realisticTextures: RealisticTextures = {
    stucco: realisticSet, brick: realisticSet, concrete: realisticSet, wood: realisticSet, stone: realisticSet,
    roof: realisticSet, pavement: realisticSet, grass: realisticSet, solar: realisticSet,
    metal: realisticSet, soil: realisticSet, foliage: realisticSet,
    fungalCap: realisticSet, fungalVelvet: realisticSet, fungalWeathered: realisticSet, fungalStem: realisticSet,
    fungalGill: realisticSet, fungalSpot: realisticSet, fungalVeined: realisticSet, fungalScaled: realisticSet,
    fungalFibrous: realisticSet, fungalMoss: realisticSet,
  };
  const environment = new Three.CubeTexture();
  try {
    const matcap = createMaterialSet({
      parameters: state.parameters, shader: { ...state.shader, mode: 'matcapStudio' },
      viewport: state.viewport, textures, environment, precision: 'highp',
    });
    try {
      const material = matcap.createMaterial('#ffffff', { textureKey: 'brick' });
      assert.ok(material instanceof Three.MeshMatcapMaterial);
      assert.ok(material.matcap instanceof Three.DataTexture);
    } finally { matcap.dispose(); }

    const xray = createMaterialSet({
      parameters: state.parameters, shader: { ...state.shader, mode: 'xray' },
      viewport: state.viewport, textures, environment, precision: 'highp',
    });
    try {
      const material = xray.createMaterial('#ffffff');
      assert.ok(material instanceof Three.ShaderMaterial);
      assert.equal(material.transparent, true);
      assert.equal(material.blending, Three.NormalBlending);
      assert.equal(material.depthWrite, false);
    } finally { xray.dispose(); }

    const triplanar = createMaterialSet({
      parameters: { ...state.parameters, textureStrength: 1 },
      shader: { ...state.shader, mode: 'triplanar' },
      viewport: state.viewport, textures, realisticTextures, environment, precision: 'highp',
    });
    try {
      const material = triplanar.createMaterial('#ffffff', { textureKey: 'brick', hasSurfaceMaps: true });
      assert.ok(material instanceof Three.MeshStandardMaterial);
      assert.equal(material.customProgramCacheKey(), 'polycraft-triplanar-pbr-v1:1:1:1');
      assert.equal(typeof material.onBeforeCompile, 'function');
      assert.equal(material.map, map);
      assert.equal(material.normalMap, normal);
      assert.equal(material.roughnessMap, orm);
      assert.equal(material.metalnessMap, orm);
      assert.equal(material.aoMap, null);
      assert.equal(material.bumpMap, null);
    } finally { triplanar.dispose(); }
  } finally {
    map.dispose();
    bump.dispose();
    normal.dispose();
    orm.dispose();
    environment.dispose();
  }
});

test('o Toon atualiza o gradientMap conforme a quantidade de bandas', () => {
  const state = createInitialState();
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = { map, bump, getSurfaceMaps: () => ({ normalMap: map, roughnessMetalnessMap: bump }) };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair, stone: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair, metal: pair, soil: pair, foliage: pair,
    fungalCap: pair, fungalVelvet: pair, fungalWeathered: pair, fungalStem: pair, fungalGill: pair,
    fungalSpot: pair, fungalVeined: pair, fungalScaled: pair, fungalFibrous: pair, fungalMoss: pair,
  };
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: state.parameters, shader: { ...state.shader, mode: 'toon', celBands: 3 },
    viewport: state.viewport, textures, environment, precision: 'highp',
  });
  try {
    const material = materials.createMaterial('#ffffff');
    assert.ok(material instanceof Three.ShaderMaterial);
    const gradient = material.uniforms.gradientMap;
    assert.ok(gradient);
    assert.ok(gradient.value instanceof Three.DataTexture);
    assert.equal(gradient.value.image.width, 3);
    materials.updateUniforms({ ...state.shader, mode: 'toon', celBands: 5 }, false);
    assert.equal(gradient.value.image.width, 5);
  } finally {
    materials.dispose();
    map.dispose();
    bump.dispose();
    environment.dispose();
  }
});

test('a superfície metálica preserva metalicidade no ORM', () => {
  const pixels = new Uint8ClampedArray([128, 128, 128, 255, 128, 128, 128, 255]);
  const { orm } = deriveSurfaceMaps(pixels, 2, 1, 0.36, 0.55, 0.92);
  assert.ok(orm[2]! > 220);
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
import {
  PS1_CHANNEL_MAX_LEVEL,
  PS1_DITHER_MATRIX_4X4,
  getPs1DitherOffset,
  quantizeChannelRgb555,
  quantizeRgbaImageBufferPs1,
} from '../src/core/ps1-quantize';
import { getPs1PixelRatio } from '../src/rendering/ps1-material';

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

test('quantização PS1 aplica matriz nocash 4x4 e 5 bits RGB555 determinísticos', () => {
  assert.equal(PS1_DITHER_MATRIX_4X4.length, 16);
  assert.equal(PS1_CHANNEL_MAX_LEVEL, 31);
  assert.equal(getPs1DitherOffset(0, 0), -4);
  assert.equal(getPs1DitherOffset(1, 0), 0);
  assert.equal(getPs1DitherOffset(2, 1), 3);
  assert.equal(getPs1DitherOffset(-4, -4), getPs1DitherOffset(0, 0));
  assert.equal(getPs1DitherOffset(5, 6), getPs1DitherOffset(1, 2));

  assert.equal(quantizeChannelRgb555(0, -4), 0);
  assert.equal(quantizeChannelRgb555(255, 3), 255);
  const distinctLevels = new Set<number>();
  for (let value = 0; value <= 255; value += 1) {
    distinctLevels.add(quantizeChannelRgb555(value, 0));
  }
  assert.equal(distinctLevels.size, 32);

  const rgba = new Uint8ClampedArray([
    120, 180, 64, 255,
    120, 180, 64, 128,
  ]);
  quantizeRgbaImageBufferPs1(rgba, 2, 1);
  assert.equal(rgba[3], 255);
  assert.equal(rgba[7], 128);
  assert.ok(rgba[0]! !== rgba[4]! || rgba[1]! !== rgba[5]! || rgba[2]! !== rgba[6]!);
});

test('Retro PS1 usa pipeline autêntico (GTE snap, UV afim, Gouraud, dither 4x4 e 240p)', () => {
  const definition = shaderDefinitions.retroPs1;
  assert.equal(definition.usesOutline, false);
  assert.equal(definition.lightingModel, 'stylized');
  assert.match(definition.vertexSource, /uSnapResolution/);
  assert.match(definition.vertexSource, /vAffineUv/);
  assert.match(definition.vertexSource, /vGouraudLight/);
  assert.match(definition.fragmentSource, /getPs1DitherOffset/);
  assert.match(definition.fragmentSource, /floor\(dithered8 \/ 8\.0\)/);
  assert.ok(getPs1PixelRatio(900) < 0.35);
  assert.ok(getPs1PixelRatio(900) > 0.2);

  const state = createInitialState();
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = { map, bump, getSurfaceMaps: () => ({ normalMap: map, roughnessMetalnessMap: bump }) };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair, stone: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair, metal: pair, soil: pair, foliage: pair,
    fungalCap: pair, fungalVelvet: pair, fungalWeathered: pair, fungalStem: pair, fungalGill: pair,
    fungalSpot: pair, fungalVeined: pair, fungalScaled: pair, fungalFibrous: pair, fungalMoss: pair,
  };
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: state.parameters,
    shader: { ...state.shader, mode: 'retroPs1' },
    viewport: state.viewport,
    textures,
    environment,
    precision: 'highp',
  });
  try {
    const material = materials.createMaterial('#d8cfc4', { textureKey: 'brick' });
    assert.ok(material instanceof Three.ShaderMaterial);
    assert.equal(material.toneMapped, false);
    assert.ok(material.uniforms.uSnapResolution);
    assert.equal(material.uniforms.uSnapResolution.value.x, 170);
    assert.equal(material.uniforms.uSnapResolution.value.y, 128);
    assert.equal(material.uniforms.uAffineStrength?.value, 0.84);
    assert.equal(material.uniforms.uNightEnabled?.value, 0);

    materials.updateUniforms({ ...state.shader, mode: 'retroPs1', sunAngle: 180 }, true);
    assert.equal(material.uniforms.uNightEnabled?.value, 1);

    materials.setPs1FogRange(22, 68);
    assert.equal(material.uniforms.uFogNear?.value, 22);
    assert.equal(material.uniforms.uFogFar?.value, 68);
  } finally {
    materials.dispose();
    map.dispose();
    bump.dispose();
    environment.dispose();
  }
});
