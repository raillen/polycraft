import type { Group } from 'three';
import { compactExportAsset } from './compact-geometry';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export function serializeGlb(building: Group): Promise<ArrayBuffer> {
  compactExportAsset(building);
  return new Promise((resolve, reject) => {
    new GLTFExporter().parse(building, result => {
      if (result instanceof ArrayBuffer) resolve(result);
      else reject(new Error('O exportador não retornou um arquivo GLB.'));
    }, { binary: true });
  });
}
