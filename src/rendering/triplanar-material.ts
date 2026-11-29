import * as Three from 'three';
import type { RealisticTextureSet } from './realistic-textures';

export const triplanarTextureScale = 1.25;

export interface TriplanarMaterialData {
  textures: RealisticTextureSet;
  strength: number;
  bumpScale: number;
  baseRoughness: number;
  baseMetalness: number;
}

export function configureTriplanarMaterial(
  material: Three.MeshStandardMaterial,
  textures: RealisticTextureSet,
  textureStrength: number,
  bumpScale: number,
) {
  const strength = Three.MathUtils.clamp(textureStrength, 0, 1);
  const baseRoughness = material.roughness;
  const baseMetalness = material.metalness;
  material.userData.triplanar = {
    textures,
    strength,
    bumpScale,
    baseRoughness,
    baseMetalness,
  } satisfies TriplanarMaterialData;
  material.map = textures.map;
  material.normalMap = textures.normal;
  material.bumpMap = null;
  material.bumpScale = 0;
  material.normalScale.setScalar(strength * Three.MathUtils.clamp(bumpScale / 0.04, 0, 1.5));
  material.roughnessMap = textures.orm;
  material.metalnessMap = textures.orm;
  material.aoMap = null;
  material.roughness = 1;
  material.metalness = 1;

  material.onBeforeCompile = shader => {
    shader.uniforms.triplanarScale = { value: triplanarTextureScale };
    shader.uniforms.triplanarSharpness = { value: 4 };
    shader.uniforms.triplanarTextureStrength = { value: strength };
    shader.uniforms.triplanarNormalStrength = { value: strength * Three.MathUtils.clamp(bumpScale / 0.04, 0, 1.5) };
    shader.uniforms.triplanarBaseRoughness = { value: baseRoughness };
    shader.uniforms.triplanarBaseMetalness = { value: baseMetalness };
    shader.vertexShader = replaceChunk(shader.vertexShader, '#include <common>', `
#include <common>
varying vec3 vTriplanarWorldPosition;
varying vec3 vTriplanarWorldNormal;
`);
    shader.vertexShader = replaceChunk(shader.vertexShader, '#include <project_vertex>', `
#include <project_vertex>
vec4 triplanarWorldPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  triplanarWorldPosition = instanceMatrix * triplanarWorldPosition;
#endif
vTriplanarWorldPosition = (modelMatrix * triplanarWorldPosition).xyz;
vTriplanarWorldNormal = inverseTransformDirection(normalize(normalMatrix * objectNormal), viewMatrix);
`);
    shader.fragmentShader = replaceChunk(shader.fragmentShader, '#include <common>', `
#include <common>
uniform float triplanarScale;
uniform float triplanarSharpness;
uniform float triplanarTextureStrength;
uniform float triplanarNormalStrength;
uniform float triplanarBaseRoughness;
uniform float triplanarBaseMetalness;
varying vec3 vTriplanarWorldPosition;
varying vec3 vTriplanarWorldNormal;

vec3 triplanarWeights() {
  vec3 weights = pow(abs(normalize(vTriplanarWorldNormal)), vec3(triplanarSharpness));
  return weights / max(weights.x + weights.y + weights.z, 0.0001);
}

vec2 triplanarUvX() { return vTriplanarWorldPosition.zy * triplanarScale; }
vec2 triplanarUvY() { return vTriplanarWorldPosition.xz * triplanarScale; }
vec2 triplanarUvZ() { return vTriplanarWorldPosition.xy * triplanarScale; }

vec4 triplanarColor(sampler2D surface, vec3 weights) {
  vec4 xSample = mapTexelToLinear(texture2D(surface, triplanarUvX()));
  vec4 ySample = mapTexelToLinear(texture2D(surface, triplanarUvY()));
  vec4 zSample = mapTexelToLinear(texture2D(surface, triplanarUvZ()));
  return xSample * weights.x + ySample * weights.y + zSample * weights.z;
}

vec4 triplanarOrmSample(sampler2D surface, vec3 weights) {
  vec4 xSample = texture2D(surface, triplanarUvX());
  vec4 ySample = texture2D(surface, triplanarUvY());
  vec4 zSample = texture2D(surface, triplanarUvZ());
  return xSample * weights.x + ySample * weights.y + zSample * weights.z;
}

vec3 triplanarNormal(sampler2D surface, vec3 weights, vec3 geometricNormal) {
  vec3 mapX = texture2D(surface, triplanarUvX()).xyz * 2.0 - 1.0;
  vec3 mapY = texture2D(surface, triplanarUvY()).xyz * 2.0 - 1.0;
  vec3 mapZ = texture2D(surface, triplanarUvZ()).xyz * 2.0 - 1.0;
  mapX.xy *= triplanarNormalStrength;
  mapY.xy *= triplanarNormalStrength;
  mapZ.xy *= triplanarNormalStrength;
  float signX = geometricNormal.x < 0.0 ? -1.0 : 1.0;
  float signY = geometricNormal.y < 0.0 ? -1.0 : 1.0;
  float signZ = geometricNormal.z < 0.0 ? -1.0 : 1.0;
  vec3 worldX = normalize(vec3(0.0, 0.0, 1.0) * mapX.x + vec3(0.0, 1.0, 0.0) * mapX.y + vec3(signX, 0.0, 0.0) * mapX.z);
  vec3 worldY = normalize(vec3(1.0, 0.0, 0.0) * mapY.x + vec3(0.0, 0.0, 1.0) * mapY.y + vec3(0.0, signY, 0.0) * mapY.z);
  vec3 worldZ = normalize(vec3(1.0, 0.0, 0.0) * mapZ.x + vec3(0.0, 1.0, 0.0) * mapZ.y + vec3(0.0, 0.0, signZ) * mapZ.z);
  vec3 blended = worldX * weights.x + worldY * weights.y + worldZ * weights.z;
  return length(blended) > 0.0001 ? normalize(blended) : geometricNormal;
}
`);

    shader.fragmentShader = replaceChunk(shader.fragmentShader, '#include <map_fragment>', `
#ifdef USE_MAP
  vec3 triplanarBlend = triplanarWeights();
  vec4 triplanarMapColor = triplanarColor(map, triplanarBlend);
  diffuseColor = mix(diffuseColor, diffuseColor * triplanarMapColor, triplanarTextureStrength);
#endif
`);
    shader.fragmentShader = replaceChunk(shader.fragmentShader, '#include <roughnessmap_fragment>', `
#ifdef USE_ROUGHNESSMAP
  vec4 triplanarOrm = triplanarOrmSample(roughnessMap, triplanarWeights());
  float roughnessFactor = mix(triplanarBaseRoughness, triplanarOrm.g, triplanarTextureStrength);
#endif
`);
    shader.fragmentShader = replaceChunk(shader.fragmentShader, '#include <metalnessmap_fragment>', `
#ifdef USE_METALNESSMAP
  float metalnessFactor = mix(triplanarBaseMetalness, triplanarOrm.b, triplanarTextureStrength);
#endif
`);
    shader.fragmentShader = replaceChunk(shader.fragmentShader, '#include <normal_fragment_maps>', `
#ifdef USE_NORMALMAP
  vec3 triplanarGeometricNormal = normalize(vTriplanarWorldNormal) * faceDirection;
  vec3 triplanarWorldSurfaceNormal = triplanarNormal(normalMap, triplanarWeights(), triplanarGeometricNormal);
  normal = inverseTransformDirection(triplanarWorldSurfaceNormal, viewMatrix);
#endif
`);
    shader.fragmentShader = replaceChunk(shader.fragmentShader, '#include <aomap_fragment>', `
#ifdef USE_ROUGHNESSMAP
  float ambientOcclusion = mix(1.0, triplanarOrm.r, triplanarTextureStrength);
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  #if defined(USE_ENVMAP) && defined(STANDARD)
    float dotNV = saturate(dot(geometry.normal, geometry.viewDir));
    reflectedLight.indirectSpecular *= computeSpecularOcclusion(dotNV, ambientOcclusion, material.specularRoughness);
  #endif
#endif
`);
  };
  material.customProgramCacheKey = () => 'polycraft-triplanar-pbr-v1:1:1:1';
  material.needsUpdate = true;
  return material;
}

function replaceChunk(source: string, marker: string, replacement: string) {
  if (!source.includes(marker)) throw new Error(`Chunk de shader ausente: ${marker}`);
  return source.replace(marker, replacement);
}
