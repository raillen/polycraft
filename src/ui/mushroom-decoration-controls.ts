import { decorationDefaults, decorationOptions, decorationRanges, normalizeDecoration, mushroomThemes } from '../model/mushroom-decoration';
import type { MushroomDecoration, DecorationKey } from '../model/mushroom-decoration';
import type { BuildingParameters } from '../model/parameters';
interface Actions { getParameters:()=>BuildingParameters; setParameters:(p:BuildingParameters)=>boolean }
const labels: Record<DecorationKey,string>={door:'Porta',window:'Janela',lantern:'Lanterna',chimney:'Chaminé',theme:'Tema'};
const names:Record<string,string>={arched:'Arqueada',round:'Circular',pointed:'Ogival',crooked:'Assimétrica',double:'Dupla',leaf:'Folha',stained:'Vitral',roots:'Raízes',runic:'Rúnica',oval:'Oval',gothic:'Gótica',diamond:'Losangular',shutters:'Venezianas',rose:'Rosácea',bay:'Saliente',iron:'Ferro',branch:'Galho',crystal:'Cristal',mushroom:'Cogumelo',firefly:'Vaga-lumes',post:'Poste',stone:'Pedra',curved:'Curvada',spiral:'Espiral',copper:'Cobre',organic:'Orgânica',ornate:'Ornamentada',forest:'Forest Cottage',witch:'Witch House',elven:'Elven Residence',bio:'Bioluminescent',steam:'Steampunk',ruins:'Ancient Ruins',winter:'Winter Cottage',alien:'Alien Habitat'};
export function bindMushroomDecoration(panel:HTMLElement,actions:Actions){
  const fields=document.createElement('section'); fields.className='mushroom-fields inspector-section'; fields.hidden=true;
  const title=document.createElement('h3'); title.textContent='Arquitetura e decoração';title.className='font-bold text-sm';fields.append(title);panel.append(fields);
  const readers:((d:MushroomDecoration)=>void)[]=[];
  function commit<K extends keyof MushroomDecoration>(key:K,value:MushroomDecoration[K]){
    const p=actions.getParameters();if(!p.mushroom)return;
    const decoration=normalizeDecoration({...p.mushroom.decoration,[key]:value});
    actions.setParameters({...p,mushroom:{...p.mushroom,decoration}});refresh();
  }
  function row(label:string,input:HTMLElement){const l=document.createElement('label');l.className='mushroom-control';l.textContent=label;l.append(input);fields.append(l);}
  for(const key of ['door','window','lantern','chimney'] as const){
    const select=document.createElement('select');select.className='architecture-select';select.id='mushroom-decor-'+key;
    for(const value of decorationOptions[key])select.append(new Option(names[value]??value,value));
    row(labels[key],select);select.addEventListener('change',()=>commit(key,select.value as MushroomDecoration[typeof key]));readers.push(d=>{select.value=d[key]});
  }
  const theme=document.createElement('select');theme.className='architecture-select';theme.id='mushroom-decor-theme';
  for(const value of decorationOptions.theme)theme.append(new Option(names[value]??value,value));
  row('Tema (aplicar combinação)',theme);readers.push(d=>{theme.value=d.theme});
  theme.addEventListener('change',()=>{const p=actions.getParameters();if(!p.mushroom)return;const key=theme.value as MushroomDecoration['theme'];const preset=mushroomThemes[key];if(!preset)return;actions.setParameters({...p,colors:{...preset.colors},mushroom:{...p.mushroom,capFinish:preset.finish,decoration:normalizeDecoration({...decorationDefaults,...preset.decoration,theme:key})}});refresh()});
  const numericLabels={density:'Densidade de props',moss:'Musgo e raízes',wear:'Desgaste',magic:'Intensidade mágica',doorWidth:'Largura da porta ×',doorHeight:'Altura da porta ×',windowSize:'Tamanho das janelas ×',lanternSize:'Tamanho das lanternas ×',lanternIntensity:'Intensidade das lanternas',chimneyHeight:'Altura da chaminé ×'};
  for(const key of Object.keys(numericLabels) as (keyof typeof numericLabels)[]){
    const input=document.createElement('input');input.type='number';input.className='parameter-exact';input.id='mushroom-decor-'+key;
    const [min,max,step]=decorationRanges[key];input.min=String(min);input.max=String(max);input.step=String(step);input.required=true;
    row(numericLabels[key],input);input.addEventListener('change',()=>{if(input.validity.valid)commit(key,input.valueAsNumber);else input.reportValidity()});readers.push(d=>{input.value=String(d[key])});
  }
  const color=document.createElement('input');color.type='color';color.id='mushroom-decor-lanternColor';row('Cor das lanternas',color);color.addEventListener('change',()=>commit('lanternColor',color.value));readers.push(d=>{color.value=d.lanternColor});
  for(const [key,label] of [['smoke','Fumaça animada'],['gardenProps','Props de jardim'],['awning','Toldo de folha'],['balcony','Deck elevado e acesso'],['annex','Cogumelo secundário']] as const){const input=document.createElement('input');input.type='checkbox';input.id='mushroom-decor-'+key;row(label,input);input.addEventListener('change',()=>commit(key,input.checked));readers.push(d=>{input.checked=d[key]});}
  function refresh(){const p=actions.getParameters();fields.hidden=!p.mushroom;if(p.mushroom)for(const read of readers)read(normalizeDecoration(p.mushroom.decoration));}
  return refresh;
}
