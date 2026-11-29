import type { Group } from 'three';
import type { StudioState } from '../model/studio';
import type { CameraPose } from '../rendering/camera';
import type { createViewport } from '../rendering/viewport';
import { downloadFile } from './download';
import { serializeRecipe, serializeWavefrontObject } from './serialize';

export type ExportFormat = 'glb' | 'obj' | 'json' | 'html';

interface ExportScene {
  state: StudioState;
  title: string;
  building: Group;
  createAsset: ReturnType<typeof createViewport>['createExportAsset'];
  camera: CameraPose;
  aspect: number;
}

export async function exportStudioFile(format: ExportFormat, scene: ExportScene) {
  const { parameters, shader, viewport, activePreset } = scene.state;
  const filename = `polycraft-${activePreset}`;
  switch (format) {
    case 'obj':
      downloadFile(serializeWavefrontObject(scene.building, activePreset, new Date()), 'text/plain;charset=utf-8', `${filename}.obj`);
      return;
    case 'json':
      downloadFile(serializeRecipe(parameters, shader), 'application/json', `polycraft-recipe-${activePreset}.json`);
      return;
    case 'html': {
      const { serializePresentation } = await import('./presentation');
      const { camera, aspect, title } = scene;
      downloadFile(serializePresentation({ parameters, shader, viewport, camera, aspect, title }), 'text/html;charset=utf-8', `${filename}.html`);
      return;
    }
    case 'glb': {
      const { serializeGlb } = await import('./glb');
      const asset = scene.createAsset(parameters, shader, viewport);
      try {
        downloadFile(await serializeGlb(asset.buildingGroup), 'model/gltf-binary', `${filename}.glb`);
      } finally {
        asset.dispose();
      }
    }
  }
}
