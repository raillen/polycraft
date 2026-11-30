// Primitivas da Casa-colmeia reorientada: prisma hexagonal deitado (face para
// +Z, profundidade em Z). O motor Tiling + Instancing compartilha a mesma
// BufferGeometry entre peças idênticas; o cache é escopado por construção.
import * as Three from 'three';
import { prepareFlatGeometry } from './geometry';

export interface HiveGeometryLibrary {
  hexPane(radius: number, thickness: number): Three.BufferGeometry;
  box(width: number, height: number, depth: number): Three.BufferGeometry;
  plant(size: number): Three.BufferGeometry;
}

export function createHiveGeometryLibrary(): HiveGeometryLibrary {
  const cache = new Map<string, Three.BufferGeometry>();
  function shared(key: string, factory: () => Three.BufferGeometry): Three.BufferGeometry {
    const existing = cache.get(key);
    if (existing) return existing;
    const prepared = prepareFlatGeometry(factory(), 0.45);
    cache.set(key, prepared);
    return prepared;
  }

  return {
    // Disco hexagonal fino com eixo ao longo de Z (face frontal/traseira).
    // CylinderGeometry nasce com eixo Y; rotateX(90°) leva o eixo para Z e o
    // hexágono resultante no plano XY é flat-top (vértice à direita).
    hexPane: (radius, thickness) =>
      shared(`hex:${radius}:${thickness}`, () => {
        const geometry = new Three.CylinderGeometry(radius, radius, thickness, 6);
        geometry.rotateX(Math.PI / 2);
        // Cylinder nasce com vértice em -Y após rotateX; girar 90° em Z leva o
        // hexágono para flat-top (vértice à direita), casando com as arestas da casca.
        geometry.rotateZ(Math.PI / 2);
        return geometry;
      }),
    box: (width, height, depth) =>
      shared(`box:${width}:${height}:${depth}`, () => new Three.BoxGeometry(width, height, depth)),
    // Folha/planta low-poly para o jardim da abertura.
    plant: (size) =>
      shared(`plant:${size}`, () => new Three.IcosahedronGeometry(size, 0)),
  };
}
