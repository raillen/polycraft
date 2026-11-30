import { chaletSchema } from '../families/schemas';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import { renderFamilyControls } from './schema-controls';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

// Controles do chalé renderizados a partir do schema da família.
export function bindChaletControls(actions: Actions) {
  const architecture = elementById('inspector-architecture');
  const section = document.createElement('details');
  section.className = 'inspector-section chalet-section';
  section.open = true;
  section.hidden = true;

  const summary = document.createElement('summary');
  const icon = document.createElement('span');
  icon.className = 'section-icon';
  const iconGlyph = document.createElement('i');
  iconGlyph.className = 'ph-bold ph-mountains';
  iconGlyph.setAttribute('aria-hidden', 'true');
  icon.append(iconGlyph);
  const heading = document.createElement('span');
  heading.className = 'section-heading';
  const title = document.createElement('span');
  title.className = 'section-title';
  title.textContent = 'Chalé de montanha';
  const description = document.createElement('span');
  description.className = 'section-description';
  description.textContent = 'Variante, beirais, cumeeira e fundação';
  heading.append(title, description);
  const caret = document.createElement('i');
  caret.className = 'ph-bold ph-caret-down section-caret';
  caret.setAttribute('aria-hidden', 'true');
  summary.append(icon, heading, caret);

  const fields = document.createElement('div');
  fields.className = 'section-fields';
  const refreshControls = renderFamilyControls(fields, chaletSchema, actions);
  section.append(summary, fields);
  architecture.prepend(section);

  function refresh() {
    const parameters = actions.getParameters();
    section.hidden = !parameters.chalet;
    if (!parameters.chalet) return;
    refreshControls();
  }

  refresh();
  return refresh;
}