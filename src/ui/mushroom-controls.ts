import { mushroomSchema } from '../families/schemas';
import { normalizeMushroom } from '../model/mushroom-house';
import { mushroomPalettes } from '../model/mushroom-palettes';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import { bindMushroomDecoration } from './mushroom-decoration-controls';
import { renderFamilyControls } from './schema-controls';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

// Controles orgânicos renderizados a partir do schema da família.
export function bindMushroomControls(actions: Actions) {
  const geometry = elementById('inspector-geometry');
  const architecture = elementById('inspector-architecture');
  const legacyGeometry = [...geometry.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
  const wallTexture = document.querySelector<HTMLElement>('[data-pill-group="wallTexture"]')?.closest<HTMLElement>('.parameter-field');
  const legacyArchitecture = [...architecture.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
  const fields = document.createElement('section');
  fields.className = 'mushroom-fields inspector-section';
  fields.hidden = true;
  const title = document.createElement('h3');
  title.textContent = 'Forma orgânica';
  title.className = 'font-bold text-sm';
  const intro = document.createElement('p');
  intro.textContent = 'Modele o caule, a cobertura e os vãos curvos da casa.';
  fields.append(title, intro);
  const note = document.createElement('p');
  note.className = 'mushroom-fields inspector-section';
  note.textContent = 'A Casa-cogumelo usa controles próprios na aba Geometria. Cores, materiais, terreno e shaders continuam disponíveis.';
  note.hidden = true;
  geometry.prepend(fields);
  architecture.prepend(note);
  const refreshDecoration = bindMushroomDecoration(architecture, actions);
  const refreshControls = renderFamilyControls(fields, mushroomSchema, actions);

  const paletteLabel = document.createElement('label');
  paletteLabel.className = 'mushroom-control';
  paletteLabel.textContent = 'Paleta do cogumelo';
  const palette = document.createElement('select');
  palette.id = 'mushroom-palette';
  palette.className = 'architecture-select';
  palette.append(new Option('Personalizada', ''));
  for (const [key, value] of Object.entries(mushroomPalettes)) palette.append(new Option(value.label, key));
  paletteLabel.append(palette);
  fields.append(paletteLabel);
  palette.addEventListener('change', () => {
    const parameters = actions.getParameters();
    const selected = mushroomPalettes[palette.value as keyof typeof mushroomPalettes];
    if (!parameters.mushroom || !selected) return;
    actions.setParameters({
      ...parameters,
      colors: { ...parameters.colors, roof: selected.color },
      mushroom: normalizeMushroom({ ...parameters.mushroom, capFinish: selected.finish }),
    });
    refresh();
  });

  const resetShape = document.createElement('button');
  resetShape.type = 'button';
  resetShape.className = 'architecture-select';
  resetShape.textContent = 'Zerar contorções';
  resetShape.addEventListener('click', () => {
    const parameters = actions.getParameters();
    if (!parameters.mushroom) return;
    actions.setParameters({
      ...parameters,
      mushroom: normalizeMushroom({ ...parameters.mushroom, bendX: 0, bendZ: 0, twist: 0, capAsymmetry: 0 }),
    });
    refresh();
  });
  fields.append(resetShape);

  function refresh() {
    const mushroom = actions.getParameters().mushroom;
    if (wallTexture) wallTexture.hidden = Boolean(mushroom);
    fields.hidden = !mushroom;
    note.hidden = !mushroom;
    for (const child of [...legacyGeometry, ...legacyArchitecture]) child.hidden = Boolean(mushroom);
    refreshDecoration();
    if (!mushroom) return;
    refreshControls();
    const values = normalizeMushroom(mushroom);
    palette.value = Object.entries(mushroomPalettes).find(([, entry]) => entry.color === actions.getParameters().colors.roof && entry.finish === values.capFinish)?.[0] ?? '';
  }

  refresh();
  return refresh;
}