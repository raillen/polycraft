import { Box3 } from 'three';
import { getBuildingStatistics } from '../building/generate';
import { getPortraitFramingScale } from '../rendering/camera';
import { createViewport } from '../rendering/viewport';
import type { PresentationSnapshot } from './presentation-snapshot';

function getElement<Kind extends HTMLElement>(selector: string, type: { new (): Kind }) {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`Controle ausente: ${selector}`);
  return element;
}

export function startPresentation(snapshot: PresentationSnapshot) {
  try {
    mountPresentation(snapshot);
  } catch (error) {
    console.error(error);
    getElement('#presentation-error', HTMLElement).hidden = false;
  }
}

function mountPresentation({ parameters, shader, viewport: initialSettings, camera, aspect }: PresentationSnapshot) {
  const canvas = getElement('#presentation-canvas', HTMLCanvasElement);
  const frame = getElement('#presentation-stage', HTMLElement);
  const settings = { ...initialSettings };
  const viewport = createViewport(canvas, frame, settings);
  const { buildingGroup } = viewport.rebuild(parameters, shader, settings);
  const { triangles, parts } = getBuildingStatistics(buildingGroup);
  getElement('#presentation-triangles', HTMLElement).textContent = triangles.toLocaleString('pt-BR');
  getElement('#presentation-parts', HTMLElement).textContent = parts.toLocaleString('pt-BR');

  const { cameraControls } = viewport;
  const bounds = new Box3().setFromObject(buildingGroup);
  const frameBuilding = () => cameraControls.frameBuilding(parameters, false, bounds);
  frameBuilding();
  const portraitScale = getPortraitFramingScale(frame.clientWidth / Math.max(1, frame.clientHeight))
    / getPortraitFramingScale(aspect);
  cameraControls.restorePose({ ...camera, orbit: { ...camera.orbit, radius: camera.orbit.radius * portraitScale } });
  bindPresentationControls(cameraControls, frameBuilding, settings, viewport.applyViewportSettings);
  viewport.renderFrame();
}

function bindPresentationControls(
  camera: ReturnType<typeof createViewport>['cameraControls'], frameBuilding: () => void,
  settings: PresentationSnapshot['viewport'], applySettings: (options: PresentationSnapshot['viewport']) => void,
) {
  const actions = { 'zoom-in': camera.zoomIn, 'zoom-out': camera.zoomOut, frame: frameBuilding };
  for (const [name, action] of Object.entries(actions)) {
    getElement(`[data-action="${name}"]`, HTMLButtonElement).addEventListener('click', action);
  }
  const orbit = getElement('[data-action="orbit"]', HTMLButtonElement);
  const pan = getElement('[data-action="pan"]', HTMLButtonElement);
  const setGesture = (gesture: 'orbit' | 'pan') => {
    camera.setPrimaryGesture(gesture);
    orbit.setAttribute('aria-pressed', String(gesture === 'orbit'));
    pan.setAttribute('aria-pressed', String(gesture === 'pan'));
  };
  orbit.addEventListener('click', () => setGesture('orbit'));
  pan.addEventListener('click', () => setGesture('pan'));

  const rotation = getElement('[data-action="rotate"]', HTMLButtonElement);
  const refreshRotation = () => rotation.setAttribute('aria-pressed', String(settings.autoRotate));
  refreshRotation();
  rotation.addEventListener('click', () => {
    settings.autoRotate = !settings.autoRotate;
    applySettings(settings);
    refreshRotation();
  });
}
