import { hiveSchema } from '../families/schemas';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import { renderFamilyControls } from './schema-controls';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

// Controles da casa-colmeia renderizados a partir do schema da família.
// Como a casa-cogumelo, a colmeia não usa o envelope retangular: os campos
// legados de Geometria e Arquitetura ficam ocultos enquanto ela está ativa.
export function bindHiveControls(actions: Actions) {
  const geometry = elementById('inspector-geometry');
  const architecture = elementById('inspector-architecture');
  // Seções dinâmicas de outras famílias não entram na lista de campos legados:
  // cada família gerencia a própria visibilidade.
  const dynamicSectionClasses = ['mushroom-fields', 'hive-fields', 'chalet-section', 'cafe-section', 'barn-section'];
  const isLegacy = (child: Element): child is HTMLElement =>
    child instanceof HTMLElement && !dynamicSectionClasses.some(name => child.classList.contains(name));
  const legacyGeometry = [...geometry.children].filter(isLegacy);
  const legacyArchitecture = [...architecture.children].filter(isLegacy);
  const wallTexture = document.querySelector<HTMLElement>('[data-pill-group="wallTexture"]')?.closest<HTMLElement>('.parameter-field');

  const fields = document.createElement('section');
  fields.className = 'hive-fields inspector-section';
  fields.hidden = true;
  const title = document.createElement('h3');
  title.textContent = 'Forma da colmeia';
  title.className = 'font-bold text-sm';
  const intro = document.createElement('p');
  intro.textContent = 'Modele as células hexagonais de frente, a profundidade e as fachadas (vidro, ripado, brise, jardim).';
  fields.append(title, intro);
  geometry.prepend(fields);

  const note = document.createElement('p');
  note.className = 'hive-fields inspector-section';
  note.textContent = 'A Casa-colmeia usa controles próprios na aba Geometria. Cores, materiais, terreno e shaders continuam disponíveis.';
  note.hidden = true;
  architecture.prepend(note);

  const refreshControls = renderFamilyControls(fields, hiveSchema, actions);

  function refresh() {
    const parameters = actions.getParameters();
    const hive = parameters.hive;
    if (wallTexture) wallTexture.hidden = Boolean(hive) || Boolean(parameters.mushroom);
    fields.hidden = !hive;
    note.hidden = !hive;
    // Só oculta quando ativa; ao desativar, o refresh da casa-cogumelo (que roda
    // antes) já restaurou a visibilidade dos campos legados compartilhados.
    if (hive) for (const child of [...legacyGeometry, ...legacyArchitecture]) child.hidden = true;
    if (!hive) return;
    refreshControls();
  }

  refresh();
  return refresh;
}
