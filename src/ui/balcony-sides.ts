import { setBalconySide, setBalconySidesEnabled } from '../model/balcony-sides';
import type { BuildingParameters } from '../model/parameters';
import { elementById, requireElement } from './elements';
import { facadeOptions } from './facade-options';
import { createOptionIcon } from './option-icons';

export function bindBalconySides(read: () => BuildingParameters, write: (parameters: BuildingParameters) => boolean) {
  const preset = requireElement('#balcony-mode-preset', HTMLInputElement);
  const bySide = requireElement('#balcony-mode-by-side', HTMLInputElement);
  const presetControls = elementById('balcony-preset-controls');
  const sideControls = elementById('balcony-side-controls');
  const groundNote = elementById('balcony-ground-note');
  const sideGroup = elementById('balcony-facade-fields');

  const fields = facadeOptions.map(({ side, label, icon }) => {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `balcony-side-${side}`;
    input.className = 'sr-only';
    const tile = document.createElement('label');
    tile.className = 'feature-tile';
    tile.htmlFor = input.id;
    const text = document.createElement('span');
    text.textContent = label;
    tile.append(input, createOptionIcon(icon), text);
    sideGroup.append(tile);
    input.addEventListener('change', () => update(setBalconySide(read(), side, input.checked)));
    return { input, side };
  });

  preset.addEventListener('change', () => {
    if (preset.checked) update(setBalconySidesEnabled(read(), false));
  });
  bySide.addEventListener('change', () => {
    if (bySide.checked) update(setBalconySidesEnabled(read(), true));
  });

  function update(parameters: BuildingParameters) {
    if (parameters !== read()) write(parameters);
    refresh();
  }

  function refresh() {
    const { balconySides, floors } = read();
    preset.checked = balconySides === undefined;
    bySide.checked = balconySides !== undefined;
    presetControls.hidden = bySide.checked;
    sideControls.hidden = preset.checked;
    groundNote.hidden = floors > 1;
    for (const { input, side } of fields) {
      input.checked = balconySides?.includes(side) ?? false;
      input.disabled = floors === 1 && side !== 'front';
    }
  }

  return refresh;
}
