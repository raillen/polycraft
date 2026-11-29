import type { BuildingParameters } from '../model/parameters';
import { maximumWindowColumns, setWindowColumnCount, setWindowLayoutEnabled, setWindowSideLink } from '../model/window-layout';
import type { FacadeSide } from '../model/window-layout';
import { elementById, requireElement } from './elements';
import { facadeOptions } from './facade-options';
import { bindExactNumber } from './numeric-parameter';
import { createOptionIcon } from './option-icons';

export function bindWindowLayout(read: () => BuildingParameters, write: (parameters: BuildingParameters) => boolean) {
  const automatic = requireElement('#window-layout-automatic', HTMLInputElement);
  const custom = requireElement('#window-layout-custom', HTMLInputElement);
  const link = requireElement('#window-link-sides', HTMLInputElement);
  const reference = elementById('window-layout-reference');
  const controls = elementById('window-layout-counts');
  const fields = elementById('window-facade-fields');

  function update(parameters: BuildingParameters) {
    if (parameters !== read()) write(parameters);
    refresh();
  }

  const refreshFields = facadeOptions.map(({ side, label, icon }) => {
    const { field, input, error } = createFacadeField(side, label, icon);
    fields.append(field);
    return bindExactNumber(input, error, () => read().windowLayout?.counts[side] ?? 0,
      count => update(setWindowColumnCount(read(), side, count)));
  });

  automatic.addEventListener('change', () => {
    if (automatic.checked) update(setWindowLayoutEnabled(read(), false));
  });
  custom.addEventListener('change', () => {
    if (custom.checked) update(setWindowLayoutEnabled(read(), true));
  });
  link.addEventListener('change', () => update(setWindowSideLink(read(), link.checked)));

  function refresh() {
    const layout = read().windowLayout;
    automatic.checked = !layout;
    custom.checked = Boolean(layout);
    reference.hidden = Boolean(layout);
    controls.hidden = !layout;
    link.checked = layout?.linkSides ?? false;
    for (const refreshField of refreshFields) refreshField();
  }

  return refresh;
}

function createFacadeField(side: FacadeSide, title: string, icon: string) {
  const field = document.createElement('div');
  field.className = 'facade-count-field';
  const input = document.createElement('input');
  input.className = 'parameter-exact';
  input.id = `window-count-${side}`;
  input.type = 'number';
  input.inputMode = 'numeric';
  input.required = true;
  input.min = '0';
  input.max = String(maximumWindowColumns);
  input.step = '1';
  input.setAttribute('aria-describedby', 'window-layout-help');

  const label = document.createElement('label');
  label.htmlFor = input.id;
  label.append(createOptionIcon(icon), title);
  const error = document.createElement('p');
  error.id = `${input.id}-error`;
  error.className = 'parameter-error';
  error.setAttribute('role', 'status');
  field.append(label, input, error);
  return { field, input, error };
}
