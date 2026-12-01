import type { Group } from 'three';
import type { StudioState } from '../model/studio';
import type { CameraPose } from '../rendering/camera';
import type { createViewport } from '../rendering/viewport';
import { downloadFile } from './download';
import { serializeProject, serializeRecipe, serializeWavefrontObject } from './serialize';

export type ExportFormat = 'glb' | 'obj' | 'json' | 'project' | 'html' | 'png';

interface ExportScene {
  state: StudioState;
  title: string;
  building: Group;
  createAsset: ReturnType<typeof createViewport>['createExportAsset'];
  capturePng?: () => string;
  camera: CameraPose;
  aspect: number;
}

function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

export async function exportStudioFile(format: ExportFormat, scene: ExportScene) {
  const { parameters, shader, viewport, activePreset, documentName, seed } = scene.state;
  const safeName = documentName.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || activePreset;
  const filename = `polycraft-${safeName}`;
  const metadata = { name: documentName, basePreset: activePreset, seed };
  switch (format) {
    case 'png': {
      if (!scene.capturePng) {
        throw new Error('Captura da viewport indisponível neste ambiente.');
      }
      const dataUrl = scene.capturePng();
      downloadFile(dataUrlToArrayBuffer(dataUrl), 'image/png', `${filename}-viewport.png`);
      return;
    }
    case 'obj':
      downloadFile(serializeWavefrontObject(scene.building, activePreset, new Date()), 'text/plain;charset=utf-8', `${filename}.obj`);
      return;
    case 'json':
      downloadFile(serializeRecipe(parameters, shader, metadata), 'application/json', `${filename}-recipe.json`);
      return;
    case 'project':
      downloadFile(serializeProject(parameters, shader, viewport, scene.camera, scene.aspect, metadata),
        'application/json', `${filename}-project.json`);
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
