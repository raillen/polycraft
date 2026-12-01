import { setFacadeWindowOption } from '../model/facade-window-options';
import type { FacadeWindowOptions } from '../model/facade-window-options';
import type { BuildingParameters } from '../model/parameters';
import type { FacadeSide } from '../model/window-layout';
import { elementById, requireElement } from './elements';
import { facadeOptions } from './facade-options';
import { createOptionIcon } from './option-icons';

const shutterChoices = { none: 'Sem venezianas', open: 'Abertas', ajar: 'Entreabertas', closed: 'Fechadas' };
const placementChoices = { on: 'Instalar', off: 'Remover' };
const lightChoices = { on: 'Ligada', off: 'Desligada' };

export function bindFacadeWindowOptions(read: () => BuildingParameters, write: (parameters: BuildingParameters) => boolean) {
  const choices = elementById('facade-accessory-sides');
  const shutters = requireElement('#facade-accessory-shutters', HTMLSelectElement);
  const planter = requireElement('#facade-accessory-planter', HTMLSelectElement);
  const glow = requireElement('#facade-accessory-glow', HTMLSelectElement);
  const planterNote = elementById('facade-accessory-planter-note');
  let selectedSide: FacadeSide = 'front';

  function refresh() {
    const parameters = read();
    const overrides = parameters.facadeWindowOptions?.[selectedSide];
    shutters.value = overrides?.shutters ?? '';
    planter.value = formatToggle(overrides?.hasFlowerBoxes);
    glow.value = formatToggle(overrides?.windowGlow);
    planter.disabled = parameters.windowType === 'round';
    planterNote.hidden = !planter.disabled;
  }

  for (const { side, label, icon } of facadeOptions) {
    const tile = document.createElement('label');
    tile.className = 'choice-tile';
    const input = document.createElement('input');
    input.type = 'radio';
    input.className = 'sr-only';
    input.name = 'facade-accessory-side';
    input.value = side;
    input.checked = side === selectedSide;
    input.addEventListener('change', () => {
      if (!input.checked) return;
      selectedSide = side;
      refresh();
    });
    const title = document.createElement('span');
    title.textContent = label;
    tile.append(input, createOptionIcon(icon), title);
    choices.append(tile);
  }

  function update<Key extends keyof FacadeWindowOptions>(key: Key, value: FacadeWindowOptions[Key] | undefined) {
    const parameters = read();
    const updated = setFacadeWindowOption(parameters, selectedSide, key, value);
    if (updated !== parameters) write(updated);
    refresh();
  }
  appendChoices(shutters, shutterChoices);
  appendChoices(planter, placementChoices);
  appendChoices(glow, lightChoices);
  shutters.addEventListener('change', () => {
    const { value } = shutters;
    if (value === 'none' || value === 'open' || value === 'ajar' || value === 'closed' || value === '') {
      update('shutters', value || undefined);
    }
  });
  planter.addEventListener('change', () => update('hasFlowerBoxes', parseToggle(planter.value)));
  glow.addEventListener('change', () => update('windowGlow', parseToggle(glow.value)));
  return refresh;
}

function appendChoices(select: HTMLSelectElement, labels: Readonly<Record<string, string>>) {
  select.append(new Option('Usar padrão', ''));
  for (const [value, label] of Object.entries(labels)) select.append(new Option(label, value));
}

function formatToggle(value: boolean | undefined) {
  return value === undefined ? '' : value ? 'on' : 'off';
}

function parseToggle(value: string) {
  return value === 'on' ? true : value === 'off' ? false : undefined;
}
