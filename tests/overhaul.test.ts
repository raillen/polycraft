import assert from 'node:assert/strict';
import test from 'node:test';
import * as Three from 'three';
import { collectArticulations } from '../src/building/articulation';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { createAgentStudio } from '../src/core/agent-api';
import { diagnoseModel } from '../src/core/export-diagnostics';
import { validateGeometryGroup } from '../src/core/validation';
import { sanitizeCustomMaterials } from '../src/model/custom-materials';
import { copyPreset } from '../src/model/presets';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';
import { createMaterialSet } from '../src/rendering/materials';
import { shaderDefinitions } from '../src/rendering/shaders';
import type { ProceduralTextures } from '../src/rendering/textures';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const defaultStudio = createInitialState('modernHouse');
const defaultShaderSettings = defaultStudio.shader;
const defaultViewportSettings = defaultStudio.viewport;

function createStubTextures(): { textures: ProceduralTextures; dispose: () => void } {
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const bump = new Three.CanvasTexture({} as HTMLCanvasElement);
  const normalMap = new Three.CanvasTexture({} as HTMLCanvasElement);
  const roughnessMetalnessMap = new Three.CanvasTexture({} as HTMLCanvasElement);
  const pair = {
    map,
    bump,
    getSurfaceMaps: () => ({ normalMap, roughnessMetalnessMap }),
  };
  const textures: ProceduralTextures = {
    none: pair, stucco: pair, brick: pair, concrete: pair, wood: pair, stone: pair,
    roof: pair, pavement: pair, grass: pair, solar: pair, metal: pair, soil: pair, foliage: pair,
    fungalCap: pair, fungalVelvet: pair, fungalWeathered: pair, fungalStem: pair, fungalGill: pair,
    fungalSpot: pair, fungalVeined: pair, fungalScaled: pair, fungalFibrous: pair, fungalMoss: pair,
  };
  return {
    textures,
    dispose() {
      map.dispose();
      bump.dispose();
      normalMap.dispose();
      roughnessMetalnessMap.dispose();
    },
  };
}

test('new modular doors, windows, blinds, shutters, railings, annexes and moldings generate valid articulated geometry', () => {
  const doorTypes = ['french', 'paneled', 'dutch', 'industrial'] as const;
  const windowTypes = ['casement', 'sash', 'industrial'] as const;
  const railingTypes = ['wood', 'ornate', 'cable'] as const;
  const annexUses = ['sunroom', 'carport'] as const;

  for (const doorType of doorTypes) {
    const params = copyPreset('modernHouse');
    params.doorType = doorType;
    params.architecture = {
      ...params.architecture,
      entranceOpenState: 'ajar',
      entranceSwing: 'outward',
    };
    const built = generateBuilding(params, false, () => new Three.MeshBasicMaterial());
    try {
      const report = validateGeometryGroup(built.buildingGroup);
      assert.equal(report.valid, true, `doorType=${doorType} should produce valid geometry`);
      const articulations = collectArticulations(built.buildingGroup);
      assert.ok(
        articulations.some((item) => item.element === 'door' && item.state === 'ajar'),
        `doorType=${doorType} should expose ajar door articulation`,
      );
    } finally {
      disposeBuildingGeometry(built.buildingGroup, built.smokeGroup);
    }
  }

  for (const windowType of windowTypes) {
    const params = copyPreset('cartoonTownhouse');
    params.windowType = windowType;
    params.architecture = {
      ...params.architecture,
      windowOpenState: 'open',
      shutters: 'ajar',
      shutterStyle: 'bifold',
      blinds: 'half',
      blindsStyle: 'venetian',
      hasWindowMoldings: true,
      hasWallLanterns: true,
    };
    const built = generateBuilding(params, false, () => new Three.MeshBasicMaterial());
    try {
      const report = validateGeometryGroup(built.buildingGroup);
      assert.equal(report.valid, true, `windowType=${windowType} should produce valid geometry`);
      const articulations = collectArticulations(built.buildingGroup);
      assert.ok(articulations.some((item) => item.element === 'window'));
      assert.ok(articulations.some((item) => item.element === 'shutter' && item.state === 'ajar'));
      assert.ok(articulations.some((item) => item.element === 'blinds'));
    } finally {
      disposeBuildingGeometry(built.buildingGroup, built.smokeGroup);
    }
  }

  for (const railingType of railingTypes) {
    const params = copyPreset('modernHouse');
    params.balconyType = 'wrap';
    params.railingType = railingType;
    params.architecture = {
      ...params.architecture,
      balconyDoors: 'ajar',
      hasBalconyPlanters: true,
    };
    const built = generateBuilding(params, false, () => new Three.MeshBasicMaterial());
    try {
      const report = validateGeometryGroup(built.buildingGroup);
      assert.equal(report.valid, true, `railingType=${railingType} should produce valid geometry`);
      const articulations = collectArticulations(built.buildingGroup);
      assert.ok(articulations.some((item) => item.element === 'balconyDoor' && item.state === 'ajar'));
    } finally {
      disposeBuildingGeometry(built.buildingGroup, built.smokeGroup);
    }
  }

  for (const annexUse of annexUses) {
    const params = copyPreset('modernHouse');
    params.architecture = {
      ...params.architecture,
      annexSide: 'right',
      annexUse,
      hasAnnexTerrace: true,
    };
    const built = generateBuilding(params, false, () => new Three.MeshBasicMaterial());
    try {
      const report = validateGeometryGroup(built.buildingGroup);
      assert.equal(report.valid, true, `annexUse=${annexUse} should produce valid geometry`);
    } finally {
      disposeBuildingGeometry(built.buildingGroup, built.smokeGroup);
    }
  }
});

test('retroPs1 shader mode builds valid ShaderMaterial and round-trips through recipe serialization', () => {
  assert.ok(shaderDefinitions.retroPs1);
  assert.equal(shaderDefinitions.retroPs1.lightingModel, 'stylized');
  assert.equal(shaderDefinitions.retroPs1.receivesShadows, false);

  const params = copyPreset('modernHouse');
  const shader = { ...defaultShaderSettings, mode: 'retroPs1' as const };
  const serialized = serializeRecipeDocument(params, shader, { name: 'PS1 Test', basePreset: 'modernHouse', seed: null });
  const parsed = parseStudioDocument(serialized);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.shader.mode, 'retroPs1');
  }

  const stub = createStubTextures();
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: params,
    shader,
    viewport: defaultViewportSettings,
    textures: stub.textures,
    environment,
    precision: 'highp',
  });
  try {
    const wall = materials.createMaterial('#dde5ea', { textureKey: 'stucco', slot: 'wall' });
    assert.ok(wall instanceof Three.ShaderMaterial);
    assert.ok(wall.uniforms.uMaterialColor);
    assert.ok(wall.vertexShader.includes('uSnapResolution'));
    assert.ok(wall.fragmentShader.includes('getPs1DitherOffset'));
  } finally {
    materials.dispose();
    environment.dispose();
    stub.dispose();
  }
});

test('customMaterials sanitize, round-trip in recipes, and override PBR material properties', () => {
  const cleaned = sanitizeCustomMaterials({
    wall: {
      name: 'Brick Custom',
      color: '#B5483A',
      roughness: 0.42,
      metalness: 0.15,
      repeatX: 2.5,
      repeatY: 2.5,
      normalScale: 1.2,
      mapDataUrl: TINY_PNG_DATA_URL,
    },
    invalidSlot: { color: '#ff0000' },
  });
  assert.ok(cleaned?.wall);
  assert.equal(cleaned.wall.color, '#b5483a');
  assert.equal(cleaned.wall.roughness, 0.42);
  assert.equal(cleaned.wall.mapDataUrl, TINY_PNG_DATA_URL);
  assert.equal('invalidSlot' in cleaned, false);

  const params = copyPreset('modernHouse');
  params.customMaterials = cleaned;
  const serialized = serializeRecipeDocument(params, defaultShaderSettings, { name: 'Custom Mat', basePreset: 'modernHouse', seed: null });
  const parsed = parseStudioDocument(serialized);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.params.customMaterials?.wall?.color, '#b5483a');
    assert.equal(parsed.data.params.customMaterials?.wall?.mapDataUrl, TINY_PNG_DATA_URL);
  }

  const stub = createStubTextures();
  const environment = new Three.CubeTexture();
  const materials = createMaterialSet({
    parameters: params,
    shader: defaultShaderSettings,
    viewport: defaultViewportSettings,
    textures: stub.textures,
    environment,
    precision: 'highp',
  });
  try {
    const wall = materials.createMaterial('#ffffff', {
      roughness: 0.9,
      metalness: 0,
      textureKey: 'stucco',
      slot: 'wall',
    });
    assert.ok(wall instanceof Three.MeshStandardMaterial);
    assert.equal(`#${wall.color.getHexString()}`, '#b5483a');
    assert.equal(wall.roughness, 0.42);
    assert.equal(wall.metalness, 0.15);
  } finally {
    materials.dispose();
    environment.dispose();
    stub.dispose();
  }
});

test('diagnoseModel reports clean status on valid preset and flags NaN, degenerate triangles, and open edges', () => {
  const params = copyPreset('modernHouse');
  const built = generateBuilding(params, false, () => new Three.MeshBasicMaterial());
  try {
    const cleanReport = diagnoseModel(built.buildingGroup, { includeObjMetrics: true, presetName: 'modernHouse' });
    assert.equal(cleanReport.status, 'ok');
    assert.ok(cleanReport.metrics.triangles > 100);
    assert.ok(cleanReport.metrics.objBytes > 500);
    assert.ok(cleanReport.metrics.glbBytes > 1024);
  } finally {
    disposeBuildingGeometry(built.buildingGroup, built.smokeGroup);
  }

  // Inject degenerate triangle and open plane
  const brokenGroup = new Three.Group();
  const degenerateGeometry = new Three.BufferGeometry();
  degenerateGeometry.setAttribute(
    'position',
    new Three.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 1, 0, 0], 3),
  );
  degenerateGeometry.setAttribute('uv', new Three.Float32BufferAttribute([0, 0, 0, 0, 1, 0], 2));
  const degenerateMesh = new Three.Mesh(degenerateGeometry, new Three.MeshBasicMaterial());
  degenerateMesh.name = 'BrokenDegenerate';
  brokenGroup.add(degenerateMesh);

  const openPanel = new Three.Mesh(new Three.PlaneGeometry(1, 1), new Three.MeshBasicMaterial());
  openPanel.name = 'OpenWallPanel';
  brokenGroup.add(openPanel);

  const warningReport = diagnoseModel(brokenGroup);
  assert.equal(warningReport.status, 'warning');
  assert.ok(warningReport.findings.some((item) => item.code === 'geometry.degenerate-triangles'));
  assert.ok(warningReport.findings.some((item) => item.code === 'geometry.open-edges'));

  // Inject NaN vertex
  const nanGeometry = new Three.BufferGeometry();
  nanGeometry.setAttribute(
    'position',
    new Three.Float32BufferAttribute([Number.NaN, 0, 0, 1, 0, 0, 0, 1, 0], 3),
  );
  const nanMesh = new Three.Mesh(nanGeometry, new Three.MeshBasicMaterial());
  nanMesh.name = 'BrokenNaN';
  brokenGroup.add(nanMesh);

  const errorReport = diagnoseModel(brokenGroup);
  assert.equal(errorReport.status, 'error');
  assert.ok(errorReport.findings.some((item) => item.code === 'geometry.non-finite-position'));
});

test('agent-api exposes shader.set, articulation.list/set, materials.custom.*, export.diagnose, and viewport.screenshot', () => {
  const studio = createAgentStudio('modernHouse');

  const shaderResult = studio.runCommand('shader.set', { shader: { mode: 'retroPs1' } });
  assert.equal(shaderResult.ok, true);
  assert.equal((shaderResult.result as { mode: string }).mode, 'retroPs1');

  const invalidShader = studio.runCommand('shader.set', { shader: { mode: 'nonexistent' } });
  assert.equal(invalidShader.ok, false);

  const artSet = studio.runCommand('articulation.set', { element: 'door', state: 'open' });
  assert.equal(artSet.ok, true);
  const artList = studio.runCommand('articulation.list');
  assert.equal(artList.ok, true);
  assert.ok(
    (artList.result as { element: string; state: string }[]).some(
      (entry) => entry.element === 'door' && entry.state === 'open',
    ),
  );

  const artInvalid = studio.runCommand('articulation.set', { element: 'roof', state: 'open' });
  assert.equal(artInvalid.ok, false);

  const customSet = studio.runCommand('materials.custom.set', {
    slot: 'wall',
    override: { color: '#336699', roughness: 0.55 },
  });
  assert.equal(customSet.ok, true);
  const customList = studio.runCommand('materials.custom.list');
  assert.equal(customList.ok, true);
  assert.equal((customList.result as { wall?: { color?: string } }).wall?.color, '#336699');

  const customClear = studio.runCommand('materials.custom.clear', { slot: 'wall' });
  assert.equal(customClear.ok, true);
  assert.deepEqual(customClear.result, {});

  const diag = studio.runCommand('export.diagnose', { includeObj: true });
  assert.equal(diag.ok, true);
  assert.equal((diag.result as { status: string }).status, 'ok');

  const screenshot = studio.runCommand('viewport.screenshot', { format: 'png' });
  assert.equal(screenshot.ok, true);
});
