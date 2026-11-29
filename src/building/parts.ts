import * as Three from 'three';
import type { BuildingParameters } from '../model/parameters';
import type { BuildingMaterials } from './materials';
import { prepareFlatGeometry } from './geometry';
import type { Coordinates } from './geometry';
import { applyWeatheringColors } from './weathering';
import type { WeatheringPlan } from './weathering';

export interface FloorPlacement {
  index: number;
  width: number;
  depth: number;
  baseY: number;
  isSetback: boolean;
  offsetZ: number;
}

export interface SmokePuff {
  mesh: Three.Mesh;
  originX: number;
  originY: number;
  originZ: number;
  phase: number;
}

export interface BuildingContext {
  parameters: BuildingParameters;
  materials: BuildingMaterials;
  buildingGroup: Three.Group;
  smokeGroup: Three.Group;
  smokePuffs: SmokePuff[];
  addPart: ReturnType<typeof createPartWriter>;
}

export function createPartWriter(outlineMaterial: Three.ShaderMaterial | null) {
  return function addPart(
    parent: Three.Object3D,
    geometry: Three.BufferGeometry,
    material: Three.Material | Three.Material[],
    position: Coordinates = [0, 0, 0],
    rotation: Coordinates = [0, 0, 0],
    name = 'Part',
    allowOutline = true,
    tileScale: number | null = 0.45,
    preserveUV = false,
  ) {
    const preparedGeometry = tileScale === null ? geometry : prepareFlatGeometry(geometry, tileScale, preserveUV);
    const weathering = getWeatheringPlan(material);
    if (weathering) applyWeatheringColors(preparedGeometry, weathering);
    const mesh = new Three.Mesh(preparedGeometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.name = name;
    const isTransparent = [material].flat().every(surface => {
      const isShaderGlass = surface instanceof Three.ShaderMaterial && surface.uniforms.glassEnabled?.value === 1;
      return surface.transparent && (surface.opacity < 0.9 || isShaderGlass);
    });
    mesh.castShadow = !isTransparent;
    mesh.receiveShadow = !isTransparent;
    parent.add(mesh);

    if (outlineMaterial && allowOutline && !isTransparent) {
      const outlineGeometry = geometry.clone();
      outlineGeometry.computeVertexNormals();
      const outline = new Three.Mesh(outlineGeometry, outlineMaterial);
      outline.userData.isOutline = true;
      mesh.add(outline);
    }
    return mesh;
  };
}

export function isAssetMesh(object: Three.Object3D): object is Three.Mesh {
  return object instanceof Three.Mesh && object.userData.isOutline !== true;
}

function getWeatheringPlan(material: Three.Material | Three.Material[]): WeatheringPlan | undefined {
  for (const surface of [material].flat()) {
    const plan = surface.userData.weathering as WeatheringPlan | undefined;
    if (plan) return plan;
  }
  return undefined;
}
