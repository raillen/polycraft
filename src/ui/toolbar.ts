import type { ExportFormat } from '../export/studio-export';
import type { ViewportSettings } from '../model/settings';
import type { CameraPreset } from '../rendering/camera';
import { bindActionPopover } from './action-popover';
import { elementById, requireElement } from './elements';

interface ToolbarActions {
  getViewport: () => ViewportSettings;
  toggleViewport: (setting: keyof ViewportSettings) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetCamera: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  resetParameters: () => void;
  randomize: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  loadFile: (file: File) => Promise<void>;
  validateProject: () => void;
  openDiagnostics: () => void;
  exportFile: (format: ExportFormat) => void | Promise<void>;
}

const viewportToggles = [
  { identifier: 'btn-auto-rotate', setting: 'autoRotate' },
  { identifier: 'btn-toggle-grid', setting: 'showGrid' },
  { identifier: 'btn-toggle-wire', setting: 'wireframe' },
  { identifier: 'btn-toggle-diagnostics', setting: 'showDiagnostics' },
  { identifier: 'btn-day-night', setting: 'isNight' },
] as const;

const cameraPresets = ['iso', 'front', 'side', 'back', 'top'] as const satisfies readonly CameraPreset[];

export function bindToolbar(actions: ToolbarActions) {
  const buttons = [
    ['btn-zoom-in', actions.zoomIn],
    ['btn-zoom-out', actions.zoomOut],
    ['btn-cam-reset', actions.resetCamera],
    ['btn-reset-params', actions.resetParameters],
    ['btn-randomize', actions.randomize],
    ['btn-undo', actions.undo],
    ['btn-redo', actions.redo],
  ] as const;
  for (const [identifier, action] of buttons) elementById(identifier).addEventListener('click', action);
  document.getElementById('btn-capture-png')?.addEventListener('click', () => { void actions.exportFile('png'); });

  for (const { identifier, setting } of viewportToggles) {
    elementById(identifier).addEventListener('click', () => {
      actions.toggleViewport(setting);
      refresh();
    });
  }

  bindCameraMenu(actions.setCameraPreset);
  bindFileMenu(actions.loadFile, actions.validateProject, actions.openDiagnostics, actions.exportFile);

  const undoButton = requireElement('#btn-undo', HTMLButtonElement);
  const redoButton = requireElement('#btn-redo', HTMLButtonElement);

  function refresh() {
    const viewport = actions.getViewport();
    document.documentElement.classList.toggle('dark', viewport.isNight);
    for (const { identifier, setting } of viewportToggles) {
      elementById(identifier).setAttribute('aria-pressed', String(viewport[setting]));
    }
    elementById('diagnostics-legend').hidden = !viewport.showDiagnostics;
    elementById('icon-day-night').className = viewport.isNight ? 'ph-bold ph-moon text-amber-300' : 'ph-bold ph-sun text-amber-500';
    undoButton.disabled = !actions.canUndo();
    redoButton.disabled = !actions.canRedo();
  }
  refresh();
  return refresh;
}

function bindCameraMenu(setCameraPreset: (preset: CameraPreset) => void) {
  const trigger = document.getElementById('btn-camera-menu');
  const popover = document.getElementById('camera-popover');
  if (!trigger || !popover) return;
  const close = bindActionPopover(trigger, popover);
  for (const preset of cameraPresets) {
    const button = document.getElementById(`btn-cam-${preset}`);
    button?.addEventListener('click', () => {
      setCameraPreset(preset);
      close(true);
    });
  }
}

function bindFileMenu(
  loadFile: ToolbarActions['loadFile'],
  validateProject: ToolbarActions['validateProject'],
  openDiagnostics: ToolbarActions['openDiagnostics'],
  exportFile: ToolbarActions['exportFile'],
) {
  const trigger = requireElement('#btn-export', HTMLButtonElement);
  const loadButton = requireElement('#btn-load-project', HTMLButtonElement);
  const fileInput = requireElement('#project-file-input', HTMLInputElement);
  const close = bindActionPopover(trigger, elementById('export-options'));
  const formats = ['png', 'project', 'json', 'glb', 'obj', 'html'] as const satisfies readonly ExportFormat[];
  let isBusy = false;

  elementById('btn-open-diagnostics').addEventListener('click', () => {
    close(true);
    openDiagnostics();
  });
  loadButton.addEventListener('click', () => {
    close(true);
    fileInput.value = '';
    fileInput.click();
  });
  elementById('btn-validate-project').addEventListener('click', () => {
    close(true);
    validateProject();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.item(0);
    fileInput.value = '';
    if (!file || isBusy) return;
    isBusy = true;
    trigger.setAttribute('aria-busy', 'true');
    trigger.setAttribute('aria-disabled', 'true');
    loadButton.setAttribute('aria-busy', 'true');
    try {
      await loadFile(file);
    } finally {
      isBusy = false;
      trigger.removeAttribute('aria-busy');
      trigger.removeAttribute('aria-disabled');
      loadButton.removeAttribute('aria-busy');
    }
  });

  for (const format of formats) {
    elementById(`btn-export-${format}`).addEventListener('click', async () => {
      if (isBusy) return;
      close(true);
      isBusy = true;
      trigger.setAttribute('aria-busy', 'true');
      trigger.setAttribute('aria-disabled', 'true');
      try {
        await exportFile(format);
      } finally {
        isBusy = false;
        trigger.removeAttribute('aria-busy');
        trigger.removeAttribute('aria-disabled');
      }
    });
  }
}
