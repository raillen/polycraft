import { barnSchema } from '../families/schemas';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import { renderFamilyControls } from './schema-controls';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

// Controles do celeiro renderizados a partir do schema da família.
export function bindBarnControls(actions: Actions) {
  const architecture = elementById('inspector-architecture');
  const section = document.createElement('details');
  section.className = 'inspector-section barn-section';
  section.open = true;
  section.hidden = true;

  const summary = document.createElement('summary');
  const icon = document.createElement('span');
  icon.className = 'section-icon';
  const iconGlyph = document.createElement('i');
  iconGlyph.className = 'ph-bold ph-barn';
  iconGlyph.setAttribute('aria-hidden', 'true');
  icon.append(iconGlyph);
  const heading = document.createElement('span');
  heading.className = 'section-heading';
  const title = document.createElement('span');
  title.className = 'section-title';
  title.textContent = 'Celeiro';
  const description = document.createElement('span');
  description.className = 'section-description';
  description.textContent = 'Silo, porta do feno e travessas';
  heading.append(title, description);
  const caret = document.createElement('i');
  caret.className = 'ph-bold ph-caret-down section-caret';
  caret.setAttribute('aria-hidden', 'true');
  summary.append(icon, heading, caret);

  const fields = document.createElement('div');
  fields.className = 'section-fields';
  const refreshControls = renderFamilyControls(fields, barnSchema, actions);
  section.append(summary, fields);
  architecture.prepend(section);

  function refresh() {
    const parameters = actions.getParameters();
    section.hidden = !parameters.barn;
    if (!parameters.barn) return;
    refreshControls();
  }

  refresh();
  return refresh;
}