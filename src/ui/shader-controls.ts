import type { RenderQuality, ShaderMode, ShaderSettings } from '../model/settings';
import { shaderDefinitions } from '../rendering/shaders';
import { elementById, requireElement } from './elements';
import type { ShowToast } from './feedback';
import { bindActionPopover } from './action-popover';

interface ShaderActions {
  getShader: () => ShaderSettings;
  getViewport: () => { renderQuality: RenderQuality };
  selectShader: (mode: ShaderMode) => boolean;
  setShaderValue: (setting: ShaderNumber, value: number) => void;
  setAmbientOcclusion: (enabled: boolean) => void;
  setRenderQuality: (quality: RenderQuality) => void;
  showToast: ShowToast;
}

type ShaderNumber = Exclude<keyof ShaderSettings, 'mode' | 'ambientOcclusion'>;
type ShaderStage = 'vertexSource' | 'fragmentSource';

const sliders = [
  { setting: 'celBands', identifier: 'cel-bands', format: (value: number) => String(value) },
  { setting: 'outlineWidth', identifier: 'outline-width', format: (value: number) => value.toFixed(3) },
  { setting: 'rimPower', identifier: 'rim-power', format: (value: number) => value.toFixed(2) },
  { setting: 'sunAngle', identifier: 'sun-angle', format: (value: number) => `${value}°` },
] as const;

const rimSupportedModes = new Set<ShaderMode>(['toon', 'comic', 'clay', 'blueprint', 'holo', 'xray', 'sketch', 'dither']);

export function bindShaderControls(actions: ShaderActions) {
  const closePopover = bindActionPopover(elementById('btn-shader-menu'), elementById('shader-popover'),
    '[data-shader-id][aria-pressed="true"]');
  const refreshOptions = bindShaderOptions(actions);
  const refreshSliders = bindSliders(actions);
  const refreshAmbientOcclusion = bindAmbientOcclusion(actions);
  const refreshRenderQuality = bindRenderQuality(actions);
  bindSourceInspector(actions, closePopover);
  return () => {
    refreshOptions();
    refreshSliders();
    refreshAmbientOcclusion();
    refreshRenderQuality();
  };
}

function bindShaderOptions(actions: ShaderActions) {
  const container = elementById('shader-options');
  const modes = Object.keys(shaderDefinitions).filter(isShaderMode);
  const buttons = modes.map(mode => {
    const button = createShaderButton(mode);
    button.addEventListener('click', () => {
      if (actions.selectShader(mode)) refresh();
    });
    container.append(button);
    return { mode, button };
  });

  function refresh() {
    const { mode } = actions.getShader();
    const definition = shaderDefinitions[mode];
    elementById('active-shader-label').textContent = definition.name;
    elementById('ctrl-cel-bands').hidden = mode !== 'toon' && mode !== 'comic';
    elementById('ctrl-outline-width').hidden = !definition.usesOutline;
    const rimControl = document.getElementById('ctrl-rim-power');
    if (rimControl) rimControl.hidden = !rimSupportedModes.has(mode);
    const ps1Note = document.getElementById('ctrl-ps1-spec');
    if (ps1Note) ps1Note.hidden = mode !== 'retroPs1';
    const ambientOcclusionControl = elementById('ctrl-ambient-occlusion');
    ambientOcclusionControl.hidden = !definition.supportsSsao;
    ambientOcclusionControl.style.display = definition.supportsSsao ? '' : 'none';
    for (const entry of buttons) {
      const selected = entry.mode === mode;
      entry.button.setAttribute('aria-pressed', String(selected));
    }
  }
  refresh();
  return refresh;
}

function isShaderMode(value: string): value is ShaderMode {
  return Object.hasOwn(shaderDefinitions, value);
}

function createShaderButton(mode: ShaderMode) {
  const definition = shaderDefinitions[mode];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'shader-opt-btn';
  button.dataset.shaderId = mode;
  button.title = definition.subtitle;
  const icon = document.createElement('i');
  icon.className = `ph-bold ${definition.icon} shader-opt-icon`;
  icon.setAttribute('aria-hidden', 'true');
  const title = document.createElement('span');
  title.className = 'shader-opt-title';
  title.textContent = definition.name;
  const check = document.createElement('i');
  check.className = 'ph-bold ph-check shader-opt-check';
  check.setAttribute('aria-hidden', 'true');
  button.append(icon, title, check);
  return button;
}

function bindSliders(actions: ShaderActions) {
  const controls = sliders.map(({ setting, identifier, format }) => {
    const slider = requireElement(`#shader-${identifier}`, HTMLInputElement);
    const readout = elementById(`val-${identifier}`);
    slider.addEventListener('input', () => {
      const value = slider.valueAsNumber;
      if (!Number.isFinite(value)) return;
      actions.setShaderValue(setting, value);
      readout.textContent = format(value);
    });
    return { setting, slider, readout, format };
  });
  function refresh() {
    const settings = actions.getShader();
    for (const { setting, slider, readout, format } of controls) {
      slider.value = String(settings[setting]);
      readout.textContent = format(settings[setting]);
    }
  }
  refresh();
  return refresh;
}

function bindAmbientOcclusion(actions: ShaderActions) {
  const checkbox = requireElement('#shader-ambient-occlusion', HTMLInputElement);
  checkbox.addEventListener('change', () => actions.setAmbientOcclusion(checkbox.checked));
  return () => { checkbox.checked = actions.getShader().ambientOcclusion; };
}

function bindRenderQuality(actions: ShaderActions) {
  const select = requireElement('#render-quality', HTMLSelectElement);
  select.addEventListener('change', () => actions.setRenderQuality(select.value as RenderQuality));
  return () => { select.value = actions.getViewport().renderQuality; };
}

function bindSourceInspector(actions: ShaderActions, closePopover: () => void) {
  const modal = requireElement('#glsl-modal', HTMLDialogElement);
  const display = elementById('glsl-code-display');
  const copyLabel = elementById('glsl-copy-label');
  const tabs = [
    { button: elementById('tab-frag'), stage: 'fragmentSource' },
    { button: elementById('tab-vert'), stage: 'vertexSource' },
  ] as const;
  let stage: ShaderStage = 'fragmentSource';

  function refresh() {
    const definition = shaderDefinitions[actions.getShader().mode];
    const nativeMaterial = definition.nativeMaterial;
    elementById('glsl-modal-title').textContent = nativeMaterial ? `Material nativo: ${definition.name}` : `Shader GLSL: ${definition.name}`;
    elementById('glsl-modal-subtitle').textContent = nativeMaterial
      ? 'Material Three.js com shader gerado pelo renderer'
      : 'Vertex & Fragment Shader em execução na GPU';
    display.textContent = nativeMaterial
      ? `${nativeMaterial}\n\n${definition.description ?? ''}`
      : definition[stage].trim();
    copyLabel.textContent = 'Copiar';
    for (const tab of tabs) {
      tab.button.setAttribute('aria-pressed', String(tab.stage === stage));
      if (tab.button instanceof HTMLButtonElement) tab.button.disabled = Boolean(nativeMaterial);
    }
  }

  for (const tab of tabs) {
    tab.button.addEventListener('click', () => {
      stage = tab.stage;
      refresh();
    });
  }
  elementById('btn-view-glsl').addEventListener('click', () => {
    closePopover();
    refresh();
    modal.showModal();
  });
  elementById('btn-close-glsl').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => elementById('btn-shader-menu').focus());
  elementById('btn-copy-glsl').addEventListener('click', async () => {
    try {
      await copyShaderSource(modal, display.textContent ?? '');
      copyLabel.textContent = 'Copiado';
      actions.showToast('Código GLSL copiado!');
    } catch {
      copyLabel.textContent = 'Tentar copiar';
      actions.showToast('Falha ao copiar o código GLSL', true);
    }
  });
}

async function copyShaderSource(modal: HTMLDialogElement, source: string) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(source);
    return;
  }

  // The Clipboard API is unavailable when the editor is served from a non-secure local address.
  const selectedElement = document.activeElement;
  const selection = document.createElement('textarea');
  selection.value = source;
  selection.className = 'fixed opacity-0';
  modal.append(selection);
  try {
    selection.select();
    if (!document.execCommand('copy')) throw new Error('O navegador recusou a cópia.');
  } finally {
    selection.remove();
    if (selectedElement instanceof HTMLElement) selectedElement.focus();
  }
}
