import type { ExportFormat } from '../export/studio-export';
import type { ViewportSettings } from '../model/settings';
import { bindActionPopover } from './action-popover';
import { elementById, requireElement } from './elements';

interface ToolbarActions {
  getViewport: () => ViewportSettings;
  toggleViewport: (setting: keyof ViewportSettings) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetCamera: () => void;
  resetParameters: () => void;
  randomize: () => void;
  exportFile: (format: ExportFormat) => void | Promise<void>;
}

const viewportToggles = [
  { identifier: 'btn-auto-rotate', setting: 'autoRotate' },
  { identifier: 'btn-toggle-grid', setting: 'showGrid' },
  { identifier: 'btn-toggle-wire', setting: 'wireframe' },
  { identifier: 'btn-toggle-diagnostics', setting: 'showDiagnostics' },
  { identifier: 'btn-day-night', setting: 'isNight' },
] as const;

export function bindToolbar(actions: ToolbarActions) {
  const buttons = [
    ['btn-zoom-in', actions.zoomIn],
    ['btn-zoom-out', actions.zoomOut],
    ['btn-cam-reset', actions.resetCamera],
    ['btn-reset-params', actions.resetParameters],
    ['btn-randomize', actions.randomize],
  ] as const;
  for (const [identifier, action] of buttons) elementById(identifier).addEventListener('click', action);

  for (const { identifier, setting } of viewportToggles) {
    elementById(identifier).addEventListener('click', () => {
      actions.toggleViewport(setting);
      refresh();
    });
  }
  bindExportMenu(actions.exportFile);

  function refresh() {
    const viewport = actions.getViewport();
    for (const { identifier, setting } of viewportToggles) {
      elementById(identifier).setAttribute('aria-pressed', String(viewport[setting]));
    }
    elementById('diagnostics-legend').hidden = !viewport.showDiagnostics;
    elementById('icon-day-night').className = viewport.isNight ? 'ph-bold ph-moon' : 'ph-bold ph-sun';
  }
  refresh();
  return refresh;
}

function bindExportMenu(exportFile: ToolbarActions['exportFile']) {
  const trigger = requireElement('#btn-export', HTMLButtonElement);
  const close = bindActionPopover(trigger, elementById('export-options'));
  const formats = ['glb', 'obj', 'json', 'html'] as const satisfies readonly ExportFormat[];
  let isExporting = false;
  for (const format of formats) {
    elementById(`btn-export-${format}`).addEventListener('click', async () => {
      if (isExporting) return;
      close(true);
      isExporting = true;
      trigger.setAttribute('aria-busy', 'true');
      trigger.setAttribute('aria-disabled', 'true');
      try {
        await exportFile(format);
      } finally {
        isExporting = false;
        trigger.removeAttribute('aria-busy');
        trigger.removeAttribute('aria-disabled');
      }
    });
  }
}
