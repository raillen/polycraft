import { syncParametersForRoofType } from '../model/architecture';
import { optionValues } from '../model/parameters';
import type { AssetColors, BuildingParameters } from '../model/parameters';
import { palettes } from '../model/presets';
import { presetCatalog } from '../model/catalog';
import type { PresetName } from '../model/presets';
import type { StudioState } from '../model/studio';
import { bindCatalog } from './catalog';
import { bindArchitectureOptions } from './architecture-options';
import { bindBarnControls } from './barn-controls';
import { bindCafeControls } from './cafe-controls';
import { bindChaletControls } from './chalet-controls';
import { bindBalconySides } from './balcony-sides';
import { bindCustomMaterials } from './custom-materials';
import { elementById } from './elements';
import { bindFacadeWindowOptions } from './facade-window-options';
import { bindHiveControls } from './hive-controls';
import { bindInspectorTabs } from './inspector-tabs';
import { bindNumericParameter } from './numeric-parameter';
import { bindMushroomControls } from './mushroom-controls';
import { bindInspectorAccordions, bindInspectorDrawer } from './panel-interactions';
import { bindParameterAvailability } from './parameter-availability';
import { createOptionIcon, optionIcons } from './option-icons';
import { bindTavernControls } from './tavern-controls';
import { bindWindowLayout } from './window-layout';
import type { ShowToast } from './feedback';

interface InspectorActions {
  getState: () => StudioState;
  setParameters: (parameters: BuildingParameters) => boolean;
  loadPreset: (name: PresetName, preserveAngle: boolean) => Promise<boolean>;
  showToast: ShowToast;
}

type NumericParameter = {
  [Key in keyof BuildingParameters]-?: BuildingParameters[Key] extends number ? Key : never;
}[keyof BuildingParameters];

type CheckboxParameter = {
  [Key in keyof BuildingParameters]-?: BuildingParameters[Key] extends boolean ? Key : never;
}[keyof BuildingParameters];

type OptionParameter = keyof typeof optionValues;

export function bindInspector(actions: InspectorActions) {
  const inspector = elementById('inspector');
  bindInspectorTabs(inspector);
  bindInspectorDrawer(inspector);
  bindInspectorAccordions(inspector);
  const refreshCatalog = bindCatalog(async preset => {
    if (!(await actions.loadPreset(preset, true))) return;
    refresh();
    actions.showToast(`Modelo "${presetCatalog[preset].name}" carregado`);
  });

  const refreshAvailability = bindParameterAvailability();
  const refreshWindows = bindWindowLayout(() => actions.getState().parameters, actions.setParameters);
  const refreshFacadeAccessories = bindFacadeWindowOptions(() => actions.getState().parameters, actions.setParameters);
  const refreshArchitecture = bindArchitectureOptions({
    getParameters: () => actions.getState().parameters,
    setParameters(parameters) {
      const changed = actions.setParameters(parameters);
      const current = actions.getState().parameters;
      refreshAvailability(current);
      syncOptions(options, current);
      for (const refreshControl of controls) refreshControl?.();
      return changed;
    },
  });
  const refreshBalconies = bindBalconySides(() => actions.getState().parameters, parameters => {
    const changed = actions.setParameters(parameters);
    refreshArchitecture();
    return changed;
  });
  const refreshMushroom = bindMushroomControls({ getParameters: () => actions.getState().parameters, setParameters: actions.setParameters });
  const refreshChalet = bindChaletControls({
    getParameters: () => actions.getState().parameters,
    setParameters: parameters => {
      const changed = actions.setParameters(parameters);
      refresh();
      return changed;
    },
  });
  const refreshCafe = bindCafeControls({
    getParameters: () => actions.getState().parameters,
    setParameters: parameters => {
      const changed = actions.setParameters(parameters);
      refresh();
      return changed;
    },
  });
  const refreshBarn = bindBarnControls({
    getParameters: () => actions.getState().parameters,
    setParameters: parameters => {
      const changed = actions.setParameters(parameters);
      refresh();
      return changed;
    },
  });
  const refreshHive = bindHiveControls({
    getParameters: () => actions.getState().parameters,
    setParameters: parameters => {
      const changed = actions.setParameters(parameters);
      refresh();
      return changed;
    },
  });
  const refreshTavern = bindTavernControls({
    getParameters: () => actions.getState().parameters,
    setParameters: parameters => {
      const changed = actions.setParameters(parameters);
      refresh();
      return changed;
    },
  });
  const parameterActions: InspectorActions = {
    ...actions,
    setParameters(parameters) {
      const changed = actions.setParameters(parameters);
      const current = actions.getState().parameters;
      refreshArchitecture();
      refreshFacadeAccessories();
      refreshBalconies();
      refreshAvailability(current);
      for (const refreshControl of controls) refreshControl?.();
      return changed;
    },
  };
  const controls = [...inspector.querySelectorAll<HTMLInputElement>('input[data-param]')]
    .map(input => bindParameter(input, parameterActions));
  const options = inspector.querySelectorAll<HTMLElement>('[data-pill-group]');
  const colors = inspector.querySelectorAll<HTMLInputElement>('input[data-color]');
  const refreshPalettes = bindPalettes(actions, refresh);
  const refreshCustomMaterials = bindCustomMaterials({
    getParameters: () => actions.getState().parameters,
    setParameters: parameterActions.setParameters,
    showToast: actions.showToast,
  });

  function refresh() {
    const state = actions.getState();
    refreshCatalog(state.activePreset, state.isVariation);
    refreshArchitecture();
    refreshMushroom();
    refreshChalet();
    refreshCafe();
    refreshBarn();
    refreshHive();
    refreshTavern();
    refreshAvailability(state.parameters);
    refreshWindows();
    refreshFacadeAccessories();
    refreshBalconies();
    for (const refreshControl of controls) refreshControl?.();
    syncOptions(options, state.parameters);
    syncColors(colors, state.parameters.colors);
    refreshPalettes(state.parameters.colors);
    refreshCustomMaterials();
  }

  for (const group of options) bindOptionGroup(group, parameterActions);
  for (const picker of colors) bindColor(picker, actions, refreshPalettes);
  refresh();
  return refresh;
}

function bindParameter(input: HTMLInputElement, actions: InspectorActions) {
  const parameterName = input.dataset.param;
  const { parameters } = actions.getState();
  if (input.type === 'range' && isNumericParameter(parameters, parameterName)) {
    return bindNumericParameter(input, parameterName, () => actions.getState().parameters[parameterName], value => {
      actions.setParameters({ ...actions.getState().parameters, [parameterName]: value });
    });
  }
  if (input.type === 'checkbox' && isCheckboxParameter(parameters, parameterName)) {
    const refresh = () => { input.checked = actions.getState().parameters[parameterName]; };
    input.addEventListener('change', () => {
      actions.setParameters({ ...actions.getState().parameters, [parameterName]: input.checked });
      refresh();
    });
    return refresh;
  }
}

function bindOptionGroup(group: HTMLElement, actions: InspectorActions) {
  const parameterName = group.dataset.pillGroup;
  if (!isOptionParameter(parameterName)) return;

  for (const button of group.querySelectorAll<HTMLButtonElement>('button[data-value]')) {
    const value = optionValues[parameterName].find(option => option === button.dataset.value);
    if (value === undefined) continue;
    const icons: Partial<Record<string, string>> = optionIcons[parameterName];
    const icon = icons[value];
    if (icon) {
      const label = document.createElement('span');
      label.textContent = button.textContent;
      button.replaceChildren(createOptionIcon(icon), label);
    }
    button.addEventListener('click', () => {
      const { parameters } = actions.getState();
      if (parameters[parameterName] === value) return;
      const nextParameters = parameterName === 'roofType'
        ? syncParametersForRoofType(parameters, value as BuildingParameters['roofType'])
        : { ...parameters, [parameterName]: value };
      if (actions.setParameters(nextParameters)) syncOptions([group], actions.getState().parameters);
    });
  }
}

function bindColor(picker: HTMLInputElement, actions: InspectorActions, refreshPalettes: (colors: AssetColors) => void) {
  picker.addEventListener('input', () => {
    const { parameters } = actions.getState();
    const colorName = picker.dataset.color;
    if (!isColor(parameters.colors, colorName) || !/^#[0-9a-f]{6}$/i.test(picker.value)) return;
    actions.setParameters({ ...parameters, colors: { ...parameters.colors, [colorName]: picker.value } });
    const colors = actions.getState().parameters.colors;
    syncColors([picker], colors);
    refreshPalettes(colors);
  });
}

function bindPalettes(actions: InspectorActions, refresh: () => void) {
  const grid = elementById('palette-grid');
  const choices = palettes.map(palette => {
    const button = document.createElement('button');
    button.className = 'palette-option';
    button.type = 'button';
    const label = document.createElement('span');
    label.textContent = palette.name;
    const swatches = document.createElement('span');
    swatches.className = 'flex items-center gap-1';
    for (const color of Object.values(palette.colors).slice(0, 5)) {
      const swatch = document.createElement('span');
      swatch.className = 'w-4 h-4 rounded-full border border-slate-300/60';
      swatch.style.backgroundColor = color;
      swatch.setAttribute('aria-hidden', 'true');
      swatches.append(swatch);
    }
    button.append(label, swatches);
    button.addEventListener('click', () => {
      if (!actions.setParameters({ ...actions.getState().parameters, colors: { ...palette.colors } })) return;
      refresh();
      actions.showToast(`Paleta "${palette.name}" aplicada`);
    });
    grid.append(button);
    return { button, palette };
  });

  return function refreshPalettes(colors: AssetColors) {
    for (const { button, palette } of choices) {
      const isActive = Object.entries(palette.colors).every(([name, value]) => isColor(colors, name) && colors[name] === value);
      button.setAttribute('aria-pressed', String(isActive));
    }
  };
}

function syncOptions(groups: Iterable<HTMLElement>, parameters: BuildingParameters) {
  for (const group of groups) {
    const parameterName = group.dataset.pillGroup;
    if (!isOptionParameter(parameterName)) continue;
    for (const button of group.querySelectorAll<HTMLButtonElement>('button[data-value]')) {
      const isActive = button.dataset.value === parameters[parameterName];
      button.setAttribute('aria-pressed', String(isActive));
    }
  }
}

function syncColors(pickers: Iterable<HTMLInputElement>, colors: AssetColors) {
  for (const picker of pickers) {
    const key = picker.dataset.color;
    if (!isColor(colors, key)) continue;
    const value = colors[key];
    picker.value = value;
    const readout = picker.closest('.parameter-color')?.querySelector<HTMLElement>('[data-color-hex]');
    if (readout) readout.textContent = value.toUpperCase();
  }
}

function isParameter(parameters: BuildingParameters, key: string | undefined): key is keyof BuildingParameters {
  return key !== undefined && Object.hasOwn(parameters, key);
}

function isNumericParameter(parameters: BuildingParameters, key: string | undefined): key is NumericParameter {
  return isParameter(parameters, key) && typeof parameters[key] === 'number';
}

function isCheckboxParameter(parameters: BuildingParameters, key: string | undefined): key is CheckboxParameter {
  return isParameter(parameters, key) && typeof parameters[key] === 'boolean';
}

function isOptionParameter(key: string | undefined): key is OptionParameter {
  return key !== undefined && Object.hasOwn(optionValues, key);
}

function isColor(colors: AssetColors, key: string | undefined): key is keyof AssetColors {
  return key !== undefined && Object.hasOwn(colors, key);
}
