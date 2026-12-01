import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { disposeBuildingGeometry, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { isAssetMesh } from '../src/building/parts';
import { serializeWavefrontObject } from '../src/export/serialize';
import { serializeGlb } from '../src/export/glb';
import { copyPreset } from '../src/model/presets';
import { hiveDefaults, normalizeHive } from '../src/model/hive';
import type { HiveParameters } from '../src/model/hive';
import type { BuildingParameters } from '../src/model/parameters';
import { axialToWorld, hiveCellsConnected, hiveInradius, planHiveCells } from '../src/building/hive-layout';

function hiveParameters(overrides: Partial<HiveParameters> = {}): BuildingParameters {
  return { ...copyPreset('minimalLoft'), hive: { ...hiveDefaults, ...overrides } };
}

function withHive(parameters: BuildingParameters, inspect: (group: Three.Group) => void) {
  const material = new Three.MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(parameters, false, () => material);
  try {
    inspect(buildingGroup);
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
}

function assetNames(group: Three.Group): string[] {
  const names: string[] = [];
  group.traverse(object => {
    if (isAssetMesh(object)) names.push(object.name);
  });
  return names;
}

test('casa-colmeia: casca, aro, fundo, vidro frontal e fundação com orçamento de malha', () => {
  withHive(hiveParameters(), group => {
    const statistics = getBuildingStatistics(group);
    assert.ok(statistics.triangles > 500, `triângulos: ${statistics.triangles}`);
    assert.ok(statistics.parts > 20, `peças: ${statistics.parts}`);
    const names = assetNames(group);
    for (const prefix of ['HiveFoundation', 'HiveShell_', 'HiveRim_', 'HiveBack_', 'HiveGlass_']) {
      assert.ok(names.some(name => name.startsWith(prefix)), prefix);
    }
    assert.ok(names.includes('HiveDoor'), 'porta de entrada');
  });
});

test('casa-colmeia: a abertura hexagonal é frontal (+Z), não para cima', () => {
  withHive(hiveParameters(), group => {
    group.updateMatrixWorld(true);
    const glass = group.getObjectByName('HiveGlass_q0_r0');
    assert.ok(glass instanceof Three.Mesh, 'vidro da célula central');
    const box = new Three.Box3().setFromObject(glass);
    const spanX = box.max.x - box.min.x;
    const spanY = box.max.y - box.min.y;
    const spanZ = box.max.z - box.min.z;
    // Face hexagonal no plano XY (larga e alta), fina em Z => abertura para a frente.
    assert.ok(spanZ < 0.2, `vidro grosso em Z: ${spanZ}`);
    assert.ok(spanX > 1.5 && spanY > 1.5, `abertura pequena: ${spanX}x${spanY}`);
    assert.ok(spanX > spanZ * 5 && spanY > spanZ * 5, 'abertura não é frontal');
    // O vidro fica na frente da célula (z próximo de cellDepth), não no topo.
    assert.ok(box.min.z > hiveDefaults.cellDepth * 0.7, `vidro não está na frente: ${box.min.z}`);
  });
});

test('casa-colmeia: vidro toma a abertura inteira do hexágono', () => {
  withHive(hiveParameters(), group => {
    group.updateMatrixWorld(true);
    const glass = group.getObjectByName('HiveGlass_q0_r0');
    assert.ok(glass instanceof Three.Mesh);
    const box = new Three.Box3().setFromObject(glass);
    const glassRadius = hiveDefaults.cellRadius - hiveDefaults.rimThickness * 1.2;
    const expectedWidth = 2 * glassRadius;
    const expectedHeight = 2 * hiveInradius(glassRadius);
    assert.ok(Math.abs((box.max.x - box.min.x) - expectedWidth) < 0.1, 'vidro não cobre a largura da abertura');
    assert.ok(Math.abs((box.max.y - box.min.y) - expectedHeight) < 0.1, 'vidro não cobre a altura da abertura');
  });
});

test('casa-colmeia: fachada por célula responde às proporções de vidro e jardim', () => {
  const count = (overrides: Partial<HiveParameters>, prefix: string) => {
    let total = 0;
    withHive(hiveParameters(overrides), group => {
      total = assetNames(group).filter(name => name.startsWith(prefix)).length;
    });
    return total;
  };
  assert.equal(count({ glassRatio: 1, gardenRatio: 0 }, 'HiveGlass_'), hiveDefaults.cellCount, 'glassRatio=1 => todas vidro');
  assert.equal(count({ glassRatio: 0, gardenRatio: 0 }, 'HiveGlass_'), 1, 'só a entrada é vidro');
  assert.ok(count({ glassRatio: 0, gardenRatio: 1 }, 'HivePlant_') > 0, 'gardenRatio=1 => jardim');
  assert.ok(count({ glassRatio: 0, gardenRatio: 0 }, 'HiveSlat_') + count({ glassRatio: 0, gardenRatio: 0 }, 'HiveLouver_') + count({ glassRatio: 0, gardenRatio: 0 }, 'HiveSolid_') > 0, 'demais fachadas presentes');
});

test('casa-colmeia: base plana apoiada no solo e fundação', () => {
  withHive(hiveParameters(), group => {
    group.updateMatrixWorld(true);
    const foundation = group.getObjectByName('HiveFoundation');
    assert.ok(foundation instanceof Three.Mesh);
    const foundationTop = new Three.Box3().setFromObject(foundation).max.y;
    // Topo em +0.02 m embute a base da célula (sem face coplanar y=0 => sem flicker).
    assert.ok(Math.abs(foundationTop - 0.02) < 0.01, `topo da fundação: ${foundationTop}`);
    const cells = planHiveCells(hiveDefaults.variant, hiveDefaults.cellCount, hiveDefaults.seed);
    const world = axialToWorld(cells[0]!, hiveDefaults.cellRadius);
    const raycaster = new Three.Raycaster(new Three.Vector3(world.x, 3, hiveDefaults.cellDepth / 2), new Three.Vector3(0, -1, 0));
    const hits = raycaster.intersectObject(group, true);
    assert.ok(hits.some(hit => hit.object.name === 'HiveFoundation'), 'raycast não atinge fundação');
  });
});

test('casa-colmeia: cada variante gera cellCount células conectadas e geometria finita', () => {
  for (const variant of ['hexagonal', 'clustered', 'alveolar'] as const) {
    const cells = planHiveCells(variant, 7, 42);
    assert.equal(cells.length, 7, variant);
    assert.ok(hiveCellsConnected(cells), variant);
    withHive(hiveParameters({ variant }), group => {
      const backs = assetNames(group).filter(name => name.startsWith('HiveBack_'));
      assert.equal(backs.length, 7, variant);
      const statistics = getBuildingStatistics(group);
      assert.ok(Number.isFinite(statistics.triangles) && statistics.triangles > 0, variant);
    });
  }
});

test('casa-colmeia: LOD compact < standard < high em triângulos', () => {
  const counts: number[] = [];
  for (const detail of ['compact', 'standard', 'high'] as const) {
    withHive(hiveParameters({ detail, glassRatio: 0, gardenRatio: 0 }), group => {
      counts.push(getBuildingStatistics(group).triangles);
    });
  }
  assert.ok(counts[0]! < counts[1]! && counts[1]! < counts[2]!, JSON.stringify(counts));
});

test('casa-colmeia: mesma seed reproduz a malha; seeds diferentes variam', () => {
  const obj = (seed: number) => {
    let source = '';
    withHive(hiveParameters({ seed }), group => {
      source = serializeWavefrontObject(group, 'hiveHouse', new Date('2026-01-01T00:00:00Z'));
    });
    return source;
  };
  assert.equal(obj(42), obj(42));
  assert.notEqual(obj(42), obj(43));
});

test('casa-colmeia: normalizeHive limita valores fora dos ranges', () => {
  const normalized = normalizeHive({
    cellRadius: 99, cellCount: 999, cellDepth: 99, rimThickness: 99, wallThickness: 99,
    glassRatio: 9, gardenRatio: -1, seed: -5, variant: 'invalid' as never, detail: 'invalid' as never,
  });
  assert.equal(normalized.cellRadius, 6);
  assert.equal(normalized.cellCount, 20);
  assert.equal(normalized.cellDepth, 6);
  assert.equal(normalized.rimThickness, 0.5);
  assert.equal(normalized.wallThickness, 0.4);
  assert.equal(normalized.glassRatio, 1);
  assert.equal(normalized.gardenRatio, 0);
  assert.equal(normalized.seed, 0);
  assert.equal(normalized.variant, 'clustered');
  assert.equal(normalized.detail, 'standard');
});

test('casa-colmeia: porta de correr, varanda, recuo, escada e ligações respondem aos controles', () => {
  const names = (overrides: Partial<HiveParameters>) => {
    let result: string[] = [];
    withHive(hiveParameters(overrides), group => { result = assetNames(group); });
    return result;
  };
  const base = names({});
  assert.ok(base.includes('HiveDoorTrack'), 'trilho da porta de correr');
  assert.ok(base.some(name => name.startsWith('HiveStair_')), 'escada interna padrão');
  assert.ok(base.some(name => name.startsWith('HiveMezanino')), 'mezanino');
  assert.ok(base.some(name => name.startsWith('HiveJoint_')), 'placas de junção entre células');
  assert.ok(base.some(name => name.startsWith('HivePorch_')), 'varanda frontal pelo recuo do vidro');

  const noStair = names({ stairType: 'none', hasConnectors: false, glassRecess: 0, varandaDepth: 0 });
  assert.ok(!noStair.some(name => name.startsWith('HiveStair_')), 'stairType=none remove escada');
  assert.ok(!noStair.some(name => name.startsWith('HiveJoint_')), 'hasConnectors=false remove junções');
  assert.ok(!noStair.some(name => name.startsWith('HivePorch_')), 'glassRecess=0 remove varanda frontal');

  const varanda = names({ varandaDepth: 1.5 });
  assert.ok(varanda.some(name => name.startsWith('HiveVaranda_')), 'extensão de varanda');
  assert.ok(varanda.some(name => name.startsWith('HiveVarandaRail')), 'guarda-corpo da varanda');

  const spiral = names({ stairType: 'spiral' });
  assert.ok(spiral.some(name => name.startsWith('HiveStairPole_')), 'pólo da escada espiral');
});

test('casa-colmeia: fechamento lateral e terraços verdes respondem aos controles', () => {
  const names = (overrides: Partial<HiveParameters>) => {
    let result: string[] = [];
    withHive(hiveParameters(overrides), group => { result = assetNames(group); });
    return result;
  };
  const ventilated = names({ sideStyle: 'ventilated', hasGreenRoof: true });
  assert.ok(ventilated.some(name => name.startsWith('HiveSideSlat_')), 'ripado lateral real');
  assert.ok(ventilated.some(name => name.startsWith('HiveGreenRoof_')), 'terraço verde');
  assert.ok(ventilated.some(name => name.startsWith('HiveRoofPlant_')), 'plantas do terraço');

  const opaque = names({ sideStyle: 'opaque', hasGreenRoof: false });
  assert.ok(!opaque.some(name => name.startsWith('HiveSideSlat_')), 'opaque sem ripas');
  assert.ok(!opaque.some(name => name.startsWith('HiveGreenRoof_')), 'hasGreenRoof=false sem terraço');

  const windowed = names({ sideStyle: 'window' });
  assert.ok(windowed.some(name => name.startsWith('HiveSideWindow_')), 'lateral com janela');
});

test('casa-colmeia: interiores mobiliados por cômodo e toggle', () => {
  const names = (overrides: Partial<HiveParameters>) => {
    let result: string[] = [];
    withHive(hiveParameters(overrides), group => { result = assetNames(group); });
    return result;
  };
  const furnished = names({ hasFurniture: true });
  assert.ok(furnished.some(name => name.includes('_Sofa')), 'estar na entrada');
  assert.ok(furnished.some(name => name.includes('_Bed')), 'quarto nos níveis acima');
  assert.ok(furnished.some(name => name.includes('_Table')) || furnished.some(name => name.includes('_Desk')), 'jantar/escritório');
  const bare = names({ hasFurniture: false });
  assert.ok(!bare.some(name => name.startsWith('HiveFurniture_')), 'hasFurniture=false remove móveis');
});

test('casa-colmeia: varanda por nível/estilo, vegetação, escada externa e mezanino opcional', () => {
  const names = (overrides: Partial<HiveParameters>) => {
    let result: string[] = [];
    withHive(hiveParameters(overrides), group => { result = assetNames(group); });
    return result;
  };
  const base = names({ varandaDepth: 1.5 });
  assert.ok(base.some(name => name.startsWith('HiveVaranda_')), 'varanda');
  assert.ok(base.some(name => name.startsWith('HiveVine_')), 'rameiras');
  assert.ok(base.some(name => name.startsWith('HiveVarandaPot_')), 'vasos');

  const upper = names({ varandaDepth: 1.5, varandaLevel: 'upper' });
  assert.ok(upper.some(name => name.startsWith('HiveVaranda_')), 'varanda no mezanino');

  const balcony = names({ varandaDepth: 1.5, varandaStyle: 'balcony' });
  assert.ok(balcony.some(name => name.startsWith('HiveVarandaBaluster_')), 'gradil da sacada');
  const terrace = names({ varandaDepth: 1.5, varandaStyle: 'terrace' });
  assert.ok(terrace.some(name => name.startsWith('HiveVarandaGreen_')), 'terraço verde');
  const pergola = names({ varandaDepth: 1.5, varandaStyle: 'pergola' });
  assert.ok(pergola.some(name => name.startsWith('HivePergolaSlat_')), 'pergolado');

  const external = names({ varandaDepth: 1.5, hasExternalStair: true });
  assert.ok(external.some(name => name.startsWith('HiveExternalStair_')), 'escada externa');

  const single = names({ hasMezanino: false });
  assert.ok(!single.some(name => name.startsWith('HiveMezanino')), 'sem tábua divisória');
  assert.ok(!single.some(name => name.startsWith('HiveStair_')), 'sem escada interna em 1 andar');

  const noPlants = names({ varandaDepth: 1.5, hasVarandaPlants: false });
  assert.ok(!noPlants.some(name => name.startsWith('HiveVine_')), 'hasVarandaPlants=false remove rameiras');
});

test('casa-colmeia: achatar e alongar o hexágono escalam o grupo', () => {
  const material = new Three.MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(hiveParameters({ hexSquash: 0.7, hexStretch: 1.4 }), false, () => material);
  try {
    assert.ok(Math.abs(buildingGroup.scale.y - 0.7) < 1e-6, `squash: ${buildingGroup.scale.y}`);
    assert.ok(Math.abs(buildingGroup.scale.x - 1.4) < 1e-6, `stretch: ${buildingGroup.scale.x}`);
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});

test('casa-colmeia: faces coplanares deslocadas (anti-flicker)', () => {
  withHive(hiveParameters(), group => {
    group.updateMatrixWorld(true);
    const back = group.getObjectByName('HiveBack_q0_r0');
    assert.ok(back instanceof Three.Mesh);
    const backBox = new Three.Box3().setFromObject(back);
    assert.ok(backBox.min.z > 0.005, `fundo coplanar com casca: ${backBox.min.z}`);
    const rim = group.getObjectByName('HiveRim_q0_r0_F0');
    assert.ok(rim instanceof Three.Mesh);
    const rimBox = new Three.Box3().setFromObject(rim);
    assert.ok(rimBox.max.z > hiveDefaults.cellDepth + 0.005, `aro não saliente: ${rimBox.max.z}`);
  });
});

test('casa-colmeia: exporta GLB binário com malhas, nomes e triângulos (headless)', async () => {
  class NodeFileReader {
    result: ArrayBuffer | null = null;
    onloadend: (() => void) | null = null;
    async readAsArrayBuffer(blob: Blob) {
      this.result = await blob.arrayBuffer();
      this.onloadend?.();
    }
  }
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { FileReader: NodeFileReader } });
  const material = new Three.MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding(hiveParameters(), false, () => material);
  try {
    const buffer = await serializeGlb(buildingGroup);
    const bytes = Buffer.from(buffer);
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', 'magic GLB');
    const jsonLength = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength)) as {
      meshes: { primitives: { indices?: number; attributes: { POSITION: number } }[] }[];
      nodes: { name?: string; mesh?: number }[];
      accessors: { count: number }[];
    };
    assert.ok(gltf.meshes.length > 0, 'GLB sem malhas');
    const names = gltf.nodes.map(node => node.name ?? '');
    assert.ok(names.some(name => name.includes('HiveShell')), 'GLB sem casca');
    assert.ok(names.some(name => name.includes('HiveGlass')), 'GLB sem vidro');
    const meshTriangles = gltf.meshes.map(mesh => mesh.primitives.reduce((sum, primitive) =>
      sum + gltf.accessors[primitive.indices ?? primitive.attributes.POSITION]!.count / 3, 0));
    const triangles = gltf.nodes.reduce((total, node) =>
      node.mesh !== undefined ? total + (meshTriangles[node.mesh] ?? 0) : total, 0);
    assert.ok(triangles > 500, `GLB com poucos triângulos: ${triangles}`);
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete (globalThis as { window?: unknown }).window;
  }
});
