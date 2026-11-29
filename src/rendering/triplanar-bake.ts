import * as Three from 'three';
import { triplanarTextureScale } from './triplanar-material';

type ProjectionAxis = 0 | 1 | 2;

interface TriplanarBakeSettings {
  textures: {
    map: Three.Texture;
    normal: Three.Texture;
    orm: Three.Texture;
  };
  strength: number;
  bumpScale: number;
  baseRoughness: number;
  baseMetalness: number;
}

interface MeshBakePlan {
  mesh: Three.Mesh;
  sourceGeometry: Three.BufferGeometry;
  geometry: Three.BufferGeometry;
  material: Three.Material | Three.Material[];
  bakedMaterials: Three.Material[];
}

interface TexturePixels {
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}

type TexturePixelCache = Map<Three.Texture, TexturePixels>;

export interface TriplanarBakeResult {
  group: Three.Group;
  meshCount: number;
  materialCount: number;
  dispose(): void;
}

/**
 * Prepara um Group temporário de exportação para o GLTFExporter.
 *
 * A função altera apenas materiais marcados por configureTriplanarMaterial e as
 * geometrias usadas por eles. Materiais não marcados e a estrutura de arrays
 * permanecem no grupo. Chame dispose depois que o GLB terminar de ser serializado.
 */
export function bakeTriplanarMaterials(group: Three.Group): TriplanarBakeResult {
  group.updateWorldMatrix(true, true);
  const materialCache = new Map<Three.MeshStandardMaterial, Three.MeshStandardMaterial>();
  const texturePixelCache: TexturePixelCache = new Map();
  const ownedTextures = new Set<Three.Texture>();
  const plans: MeshBakePlan[] = [];

  try {
    group.traverse(object => {
      if (!(object instanceof Three.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const bakedMaterials = materials.map(material => bakeMaterial(material, materialCache, ownedTextures, texturePixelCache));
      if (!bakedMaterials.some((material, index) => material !== materials[index])) return;

      const usesAmbientOcclusion = bakedMaterials.some(material =>
        material instanceof Three.MeshStandardMaterial && material.aoMap !== null);
      const geometry = createTriplanarGeometry(object.geometry, object.matrixWorld, usesAmbientOcclusion);
      plans.push({
        mesh: object,
        sourceGeometry: object.geometry,
        geometry,
        material: Array.isArray(object.material) ? object.material : bakedMaterials[0]!,
        bakedMaterials,
      });
    });
  } catch (error) {
    for (const plan of plans) plan.geometry.dispose();
    for (const material of materialCache.values()) material.dispose();
    for (const texture of ownedTextures) texture.dispose();
    throw error;
  }

  const geometryReferences = countGeometryReferences(group);
  const createdGeometries = new Set<Three.BufferGeometry>();
  const detachedGeometries = new Set<Three.BufferGeometry>();
  for (const plan of plans) {
    plan.mesh.geometry = plan.geometry;
    if (Array.isArray(plan.material)) {
      for (let materialIndex = 0; materialIndex < plan.bakedMaterials.length; materialIndex++) {
        plan.material[materialIndex] = plan.bakedMaterials[materialIndex]!;
      }
    }
    plan.mesh.material = plan.material;
    createdGeometries.add(plan.geometry);
    const remainingReferences = (geometryReferences.get(plan.sourceGeometry) ?? 0) - 1;
    geometryReferences.set(plan.sourceGeometry, remainingReferences);
    if (remainingReferences === 0) detachedGeometries.add(plan.sourceGeometry);
  }

  const meshCount = plans.length;
  const materialCount = materialCache.size;
  plans.length = 0;
  let isDisposed = false;
  return {
    group,
    meshCount,
    materialCount,
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      for (const geometry of createdGeometries) geometry.dispose();
      for (const geometry of detachedGeometries) geometry.dispose();
      // As texturas e os materiais de origem pertencem ao viewport/asset.
      for (const material of materialCache.values()) material.dispose();
      for (const texture of ownedTextures) texture.dispose();
      createdGeometries.clear();
      detachedGeometries.clear();
      geometryReferences.clear();
      materialCache.clear();
      texturePixelCache.clear();
      ownedTextures.clear();
    },
  };
}

function bakeMaterial(
  material: Three.Material,
  cache: Map<Three.MeshStandardMaterial, Three.MeshStandardMaterial>,
  ownedTextures: Set<Three.Texture>,
  texturePixelCache: TexturePixelCache,
) {
  if (!(material instanceof Three.MeshStandardMaterial)) return material;
  const settings = readTriplanarSettings(material);
  if (!settings) return material;
  const cached = cache.get(material);
  if (cached) return cached;
  const baked = createBakedMaterial(material, settings, ownedTextures, texturePixelCache);
  cache.set(material, baked);
  return baked;
}

function readTriplanarSettings(material: Three.MeshStandardMaterial): TriplanarBakeSettings | undefined {
  const value: unknown = material.userData.triplanar;
  if (!isRecord(value) || !isRecord(value.textures)) return undefined;
  const { map, normal, orm } = value.textures;
  if (!(map instanceof Three.Texture) || !(normal instanceof Three.Texture) || !(orm instanceof Three.Texture)) return undefined;
  if (!isFiniteNumber(value.strength) || !isFiniteNumber(value.bumpScale)
    || !isFiniteNumber(value.baseRoughness) || !isFiniteNumber(value.baseMetalness)) return undefined;
  return {
    textures: { map, normal, orm },
    strength: Three.MathUtils.clamp(value.strength, 0, 1),
    bumpScale: value.bumpScale,
    baseRoughness: Three.MathUtils.clamp(value.baseRoughness, 0, 1),
    baseMetalness: Three.MathUtils.clamp(value.baseMetalness, 0, 1),
  };
}

function createBakedMaterial(
  source: Three.MeshStandardMaterial,
  settings: TriplanarBakeSettings,
  ownedTextures: Set<Three.Texture>,
  texturePixelCache: TexturePixelCache,
) {
  const { textures, strength, bumpScale, baseRoughness, baseMetalness } = settings;
  const usesTexture = strength > 0;
  const normalStrength = strength * Three.MathUtils.clamp(bumpScale / 0.04, 0, 1.5);
  const orm = usesTexture
    ? createBlendedOrmTexture(textures.orm, strength, baseRoughness, baseMetalness, texturePixelCache)
    : textures.orm;
  if (orm !== textures.orm) ownedTextures.add(orm);
  const material = new Three.MeshStandardMaterial({
    name: source.name,
    color: source.color,
    map: usesTexture ? textures.map : null,
    normalMap: usesTexture ? textures.normal : null,
    normalMapType: source.normalMapType,
    normalScale: new Three.Vector2(normalStrength, normalStrength),
    roughnessMap: usesTexture ? orm : null,
    metalnessMap: usesTexture ? orm : null,
    aoMap: usesTexture ? orm : null,
    aoMapIntensity: 1,
    // O ORM já contém o mix entre os fatores-base e os canais amostrados.
    roughness: usesTexture ? 1 : baseRoughness,
    metalness: usesTexture ? 1 : baseMetalness,
    bumpMap: null,
    bumpScale: 0,
    emissive: source.emissive,
    emissiveMap: source.emissiveMap,
    emissiveIntensity: source.emissiveIntensity,
    alphaMap: source.alphaMap,
    alphaTest: source.alphaTest,
    transparent: source.transparent,
    opacity: source.opacity,
    side: source.side,
    vertexColors: source.vertexColors,
    flatShading: source.flatShading,
    wireframe: source.wireframe,
    wireframeLinewidth: source.wireframeLinewidth,
    depthTest: source.depthTest,
    depthWrite: source.depthWrite,
    blending: source.blending,
    envMap: source.envMap,
    envMapIntensity: source.envMapIntensity,
    fog: source.fog,
    toneMapped: source.toneMapped,
    precision: source.precision,
    shadowSide: source.shadowSide,
  });
  material.userData = { ...source.userData };
  delete material.userData.triplanar;
  material.needsUpdate = true;
  return material;
}

function createBlendedOrmTexture(
  source: Three.Texture,
  strength: number,
  baseRoughness: number,
  baseMetalness: number,
  cache: TexturePixelCache,
) {
  if (strength >= 1) return source;
  const sourcePixels = readTexturePixels(source, cache);
  const blended = new Uint8ClampedArray(sourcePixels.data.length);
  for (let offset = 0; offset < sourcePixels.data.length; offset += 4) {
    blended[offset] = Math.round(Three.MathUtils.lerp(255, sourcePixels.data[offset] ?? 255, strength));
    blended[offset + 1] = Math.round(Three.MathUtils.lerp(baseRoughness * 255, sourcePixels.data[offset + 1] ?? 128, strength));
    blended[offset + 2] = Math.round(Three.MathUtils.lerp(baseMetalness * 255, sourcePixels.data[offset + 2] ?? 0, strength));
    blended[offset + 3] = sourcePixels.data[offset + 3] ?? 255;
  }
  // CanvasTexture e HTMLImageElement são exportados com flipY pelo GLTFExporter.
  if (source.flipY) flipTextureRows(blended, sourcePixels.width, sourcePixels.height);
  const texture = new Three.DataTexture(blended, sourcePixels.width, sourcePixels.height, Three.RGBAFormat);
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.magFilter = source.magFilter;
  texture.minFilter = source.minFilter;
  texture.anisotropy = source.anisotropy;
  texture.encoding = Three.LinearEncoding;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function flipTextureRows(data: Uint8ClampedArray, width: number, height: number) {
  const rowBytes = width * 4;
  for (let row = 0; row < Math.floor(height / 2); row++) {
    const topOffset = row * rowBytes;
    const bottomOffset = (height - row - 1) * rowBytes;
    for (let component = 0; component < rowBytes; component++) {
      const value = data[topOffset + component]!;
      data[topOffset + component] = data[bottomOffset + component]!;
      data[bottomOffset + component] = value;
    }
  }
}

function readTexturePixels(texture: Three.Texture, cache: TexturePixelCache): TexturePixels {
  const cached = cache.get(texture);
  if (cached) return cached;
  const image: unknown = texture.image;
  let pixels: TexturePixels;
  if (typeof document !== 'undefined'
      && ((typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement)
        || (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement))) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Não foi possível ler os pixels do ORM triplanar.');
    context.drawImage(image, 0, 0);
    pixels = { data: context.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height };
  } else if (isRecord(image) && image.data instanceof Uint8Array
      && Number.isInteger(image.width) && Number.isInteger(image.height)
      && (image.width as number) > 0 && (image.height as number) > 0) {
    const width = image.width as number;
    const height = image.height as number;
    const data = image.data;
    if (data.length < width * height * 4) throw new Error('O ORM triplanar não contém pixels suficientes.');
    pixels = { data, width, height };
  } else {
    pixels = { data: new Uint8Array([255, 128, 128, 255]), width: 1, height: 1 };
  }
  cache.set(texture, pixels);
  return pixels;
}

function createTriplanarGeometry(
  source: Three.BufferGeometry,
  worldMatrix: Three.Matrix4,
  usesAmbientOcclusion: boolean,
) {
  const positions = source.getAttribute('position');
  if (!positions) throw new Error('Não é possível gerar UV triplanar sem o atributo position.');
  const geometry = source.clone();
  const worldPositions = transformPositions(positions, worldMatrix);
  const worldNormals = transformNormals(source.getAttribute('normal'), worldMatrix);
  const index = source.index;
  const cornerCount = index?.count ?? positions.count;
  const cornerAxes = findFaceProjectionAxes(index, cornerCount, positions.count, worldPositions, worldNormals);
  const projectionByVertex = new Int8Array(positions.count).fill(-1);
  const duplicateVertices = new Map<number, number>();
  const sourceIndexByVertex = Array.from({ length: positions.count }, (_, vertexIndex) => vertexIndex);
  const remappedIndices = new Uint32Array(cornerCount);
  let nextVertexIndex = positions.count;

  for (let cornerIndex = 0; cornerIndex < cornerCount; cornerIndex++) {
    const sourceIndex = index?.getX(cornerIndex) ?? cornerIndex;
    const axis = cornerAxes[cornerIndex] ?? 2;
    const currentAxis = projectionByVertex[sourceIndex];
    if (currentAxis === -1 || currentAxis === axis) {
      projectionByVertex[sourceIndex] = axis;
      remappedIndices[cornerIndex] = sourceIndex;
      continue;
    }
    const duplicateKey = sourceIndex * 3 + axis;
    let duplicateIndex = duplicateVertices.get(duplicateKey);
    if (duplicateIndex === undefined) {
      duplicateIndex = nextVertexIndex++;
      duplicateVertices.set(duplicateKey, duplicateIndex);
      sourceIndexByVertex.push(sourceIndex);
    }
    remappedIndices[cornerIndex] = duplicateIndex;
  }

  const textureCoordinates = createTextureCoordinates(
    sourceIndexByVertex,
    projectionByVertex,
    cornerAxes,
    remappedIndices,
    worldPositions,
    worldNormals,
  );
  geometry.setAttribute('uv', new Three.BufferAttribute(textureCoordinates, 2));

  if (nextVertexIndex > positions.count) {
    geometry.setIndex(nextVertexIndex <= 0xffff
      ? new Three.BufferAttribute(new Uint16Array(remappedIndices), 1)
      : new Three.BufferAttribute(remappedIndices, 1));
    remapAttributes(geometry, source, sourceIndexByVertex);
  }

  // Three.js r128 amostra AO em uv2; os demais mapas usam a UV principal.
  if (usesAmbientOcclusion) geometry.setAttribute('uv2', geometry.getAttribute('uv')!.clone());
  return geometry;
}

function findFaceProjectionAxes(
  index: Three.BufferAttribute | null,
  cornerCount: number,
  positionsCount: number,
  worldPositions: readonly Three.Vector3[],
  worldNormals: readonly Three.Vector3[],
) {
  const axes = new Int8Array(cornerCount).fill(-1);
  const firstEdge = new Three.Vector3();
  const secondEdge = new Three.Vector3();
  const faceNormal = new Three.Vector3();
  const fallbackNormal = new Three.Vector3();
  for (let cornerIndex = 0; cornerIndex + 2 < cornerCount; cornerIndex += 3) {
    const first = index?.getX(cornerIndex) ?? cornerIndex;
    const second = index?.getX(cornerIndex + 1) ?? cornerIndex + 1;
    const third = index?.getX(cornerIndex + 2) ?? cornerIndex + 2;
    const firstPosition = worldPositions[first];
    const secondPosition = worldPositions[second];
    const thirdPosition = worldPositions[third];
    if (!firstPosition || !secondPosition || !thirdPosition) continue;
    firstEdge.subVectors(secondPosition, firstPosition);
    secondEdge.subVectors(thirdPosition, firstPosition);
    faceNormal.crossVectors(firstEdge, secondEdge);
    if (faceNormal.lengthSq() <= 1e-12) {
      fallbackNormal.copy(worldNormals[first] ?? new Three.Vector3(0, 0, 1));
      fallbackNormal.add(worldNormals[second] ?? new Three.Vector3(0, 0, 1));
      fallbackNormal.add(worldNormals[third] ?? new Three.Vector3(0, 0, 1));
      faceNormal.copy(fallbackNormal);
    }
    const axis = findDominantAxis(faceNormal);
    axes[cornerIndex] = axis;
    axes[cornerIndex + 1] = axis;
    axes[cornerIndex + 2] = axis;
  }
  for (let cornerIndex = 0; cornerIndex < cornerCount; cornerIndex++) {
    if (axes[cornerIndex] !== -1) continue;
    const vertexIndex = index?.getX(cornerIndex) ?? cornerIndex;
    if (vertexIndex >= positionsCount) continue;
    const normal = worldNormals[vertexIndex];
    if (normal && normal.lengthSq() > 1e-12) axes[cornerIndex] = findDominantAxis(normal);
    else axes[cornerIndex] = 2;
  }
  return axes;
}

function createTextureCoordinates(
  sourceIndexByVertex: readonly number[],
  projectionByVertex: Int8Array,
  cornerAxes: Int8Array,
  remappedIndices: Uint32Array,
  worldPositions: readonly Three.Vector3[],
  worldNormals: readonly Three.Vector3[],
) {
  const coordinates = new Float32Array(sourceIndexByVertex.length * 2);
  for (let vertexIndex = 0; vertexIndex < sourceIndexByVertex.length; vertexIndex++) {
    const sourceIndex = sourceIndexByVertex[vertexIndex]!;
    const position = worldPositions[sourceIndex];
    if (!position) continue;
    const projectedAxis = projectionByVertex[sourceIndex];
    const axis = projectedAxis === -1
      ? findDominantAxis(worldNormals[sourceIndex] ?? new Three.Vector3(0, 0, 1))
      : projectedAxis as ProjectionAxis;
    writeProjectedCoordinate(coordinates, vertexIndex, position, axis);
  }
  for (let cornerIndex = 0; cornerIndex < remappedIndices.length; cornerIndex++) {
    const sourceIndex = sourceIndexByVertex[remappedIndices[cornerIndex]!];
    const position = sourceIndex === undefined ? undefined : worldPositions[sourceIndex];
    if (position) writeProjectedCoordinate(coordinates, remappedIndices[cornerIndex]!, position, (cornerAxes[cornerIndex] ?? 2) as ProjectionAxis);
  }
  return coordinates;
}

function writeProjectedCoordinate(
  coordinates: Float32Array,
  vertexIndex: number,
  position: Three.Vector3,
  axis: ProjectionAxis,
) {
  const offset = vertexIndex * 2;
  if (axis === 0) {
    coordinates[offset] = position.z * triplanarTextureScale;
    coordinates[offset + 1] = position.y * triplanarTextureScale;
  } else if (axis === 1) {
    coordinates[offset] = position.x * triplanarTextureScale;
    coordinates[offset + 1] = position.z * triplanarTextureScale;
  } else {
    coordinates[offset] = position.x * triplanarTextureScale;
    coordinates[offset + 1] = position.y * triplanarTextureScale;
  }
}

function remapAttributes(
  geometry: Three.BufferGeometry,
  source: Three.BufferGeometry,
  sourceIndexByVertex: readonly number[],
) {
  for (const [name, attribute] of Object.entries(source.attributes)) {
    if (name === 'uv') continue;
    geometry.setAttribute(name, expandAttribute(attribute, sourceIndexByVertex));
  }
  for (const [name, attributes] of Object.entries(source.morphAttributes)) {
    geometry.morphAttributes[name] = attributes.map(attribute => expandAttribute(attribute, sourceIndexByVertex));
  }
}

function expandAttribute(attribute: Three.BufferAttribute | Three.InterleavedBufferAttribute, sourceIndexByVertex: readonly number[]) {
  const values = new Float32Array(sourceIndexByVertex.length * attribute.itemSize);
  for (let vertexIndex = 0; vertexIndex < sourceIndexByVertex.length; vertexIndex++) {
    const sourceIndex = sourceIndexByVertex[vertexIndex]!;
    for (let componentIndex = 0; componentIndex < attribute.itemSize; componentIndex++) {
      values[vertexIndex * attribute.itemSize + componentIndex] = readAttributeComponent(attribute, sourceIndex, componentIndex);
    }
  }
  return new Three.BufferAttribute(values, attribute.itemSize, attribute.normalized);
}

function readAttributeComponent(attribute: Three.BufferAttribute | Three.InterleavedBufferAttribute, vertexIndex: number, componentIndex: number) {
  if (componentIndex === 0) return attribute.getX(vertexIndex);
  if (componentIndex === 1) return attribute.getY(vertexIndex);
  if (componentIndex === 2) return attribute.getZ(vertexIndex);
  if (componentIndex === 3) return attribute.getW(vertexIndex);
  return attribute.array[vertexIndex * attribute.itemSize + componentIndex] ?? 0;
}

function transformPositions(attribute: Three.BufferAttribute | Three.InterleavedBufferAttribute, matrix: Three.Matrix4) {
  return Array.from({ length: attribute.count }, (_, vertexIndex) => new Three.Vector3(
    attribute.getX(vertexIndex),
    attribute.getY(vertexIndex),
    attribute.getZ(vertexIndex),
  ).applyMatrix4(matrix));
}

function transformNormals(attribute: Three.BufferAttribute | Three.InterleavedBufferAttribute | undefined, matrix: Three.Matrix4) {
  if (!attribute) return [];
  const normalMatrix = new Three.Matrix3().getNormalMatrix(matrix);
  return Array.from({ length: attribute.count }, (_, vertexIndex) => new Three.Vector3(
    attribute.getX(vertexIndex),
    attribute.getY(vertexIndex),
    attribute.getZ(vertexIndex),
  ).applyMatrix3(normalMatrix));
}

function findDominantAxis(normal: Three.Vector3): ProjectionAxis {
  const absoluteX = Math.abs(normal.x);
  const absoluteY = Math.abs(normal.y);
  const absoluteZ = Math.abs(normal.z);
  if (absoluteX >= absoluteY && absoluteX >= absoluteZ) return 0;
  if (absoluteY >= absoluteZ) return 1;
  return 2;
}

function countGeometryReferences(group: Three.Group) {
  const references = new Map<Three.BufferGeometry, number>();
  group.traverse(object => {
    if (!(object instanceof Three.Mesh)) return;
    references.set(object.geometry, (references.get(object.geometry) ?? 0) + 1);
  });
  return references;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
