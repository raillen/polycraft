import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { bakeTriplanarMaterials } from '../src/rendering/triplanar-bake';
import { configureTriplanarMaterial, triplanarTextureScale } from '../src/rendering/triplanar-material';
import type { RealisticTextureSet } from '../src/rendering/realistic-textures';

function createPixelTexture(red: number, green: number, blue: number, alpha = 255) {
  const texture = new Three.DataTexture(new Uint8Array([red, green, blue, alpha]), 1, 1, Three.RGBAFormat);
  texture.needsUpdate = true;
  return texture as unknown as Three.CanvasTexture;
}

function createTextureSet(): RealisticTextureSet {
  return {
    map: createPixelTexture(220, 180, 140),
    normal: createPixelTexture(128, 128, 255),
    orm: createPixelTexture(200, 80, 220),
    height: createPixelTexture(128, 128, 128),
  };
}

function createConfiguredMaterial(
  textures: RealisticTextureSet,
  strength = 0.5,
  bumpScale = 0.02,
  roughness = 0.4,
  metalness = 0.2,
) {
  const material = new Three.MeshStandardMaterial({ color: '#c08050', roughness, metalness, vertexColors: true });
  material.userData.weathering = { seed: 42, intensity: 0.6 };
  return configureTriplanarMaterial(material, textures, strength, bumpScale);
}

function getAttribute(geometry: Three.BufferGeometry, name: string) {
  const attribute = geometry.getAttribute(name);
  assert.ok(attribute, name);
  return attribute;
}

function attributeValues(geometry: Three.BufferGeometry, name: string) {
  return Array.from(getAttribute(geometry, name).array);
}

function assertCoordinatesClose(actual: ArrayLike<number>, expected: readonly number[]) {
  assert.equal(actual.length, expected.length);
  for (let index = 0; index < expected.length; index++) {
    assert.ok(Math.abs(actual[index]! - expected[index]!) < 1e-5, `coordenada ${index}`);
  }
}

function disposeTextures(textures: RealisticTextureSet) {
  for (const texture of [textures.map, textures.normal, textures.orm, textures.height]) texture.dispose();
}

function createThreeFaceGeometry() {
  const geometry = new Three.BufferGeometry();
  geometry.setAttribute('position', new Three.Float32BufferAttribute([
    2, 0, 0, 2, 1, 0, 2, 0, 1,
    3, 0, 0, 0, 2, 0, 0, 2, 1,
    0, 0, 2, 1, 0, 2, 0, 1, 2,
  ], 3));
  geometry.setAttribute('normal', new Three.Float32BufferAttribute([
    1, 0, 0, 1, 0, 0, 1, 0, 0,
    0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, 0, 1, 0, 0, 1, 0, 0, 1,
  ], 3));
  geometry.setAttribute('color', new Three.Float32BufferAttribute([
    1, 0, 0, 0, 1, 0, 0, 0, 1,
    0.5, 0.5, 0, 0, 0.5, 0.5, 0.5, 0, 0.5,
    0.25, 0.75, 1, 1, 0.25, 0.75, 0.75, 1, 0.25,
  ], 3));
  geometry.setAttribute('uv', new Three.Float32BufferAttribute(Array.from({ length: 9 }, () => 9), 2));
  geometry.addGroup(0, 3, 0);
  geometry.addGroup(3, 3, 1);
  geometry.addGroup(6, 3, 2);
  return geometry;
}

function createSharedCubeGeometry() {
  const geometry = new Three.BufferGeometry();
  geometry.setAttribute('position', new Three.Float32BufferAttribute([
    -1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1,
    -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1,
  ], 3));
  const positions = getAttribute(geometry, 'position');
  const normals = new Float32Array(positions.count * 3);
  const colors = new Float32Array(positions.count * 3);
  for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex++) {
    const normal = new Three.Vector3(positions.getX(vertexIndex), positions.getY(vertexIndex), positions.getZ(vertexIndex)).normalize();
    normals.set([normal.x, normal.y, normal.z], vertexIndex * 3);
    colors.set([vertexIndex / 7, 1 - vertexIndex / 7, 0.5], vertexIndex * 3);
  }
  geometry.setAttribute('normal', new Three.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Three.BufferAttribute(colors, 3));
  geometry.setIndex([
    0, 1, 4, 1, 5, 4,
    3, 6, 2, 3, 7, 6,
    4, 5, 6, 4, 6, 7,
    1, 0, 3, 1, 3, 2,
    1, 2, 5, 1, 6, 5,
    0, 4, 7, 0, 7, 3,
  ]);
  geometry.addGroup(0, 18, 0);
  geometry.addGroup(18, 18, 1);
  return geometry;
}

function readVertex(attribute: Three.BufferAttribute | Three.InterleavedBufferAttribute, vertexIndex: number) {
  return [attribute.getX(vertexIndex), attribute.getY(vertexIndex), attribute.getZ(vertexIndex)];
}

test('configureTriplanarMaterial registra texturas e fatores para o bake', () => {
  const textures = createTextureSet();
  const material = new Three.MeshStandardMaterial({ roughness: 0.42, metalness: 0.17 });
  try {
    configureTriplanarMaterial(material, textures, 1.8, 0.08);
    const data = material.userData.triplanar as unknown as Record<string, unknown>;
    assert.equal(data.strength, 1);
    assert.equal(data.bumpScale, 0.08);
    assert.equal(data.baseRoughness, 0.42);
    assert.equal(data.baseMetalness, 0.17);
    assert.equal(data.textures, textures);
    assert.equal(material.normalScale.x, 1.5);
  } finally {
    material.dispose();
    disposeTextures(textures);
  }
});

test('o bake projeta faces em coordenadas mundiais e preserva geometria e arrays', () => {
  const textures = createTextureSet();
  const triplanar = createConfiguredMaterial(textures);
  const facade = new Three.MeshStandardMaterial({ map: textures.map, vertexColors: true });
  facade.userData.facadeBaked = true;
  const glass = new Three.MeshPhysicalMaterial({ transparent: true, opacity: 0.35 });
  const geometry = createThreeFaceGeometry();
  const originalUv = attributeValues(geometry, 'uv');
  const originalPositions = attributeValues(geometry, 'position');
  const originalNormals = attributeValues(geometry, 'normal');
  const originalColors = attributeValues(geometry, 'color');
  const originalGroups = geometry.groups.map(group => ({ ...group }));
  const group = new Three.Group();
  group.position.set(3, 4, 5);
  const materialArray = [triplanar, facade, glass];
  const mesh = new Three.Mesh(geometry, materialArray);
  mesh.position.set(10, 0, 0);
  group.add(mesh);
  const result = bakeTriplanarMaterials(group);
  try {
    assert.equal(result.meshCount, 1);
    assert.equal(result.materialCount, 1);
    assert.ok(Array.isArray(mesh.material));
    assert.strictEqual(mesh.material, materialArray);
    assert.equal(mesh.material.length, 3);
    assert.strictEqual(mesh.material[1], facade);
    assert.strictEqual(mesh.material[2], glass);
    const baked = mesh.material[0];
    assert.ok(baked instanceof Three.MeshStandardMaterial);
    assert.notStrictEqual(baked, triplanar);
    assert.strictEqual(baked.map, textures.map);
    assert.strictEqual(baked.normalMap, textures.normal);
    assert.ok(baked.roughnessMap instanceof Three.DataTexture);
    assert.notStrictEqual(baked.roughnessMap, textures.orm);
    assert.strictEqual(baked.metalnessMap, baked.roughnessMap);
    assert.strictEqual(baked.aoMap, baked.roughnessMap);
    assert.equal(baked.aoMapIntensity, 1);
    assert.equal(baked.normalScale.x, 0.25);
    assert.equal(baked.roughness, 1);
    assert.equal(baked.metalness, 1);
    assert.deepEqual(Array.from(baked.roughnessMap.image.data), [228, 91, 136, 255]);
    assert.equal(baked.bumpMap, null);
    assert.notStrictEqual(baked.onBeforeCompile, triplanar.onBeforeCompile);
    assert.equal(baked.userData.triplanar, undefined);
    assert.deepEqual(baked.userData.weathering, { seed: 42, intensity: 0.6 });

    assert.notStrictEqual(mesh.geometry, geometry);
    assert.equal(mesh.geometry.index, null);
    assert.deepEqual(attributeValues(mesh.geometry, 'position'), originalPositions);
    assert.deepEqual(attributeValues(mesh.geometry, 'normal'), originalNormals);
    assert.deepEqual(attributeValues(mesh.geometry, 'color'), originalColors);
    assert.deepEqual(mesh.geometry.groups, originalGroups);
    assert.deepEqual(attributeValues(geometry, 'uv'), originalUv);
    assertCoordinatesClose(getAttribute(mesh.geometry, 'uv').array, [
      5 * triplanarTextureScale, 4 * triplanarTextureScale,
      5 * triplanarTextureScale, 5 * triplanarTextureScale,
      6 * triplanarTextureScale, 4 * triplanarTextureScale,
      16 * triplanarTextureScale, 5 * triplanarTextureScale,
      13 * triplanarTextureScale, 5 * triplanarTextureScale,
      13 * triplanarTextureScale, 6 * triplanarTextureScale,
      13 * triplanarTextureScale, 4 * triplanarTextureScale,
      14 * triplanarTextureScale, 4 * triplanarTextureScale,
      13 * triplanarTextureScale, 5 * triplanarTextureScale,
    ]);
    const uv = getAttribute(mesh.geometry, 'uv');
    const uv2 = getAttribute(mesh.geometry, 'uv2');
    assert.notStrictEqual(uv, uv2);
    assert.deepEqual(Array.from(uv2.array), Array.from(uv.array));
    let bakedOrmDisposals = 0;
    baked.roughnessMap?.addEventListener('dispose', () => bakedOrmDisposals++);
    result.dispose();
    assert.equal(bakedOrmDisposals, 1);
  } finally {
    result.dispose();
    triplanar.dispose();
    facade.dispose();
    glass.dispose();
    geometry.dispose();
    disposeTextures(textures);
  }
});

test('vértices compartilhados são divididos apenas nas junções de projeção', () => {
  const textures = createTextureSet();
  const triplanar = createConfiguredMaterial(textures, 1, 0.04);
  const geometry = createSharedCubeGeometry();
  const originalIndex = Array.from(geometry.index!.array);
  const originalPositions = attributeValues(geometry, 'position');
  const originalNormals = attributeValues(geometry, 'normal');
  const originalColors = attributeValues(geometry, 'color');
  const originalGroups = geometry.groups.map(group => ({ ...group }));
  const group = new Three.Group();
  const mesh = new Three.Mesh(geometry, [triplanar, triplanar]);
  mesh.position.set(2, 3, 4);
  group.add(mesh);
  group.updateWorldMatrix(true, true);
  const result = bakeTriplanarMaterials(group);
  try {
    assert.ok(Array.isArray(mesh.material));
    assert.strictEqual(mesh.material[0], mesh.material[1]);
    assert.equal(result.materialCount, 1);
    assert.equal(getAttribute(mesh.geometry, 'position').count, 24);
    assert.equal(mesh.geometry.index!.count, originalIndex.length);
    assert.notDeepEqual(Array.from(mesh.geometry.index!.array), originalIndex);
    assert.deepEqual(mesh.geometry.groups, originalGroups);
    assert.deepEqual(attributeValues(geometry, 'position'), originalPositions);
    assert.deepEqual(attributeValues(geometry, 'normal'), originalNormals);
    assert.deepEqual(attributeValues(geometry, 'color'), originalColors);

    const sourcePositions = getAttribute(geometry, 'position');
    const sourceNormals = getAttribute(geometry, 'normal');
    const sourceColors = getAttribute(geometry, 'color');
    const bakedPositions = getAttribute(mesh.geometry, 'position');
    const bakedNormals = getAttribute(mesh.geometry, 'normal');
    const bakedColors = getAttribute(mesh.geometry, 'color');
    const bakedUv = getAttribute(mesh.geometry, 'uv');
    const bakedIndices = mesh.geometry.index!;
    for (let cornerIndex = 0; cornerIndex < originalIndex.length; cornerIndex += 3) {
      const sourceCorners = originalIndex.slice(cornerIndex, cornerIndex + 3);
      const bakedCorners = [0, 1, 2].map(offset => bakedIndices.getX(cornerIndex + offset));
      const worldCorners = sourceCorners.map(sourceIndex => new Three.Vector3(
        sourcePositions.getX(sourceIndex!),
        sourcePositions.getY(sourceIndex!),
        sourcePositions.getZ(sourceIndex!),
      ).applyMatrix4(mesh.matrixWorld));
      const firstEdge = worldCorners[1]!.clone().sub(worldCorners[0]!);
      const secondEdge = worldCorners[2]!.clone().sub(worldCorners[0]!);
      const faceNormal = firstEdge.cross(secondEdge).normalize();
      for (let offset = 0; offset < 3; offset++) {
        const sourceIndex = sourceCorners[offset]!;
        const bakedIndex = bakedCorners[offset]!;
        assert.deepEqual(readVertex(bakedPositions, bakedIndex), readVertex(sourcePositions, sourceIndex));
        assert.deepEqual(readVertex(bakedNormals, bakedIndex), readVertex(sourceNormals, sourceIndex));
        assert.deepEqual(readVertex(bakedColors, bakedIndex), readVertex(sourceColors, sourceIndex));
        const world = worldCorners[offset]!;
        const expected = Math.abs(faceNormal.x) >= Math.abs(faceNormal.y) && Math.abs(faceNormal.x) >= Math.abs(faceNormal.z)
          ? [world.z, world.y]
          : Math.abs(faceNormal.y) >= Math.abs(faceNormal.z)
            ? [world.x, world.z]
            : [world.x, world.y];
        assertCoordinatesClose([
          bakedUv.getX(bakedIndex) / triplanarTextureScale,
          bakedUv.getY(bakedIndex) / triplanarTextureScale,
        ], expected);
      }
    }
  } finally {
    result.dispose();
    triplanar.dispose();
    geometry.dispose();
    disposeTextures(textures);
  }
});

test('índices já separados por face permanecem intactos', () => {
  const textures = createTextureSet();
  const triplanar = createConfiguredMaterial(textures, 1, 0.04);
  const geometry = new Three.BoxGeometry(2, 3, 4);
  const colors = new Float32Array(getAttribute(geometry, 'position').count * 3).fill(0.75);
  geometry.setAttribute('color', new Three.BufferAttribute(colors, 3));
  const originalIndex = Array.from(geometry.index!.array);
  const originalPositions = attributeValues(geometry, 'position');
  const originalNormals = attributeValues(geometry, 'normal');
  const originalGroups = geometry.groups.map(group => ({ ...group }));
  const group = new Three.Group();
  const mesh = new Three.Mesh(geometry, triplanar);
  group.add(mesh);
  const result = bakeTriplanarMaterials(group);
  try {
    assert.deepEqual(Array.from(mesh.geometry.index!.array), originalIndex);
    assert.deepEqual(attributeValues(mesh.geometry, 'position'), originalPositions);
    assert.deepEqual(attributeValues(mesh.geometry, 'normal'), originalNormals);
    assert.deepEqual(attributeValues(mesh.geometry, 'color'), Array.from(colors));
    assert.deepEqual(mesh.geometry.groups, originalGroups);
  } finally {
    result.dispose();
    triplanar.dispose();
    geometry.dispose();
    disposeTextures(textures);
  }
});

test('o bake usa o normal mundial após rotação e escala', () => {
  const textures = createTextureSet();
  const triplanar = createConfiguredMaterial(textures, 1, 0.04);
  const geometry = new Three.PlaneGeometry(2, 2);
  const group = new Three.Group();
  const mesh = new Three.Mesh(geometry, triplanar);
  mesh.rotation.y = Math.PI / 2;
  mesh.scale.set(2, 3, 1);
  mesh.position.set(4, 5, 6);
  group.add(mesh);
  const result = bakeTriplanarMaterials(group);
  try {
    const positions = getAttribute(geometry, 'position');
    const uv = getAttribute(mesh.geometry, 'uv');
    for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex++) {
      const world = new Three.Vector3(
        positions.getX(vertexIndex),
        positions.getY(vertexIndex),
        positions.getZ(vertexIndex),
      ).applyMatrix4(mesh.matrixWorld);
      assertCoordinatesClose([uv.getX(vertexIndex), uv.getY(vertexIndex)], [
        world.z * triplanarTextureScale,
        world.y * triplanarTextureScale,
      ]);
    }
  } finally {
    result.dispose();
    triplanar.dispose();
    geometry.dispose();
    disposeTextures(textures);
  }
});

test('o cache reúne materiais por origem e dispose não libera recursos do viewport', () => {
  const firstTextures = createTextureSet();
  const secondTextures = createTextureSet();
  const firstSource = createConfiguredMaterial(firstTextures, 1, 0.04);
  const secondSource = createConfiguredMaterial(secondTextures, 1, 0.04);
  const facade = new Three.MeshStandardMaterial();
  const glass = new Three.MeshPhysicalMaterial({});
  const sharedGeometry = new Three.PlaneGeometry(1, 1);
  const otherGeometry = new Three.PlaneGeometry(1, 1);
  const firstMesh = new Three.Mesh(sharedGeometry, firstSource);
  const arrayMesh = new Three.Mesh(sharedGeometry, [firstSource, facade, glass]);
  const otherMesh = new Three.Mesh(otherGeometry, secondSource);
  const untouchedMesh = new Three.Mesh(sharedGeometry, facade);
  const group = new Three.Group();
  group.add(firstMesh, arrayMesh, otherMesh, untouchedMesh);

  let sourceMaterialDisposals = 0;
  let sourceTextureDisposals = 0;
  let facadeDisposals = 0;
  let glassDisposals = 0;
  let sharedSourceGeometryDisposals = 0;
  let otherSourceGeometryDisposals = 0;
  firstSource.addEventListener('dispose', () => sourceMaterialDisposals++);
  secondSource.addEventListener('dispose', () => sourceMaterialDisposals++);
  firstTextures.map.addEventListener('dispose', () => sourceTextureDisposals++);
  firstTextures.orm.addEventListener('dispose', () => sourceTextureDisposals++);
  facade.addEventListener('dispose', () => facadeDisposals++);
  glass.addEventListener('dispose', () => glassDisposals++);
  sharedGeometry.addEventListener('dispose', () => sharedSourceGeometryDisposals++);
  otherGeometry.addEventListener('dispose', () => otherSourceGeometryDisposals++);

  const result = bakeTriplanarMaterials(group);
  try {
    assert.equal(result.meshCount, 3);
    assert.equal(result.materialCount, 2);
    const firstBaked = firstMesh.material;
    const secondBaked = otherMesh.material;
    assert.ok(firstBaked instanceof Three.MeshStandardMaterial);
    assert.ok(secondBaked instanceof Three.MeshStandardMaterial);
    assert.notStrictEqual(firstBaked, secondBaked);
    assert.ok(Array.isArray(arrayMesh.material));
    assert.strictEqual(arrayMesh.material[0], firstBaked);
    assert.strictEqual(arrayMesh.material[1], facade);
    assert.strictEqual(arrayMesh.material[2], glass);
    assert.strictEqual(untouchedMesh.geometry, sharedGeometry);
    assert.strictEqual(untouchedMesh.material, facade);
    assert.equal(firstBaked.roughness, 1);
    assert.equal(firstBaked.metalness, 1);
    assert.equal(firstBaked.normalScale.x, 1);
    assert.strictEqual(firstBaked.roughnessMap, firstTextures.orm);
    assert.strictEqual(firstBaked.aoMap, firstTextures.orm);

    const firstBakedDisposals = { count: 0 };
    const secondBakedDisposals = { count: 0 };
    const firstGeometryDisposals = { count: 0 };
    const secondGeometryDisposals = { count: 0 };
    const thirdGeometryDisposals = { count: 0 };
    firstBaked.addEventListener('dispose', () => firstBakedDisposals.count++);
    secondBaked.addEventListener('dispose', () => secondBakedDisposals.count++);
    firstMesh.geometry.addEventListener('dispose', () => firstGeometryDisposals.count++);
    arrayMesh.geometry.addEventListener('dispose', () => secondGeometryDisposals.count++);
    otherMesh.geometry.addEventListener('dispose', () => thirdGeometryDisposals.count++);

    result.dispose();
    result.dispose();
    assert.equal(firstBakedDisposals.count, 1);
    assert.equal(secondBakedDisposals.count, 1);
    assert.equal(firstGeometryDisposals.count, 1);
    assert.equal(secondGeometryDisposals.count, 1);
    assert.equal(thirdGeometryDisposals.count, 1);
    assert.equal(otherSourceGeometryDisposals, 1);
    assert.equal(sharedSourceGeometryDisposals, 0);
    assert.equal(sourceMaterialDisposals, 0);
    assert.equal(sourceTextureDisposals, 0);
    assert.equal(facadeDisposals, 0);
    assert.equal(glassDisposals, 0);
  } finally {
    result.dispose();
    firstSource.dispose();
    secondSource.dispose();
    facade.dispose();
    glass.dispose();
    sharedGeometry.dispose();
    otherGeometry.dispose();
    disposeTextures(firstTextures);
    disposeTextures(secondTextures);
  }
});

test('o GLTFExporter recebe UV, UV2, cores e mapas PBR sem o shader injetado', async () => {
  interface ExportedGltf {
    meshes: Array<{
      primitives: Array<{
        attributes: Record<string, number>;
        material?: number;
      }>;
    }>;
    materials: Array<{
      extras?: Record<string, unknown>;
      normalTexture?: { index: number; scale: number };
      occlusionTexture?: { index: number; texCoord: number; strength: number };
      pbrMetallicRoughness: {
        baseColorTexture?: { index: number };
        metallicRoughnessTexture?: { index: number };
      };
    }>;
    extensionsUsed?: string[];
  }

  const textures = createTextureSet();
  const triplanar = createConfiguredMaterial(textures, 0.5, 0.02);
  const geometry = createThreeFaceGeometry();
  const mesh = new Three.Mesh(geometry, triplanar);
  const group = new Three.Group();
  group.add(mesh);
  const result = bakeTriplanarMaterials(group);
  class NodeFileReader {
    result: string | ArrayBuffer | null = null;
    onloadend: (() => void) | null = null;

    async readAsDataURL(blob: Blob) {
      const bytes = Buffer.from(await blob.arrayBuffer());
      this.result = `data:application/octet-stream;base64,${bytes.toString('base64')}`;
      this.onloadend?.();
    }
  }

  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { FileReader: NodeFileReader } });
  try {
    const exported = await new Promise<ExportedGltf>((resolve, reject) => {
      new GLTFExporter().parse(group, value => {
        if (value instanceof ArrayBuffer) reject(new Error('Esperado glTF JSON para inspecionar os materiais.'));
        else resolve(value as ExportedGltf);
      }, { binary: false, embedImages: false });
    });
    const primitive = exported.meshes[0]?.primitives[0];
    assert.ok(primitive);
    assert.ok(primitive.attributes.TEXCOORD_0 !== undefined);
    assert.ok(primitive.attributes.TEXCOORD_1 !== undefined);
    assert.ok(primitive.attributes.COLOR_0 !== undefined);
    assert.ok(primitive.attributes.NORMAL !== undefined);
    assert.ok(primitive.attributes.POSITION !== undefined);
    const materialIndex = primitive.material;
    assert.ok(materialIndex !== undefined);
    const material = exported.materials[materialIndex];
    assert.ok(material);
    assert.equal(material.extras?.triplanar, undefined);
    assert.deepEqual(material.extras?.weathering, { seed: 42, intensity: 0.6 });
    const baseColorIndex = material.pbrMetallicRoughness.baseColorTexture?.index;
    const ormIndex = material.pbrMetallicRoughness.metallicRoughnessTexture?.index;
    const normalIndex = material.normalTexture?.index;
    assert.ok(baseColorIndex !== undefined && ormIndex !== undefined && normalIndex !== undefined);
    assert.notEqual(baseColorIndex, ormIndex);
    assert.notEqual(baseColorIndex, normalIndex);
    assert.notEqual(ormIndex, normalIndex);
    assert.equal(material.normalTexture?.scale, 0.25);
    assert.deepEqual(material.occlusionTexture, { index: ormIndex, texCoord: 1 });
    assert.equal(exported.extensionsUsed, undefined);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    result.dispose();
    triplanar.dispose();
    geometry.dispose();
    disposeTextures(textures);
  }
});

test('metadados triplanar inválidos deixam a malha e o material intactos', () => {
  const map = new Three.CanvasTexture({} as HTMLCanvasElement);
  const normal = new Three.CanvasTexture({} as HTMLCanvasElement);
  const material = new Three.MeshStandardMaterial();
  material.userData.triplanar = {
    textures: { map, normal },
    strength: 1,
    bumpScale: 0.04,
    baseRoughness: 0.8,
    baseMetalness: 0,
  };
  const geometry = new Three.PlaneGeometry(1, 1);
  const mesh = new Three.Mesh(geometry, material);
  const group = new Three.Group();
  group.add(mesh);
  const result = bakeTriplanarMaterials(group);
  try {
    assert.equal(result.meshCount, 0);
    assert.equal(result.materialCount, 0);
    assert.strictEqual(mesh.material, material);
    assert.strictEqual(mesh.geometry, geometry);
    assert.equal(geometry.getAttribute('uv2'), undefined);
  } finally {
    result.dispose();
    material.dispose();
    geometry.dispose();
    map.dispose();
    normal.dispose();
  }
});
