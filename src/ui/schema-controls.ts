import type { BuildingParameters } from '../model/parameters';
import type { FamilyControl, FamilySchema } from '../families/schema';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

// Renderizador genérico de controles de família. Cada controle lê e escreve
// parâmetros por funções puras declaradas no schema. Quando os controles
// declaram `group`, são organizados em seções recolhíveis com título — usado
// pelas famílias orgânicas (muitas opções) para não virar uma lista plana.
export function renderFamilyControls(container: HTMLElement, schema: FamilySchema, actions: Actions) {
  const readers: ((parameters: BuildingParameters) => void)[] = [];

  function appendControl(control: FamilyControl, parent: HTMLElement) {
    if (control.kind === 'number') {
      const label = document.createElement('label');
      label.className = 'mushroom-control';
      label.textContent = control.label;
      const input = document.createElement('input');
      input.type = 'number';
      input.id = control.id;
      input.min = String(control.min);
      input.max = String(control.max);
      input.step = String(control.step);
      input.required = true;
      input.className = 'parameter-exact';
      label.append(input);
      parent.append(label);
      input.addEventListener('change', () => {
        if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
          actions.setParameters(control.write(actions.getParameters(), input.valueAsNumber));
        } else input.reportValidity();
      });
      readers.push(parameters => { input.value = String(Number(control.read(parameters).toFixed(3))); });
    } else if (control.kind === 'select') {
      const label = document.createElement('label');
      label.className = 'mushroom-control';
      label.textContent = control.label;
      const select = document.createElement('select');
      select.id = control.id;
      select.className = 'architecture-select';
      for (const option of control.options) select.append(new Option(option.label, option.value));
      label.append(select);
      parent.append(label);
      select.addEventListener('change', () => actions.setParameters(control.write(actions.getParameters(), select.value)));
      readers.push(parameters => { select.value = control.read(parameters); });
    } else {
      const label = document.createElement('label');
      label.className = 'parameter-toggle';
      const text = document.createElement('span');
      text.textContent = control.label;
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = control.id;
      input.className = 'parameter-checkbox';
      label.append(text, input);
      parent.append(label);
      input.addEventListener('change', () => actions.setParameters(control.write(actions.getParameters(), input.checked)));
      readers.push(parameters => { input.checked = control.read(parameters); });
    }
  }

  const hasGroups = schema.controls.some(control => control.group);
  const groupFields = new Map<string, HTMLElement>();
  for (const control of schema.controls) {
    let parent = container;
    if (hasGroups) {
      const groupName = control.group ?? 'Geral';
      let fields = groupFields.get(groupName);
      if (!fields) {
        const section = document.createElement('details');
        section.className = 'inspector-section family-group';
        section.open = true;
        const summary = document.createElement('summary');
        const caret = document.createElement('i');
        caret.className = 'ph-bold ph-caret-down section-caret';
        caret.setAttribute('aria-hidden', 'true');
        const title = document.createElement('span');
        title.className = 'section-title';
        title.textContent = groupName;
        summary.append(caret, title);
        fields = document.createElement('div');
        fields.className = 'section-fields';
        section.append(summary, fields);
        container.append(section);
        groupFields.set(groupName, fields);
      }
      parent = fields;
    }
    appendControl(control, parent);
  }

  return function refresh() {
    const parameters = actions.getParameters();
    for (const read of readers) read(parameters);
  };
}
