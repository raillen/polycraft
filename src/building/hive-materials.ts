// Materiais da Casa-colmeia reorientada: reusa o registro de materiais e o
// createMaterial do contexto. Cerâmica usa 'stucco' como proxy (sem binário novo).
import * as Three from 'three';
import type { HiveParameters } from '../model/hive';
import type { BuildingContext } from './parts';
import type { CreateMaterial } from './materials';

export interface HiveMaterials {
  wall: Three.Material;
  rim: Three.Material;
  floor: Three.Material;
  glass: Three.Material;
  mullion: Three.Material;
  slat: Three.Material;
  louver: Three.Material;
  plant: Three.Material;
  flower: Three.Material;
  door: Three.Material;
  foundation: Three.Material;
}

export function createHiveMaterials(
  context: BuildingContext,
  createMaterial: CreateMaterial,
  parameters: HiveParameters,
): HiveMaterials {
  const { colors } = context.parameters;
  const isCeramic = parameters.wallMaterial === 'ceramic';
  const wood = createMaterial(colors.frame, { textureKey: 'wood', roughness: 0.7, bumpScale: 0.03 });
  return {
    wall: createMaterial(colors.wall, {
      textureKey: isCeramic ? 'stucco' : 'wood',
      roughness: isCeramic ? 0.86 : 0.8,
      bumpScale: 0.04,
    }),
    // Aro grosso que contorna a abertura hexagonal frontal (madeira quente).
    rim: createMaterial(colors.door, { textureKey: 'wood', roughness: 0.65, bumpScale: 0.03 }),
    floor: context.materials.woodAccent,
    glass: context.materials.glass,
    mullion: createMaterial('#2a2622', { roughness: 0.5, metalness: 0.4 }),
    slat: wood,
    louver: createMaterial(colors.accent, { textureKey: 'wood', roughness: 0.72 }),
    plant: createMaterial('#5d8a4a', { textureKey: 'foliage', roughness: 0.9 }),
    flower: createMaterial('#c2547a', { roughness: 0.8 }),
    door: context.materials.door,
    foundation: createMaterial(colors.accent, { textureKey: 'concrete', roughness: 0.85, bumpScale: 0.03 }),
  };
}
