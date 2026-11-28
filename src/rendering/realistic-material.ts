import * as Three from 'three';
import type { RealisticTextureSet } from './realistic-textures';

// Retain Three.js lighting, shadow, environment and tone-mapping chunks. Only
// blend the sampled material parameters; changing strength never changes geometry.
export function configureRealisticMaterial(
  material: Three.MeshStandardMaterial,
  textures: RealisticTextureSet,
  textureStrength: number,
  bumpScale: number,
) {
  const strength = Three.MathUtils.clamp(textureStrength, 0, 1);
  if (strength <= 0.02) return material;

  const baseRoughness = material.roughness;
  const baseMetalness = material.metalness;
  material.map = textures.map;
  material.normalMap = textures.normal;
  material.bumpMap = null;
  material.bumpScale = 0;
  const normalStrength = strength * Three.MathUtils.clamp(bumpScale / 0.04, 0, 1.5);
  material.normalScale.set(normalStrength, normalStrength);
  material.aoMap = textures.orm;
  material.roughnessMap = textures.orm;
  material.metalnessMap = textures.orm;
  material.aoMapIntensity = strength;
  // Three multiplies the packed texture channels by these scalar factors.
  material.roughness = 1;
  material.metalness = 1;

  material.onBeforeCompile = shader => {
    shader.uniforms.realisticTextureStrength = { value: strength };
    shader.uniforms.realisticBaseRoughness = { value: baseRoughness };
    shader.uniforms.realisticBaseMetalness = { value: baseMetalness };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', [
        '#include <common>',
        'uniform float realisticTextureStrength;',
        'uniform float realisticBaseRoughness;',
        'uniform float realisticBaseMetalness;',
      ].join('\n'))
      .replace('#include <map_fragment>', [
        'vec4 realisticUntintedSurface = diffuseColor;',
        '#include <map_fragment>',
        'diffuseColor = mix(realisticUntintedSurface, diffuseColor, realisticTextureStrength);',
      ].join('\n'))
      .replace('#include <roughnessmap_fragment>', [
        '#include <roughnessmap_fragment>',
        'roughnessFactor = mix(realisticBaseRoughness, roughnessFactor, realisticTextureStrength);',
      ].join('\n'))
      .replace('#include <metalnessmap_fragment>', [
        '#include <metalnessmap_fragment>',
        'metalnessFactor = mix(realisticBaseMetalness, metalnessFactor, realisticTextureStrength);',
      ].join('\n'));
  };
  material.customProgramCacheKey = () => 'polycraft-realistic-pbr-v1';
  material.needsUpdate = true;
  return material;
}

// Three.js r128 samples AO with uv2. Match the existing tiled UV layout only
// on meshes that actually use AO; OBJ positions and triangle counts stay intact.
export function prepareAmbientOcclusionCoordinates(group: Three.Object3D) {
  group.traverse(object => {
    if (!(object instanceof Three.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (!materials.some(material => material instanceof Three.MeshStandardMaterial && material.aoMap)) return;
    const coordinates = object.geometry.getAttribute('uv');
    if (coordinates && !object.geometry.getAttribute('uv2')) {
      object.geometry.setAttribute('uv2', coordinates.clone());
    }
  });
}
