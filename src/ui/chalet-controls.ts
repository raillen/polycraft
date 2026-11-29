import { chaletVariants, normalizeChalet } from '../model/chalet';
import type { ChaletParameters, ChaletVariant } from '../model/chalet';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

const variantNames: Record<ChaletVariant, string> = {
  alpine: 'Alpino',
  aFrame: 'A-frame',
  refuge: 'Refúgio',
};

const toggleLabels = [
  { key: 'hasEaveBrackets', label: 'Suportes do beiral' },
  { key: 'hasGableWindow', label: 'Janela da cumeeira' },
  { key: 'stoneFoundation', label: 'Fundação de pedra' },
] as const satisfies readonly { key: keyof ChaletParameters; label: string }[];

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

  const variantLabel = document.createElement('label');
  variantLabel.className = 'mushroom-control';
  variantLabel.textContent = 'Variante do chalé';
  const variant = document.createElement('select');
  variant.id = 'chalet-variant';
  variant.className = 'architecture-select';
  for (const value of chaletVariants) variant.append(new Option(variantNames[value], value));
  variantLabel.append(variant);
  fields.append(variantLabel);

  const toggleGrid = document.createElement('div');
  toggleGrid.className = 'toggle-grid';
  const toggles = toggleLabels.map(({ key, label }) => {
    const toggle = document.createElement('label');
    toggle.className = 'parameter-toggle';
    const text = document.createElement('span');
    text.className = 'font-medium text-slate-700';
    text.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `chalet-${key}`;
    input.className = 'parameter-checkbox';
    toggle.append(text, input);
    toggleGrid.append(toggle);
    input.addEventListener('change', () => commit({ [key]: input.checked } as Partial<ChaletParameters>));
    return { key, input };
  });
  fields.append(toggleGrid);
  section.append(summary, fields);
  architecture.prepend(section);

  function commit(patch: Partial<ChaletParameters>) {
    const parameters = actions.getParameters();
    if (!parameters.chalet) return;
    const chalet = normalizeChalet({ ...parameters.chalet, ...patch });
    const next: BuildingParameters = { ...parameters, chalet };
    if (patch.variant) next.roofType = patch.variant === 'aFrame' ? 'aFrame' : 'gable';
    actions.setParameters(next);
    refresh();
  }

  variant.addEventListener('change', () => {
    if (chaletVariants.includes(variant.value as ChaletVariant)) commit({ variant: variant.value as ChaletVariant });
  });

  function refresh() {
    const parameters = actions.getParameters();
    section.hidden = !parameters.chalet;
    if (!parameters.chalet) return;
    variant.value = parameters.chalet.variant;
    for (const { key, input } of toggles) input.checked = parameters.chalet[key] === true;
  }

  refresh();
  return refresh;
}