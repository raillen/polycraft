import type { BuildingParameters } from '../model/parameters';
import { capAsymmetryRange, mushroomRanges, normalizeMushroom } from '../model/mushroom-house';
import type { MushroomHouseParameters } from '../model/mushroom-house';
import { elementById } from './elements';
import { bindMushroomDecoration } from './mushroom-decoration-controls';
import { capFinishes, mushroomPalettes, normalizeCapFinish } from '../model/mushroom-palettes';

interface Actions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}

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
  const refreshDecoration = bindMushroomDecoration(architecture,actions);

  function commit<K extends keyof MushroomHouseParameters>(key: K, value: MushroomHouseParameters[K]) {
    const parameters = actions.getParameters();
    if (!parameters.mushroom) return;
    actions.setParameters({ ...parameters, mushroom: normalizeMushroom({ ...parameters.mushroom, [key]: value }) });
    refresh();
  }

  const labels: Record<keyof typeof mushroomRanges, string> = {
    stemRadius: 'Raio do caule (m)', stemHeight: 'Altura do caule (m)', capOverhang: 'Beiral do chapéu (m)',
    capHeight: 'Altura do chapéu (m)', windowCount: 'Quantidade de janelas', seed: 'Semente da decoração',
    widthScale: 'Largura (×)',
    depthScale: 'Profundidade (×)',
    bendX: 'Curvatura lateral (m)',
    bendZ: 'Curvatura frontal (m)',
    twist: 'Torção (°)',
    spotDensity: 'Quantidade de manchas',
    gillCount: 'Quantidade de lamelas',
  };
  const numeric = Object.entries(mushroomRanges).map(([key, range]) => {
    const parameter = key as keyof typeof mushroomRanges;
    const label = document.createElement('label');
    label.className = 'mushroom-control';
    label.textContent = labels[parameter];
    const input = document.createElement('input');
    input.type = 'number';
    input.id = 'mushroom-' + key;
    input.min = String(range.min);
    input.max = String(range.max);
    input.step = String(range.step);
    input.required = true;
    input.className = 'parameter-exact';
    label.append(input);
    fields.append(label);
    input.addEventListener('change', () => {
      if (input.validity.valid && Number.isFinite(input.valueAsNumber)) commit(parameter, input.valueAsNumber);
      else input.reportValidity();
    });
    input.addEventListener('keydown', event => { if (event.key === 'Escape') refresh(); });
    return { parameter, input };
  });
  const detailLabel=document.createElement('label');detailLabel.className='mushroom-control';detailLabel.textContent='Nível de detalhe da malha';
  const detail=document.createElement('select');detail.id='mushroom-detail';detail.className='architecture-select';
  detail.append(new Option('Compacto (LOD simplificado)','compact'),new Option('Padrão','standard'),new Option('Alto detalhe','high'));
  detailLabel.append(detail);fields.append(detailLabel);
  detail.addEventListener('change',()=>commit('detail',detail.value==='compact'||detail.value==='high'?detail.value:'standard'));
  const profileLabel = document.createElement('label');
  profileLabel.className = 'mushroom-control';
  profileLabel.textContent = 'Perfil do chapéu';
  const profile = document.createElement('select');
  profile.id = 'mushroom-capProfile';
  profile.className = 'architecture-select';
  profile.append(new Option('Arredondado', 'rounded'), new Option('Guarda-chuva', 'umbrella'), new Option('Sino', 'bell'), new Option('Cônico', 'conical'));
  profileLabel.append(profile);
  fields.append(profileLabel);
  profile.addEventListener('change', () => commit('capProfile', profile.value === 'umbrella' || profile.value === 'bell' || profile.value === 'conical' ? profile.value : 'rounded'));

  const finishLabel = document.createElement('label');
  finishLabel.className = 'mushroom-control';
  finishLabel.textContent = 'Acabamento do chapéu';
  const finish = document.createElement('select');
  finish.id = 'mushroom-capFinish';
  finish.className = 'architecture-select';
  const finishNames = ['Natural acetinado','Aveludado','Envelhecido','Veios orgânicos','Escamas','Fibroso','Musgoso'];
  for (const [index,value] of capFinishes.entries()) finish.append(new Option(finishNames[index] ?? value,value));
  finishLabel.append(finish);
  fields.append(finishLabel);
  finish.addEventListener('change', () => commit('capFinish', normalizeCapFinish(finish.value)));
  const paletteLabel = document.createElement('label');
  paletteLabel.className='mushroom-control';
  paletteLabel.textContent='Paleta do cogumelo';
  const palette = document.createElement('select');
  palette.id='mushroom-palette'; palette.className='architecture-select';
  palette.append(new Option('Personalizada',''));
  for(const [key,value] of Object.entries(mushroomPalettes)) palette.append(new Option(value.label,key));
  paletteLabel.append(palette); fields.append(paletteLabel);
  palette.addEventListener('change',()=>{
    const parameters=actions.getParameters();
    const selected=mushroomPalettes[palette.value as keyof typeof mushroomPalettes];
    if(!parameters.mushroom||!selected)return;
    actions.setParameters({...parameters,colors:{...parameters.colors,roof:selected.color},mushroom:normalizeMushroom({...parameters.mushroom,capFinish:selected.finish})});
    refresh();
  });

  const asymmetryLabel = document.createElement('label');
  asymmetryLabel.className = 'mushroom-control';
  asymmetryLabel.textContent = 'Assimetria do chapéu';
  const asymmetry = document.createElement('input');
  asymmetry.type = 'number';
  asymmetry.id = 'mushroom-capAsymmetry';
  asymmetry.min = String(capAsymmetryRange.min);
  asymmetry.max = String(capAsymmetryRange.max);
  asymmetry.step = String(capAsymmetryRange.step);
  asymmetry.required = true;
  asymmetry.className = 'parameter-exact';
  asymmetryLabel.append(asymmetry);
  fields.append(asymmetryLabel);
  asymmetry.addEventListener('change', () => {
    if (asymmetry.validity.valid && Number.isFinite(asymmetry.valueAsNumber)) commit('capAsymmetry', asymmetry.valueAsNumber);
    else asymmetry.reportValidity();
  });
  const resetShape = document.createElement('button');
  resetShape.type = 'button';
  resetShape.className = 'architecture-select';
  resetShape.textContent = 'Zerar contorções';
  resetShape.addEventListener('click', () => {
    const parameters = actions.getParameters();
    if (!parameters.mushroom) return;
    actions.setParameters({ ...parameters, mushroom: normalizeMushroom({ ...parameters.mushroom, bendX: 0, bendZ: 0, twist: 0, capAsymmetry: 0 }) });
    refresh();
  });
  fields.append(resetShape);
  const toggles = (['capSpots', 'lanterns', 'chimney'] as const).map(parameter => {
    const label = document.createElement('label');
    label.className = 'parameter-toggle';
    label.textContent = parameter === 'capSpots' ? 'Manchas orgânicas' : parameter === 'chimney' ? 'Chaminé' : 'Lanternas da entrada';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = 'mushroom-' + parameter;
    input.className = 'parameter-checkbox';
    label.append(input);
    fields.append(label);
    input.addEventListener('change', () => commit(parameter, input.checked));
    return { parameter, input };
  });
  function refresh() {
    const mushroom = actions.getParameters().mushroom;
    if (wallTexture) wallTexture.hidden = Boolean(mushroom);
    fields.hidden = !mushroom;
    note.hidden = !mushroom;
    for (const child of [...legacyGeometry, ...legacyArchitecture]) child.hidden = Boolean(mushroom);
    refreshDecoration();
    if (!mushroom) return;
    const values = normalizeMushroom(mushroom);
    for (const { parameter, input } of numeric) input.value = String(Number((values[parameter] ?? 0).toFixed(3)));
    for (const { parameter, input } of toggles) input.checked = values[parameter] === true;
    detail.value = values.detail ?? 'standard';
    profile.value = values.capProfile;
    finish.value = values.capFinish ?? 'natural';
    palette.value=Object.entries(mushroomPalettes).find(([,entry])=>entry.color===actions.getParameters().colors.roof&&entry.finish===finish.value)?.[0]??'';
    asymmetry.value = String(values.capAsymmetry ?? capAsymmetryRange.defaultValue);
  }
  return refresh;
}
