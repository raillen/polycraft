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
  const glassStyle=document.createElement('select');glassStyle.id='mushroom-stained-glass';glassStyle.className='architecture-select';
  for(const [value,label] of [['none','Vidro padrão'],['amber','Âmbar e mel'],['jewel','Mosaico multicolorido'],['forest','Verde e turquesa']])glassStyle.append(new Option(label,value));
  row('Vitral das janelas',glassStyle);glassStyle.addEventListener('change',()=>commit('stainedGlass',glassStyle.value as MushroomDecoration['stainedGlass']));readers.push(d=>{glassStyle.value=d.stainedGlass??'none'});
  const hardware=document.createElement('select');hardware.id='mushroom-door-hardware';hardware.className='architecture-select';
  for(const [value,label] of [['simple','Simples'],['forged','Ferro forjado'],['brass','Latão ornamental']])hardware.append(new Option(label,value));
  row('Ferragens da porta',hardware);hardware.addEventListener('change',()=>commit('doorHardware',hardware.value as MushroomDecoration['doorHardware']));readers.push(d=>{hardware.value=d.doorHardware??'forged'});
  const theme=document.createElement('select');theme.className='architecture-select';theme.id='mushroom-decor-theme';
  for(const value of decorationOptions.theme)theme.append(new Option(names[value]??value,value));
  row('Tema (aplicar combinação)',theme);readers.push(d=>{theme.value=d.theme});
  theme.addEventListener('change',()=>{const p=actions.getParameters();if(!p.mushroom)return;const key=theme.value as MushroomDecoration['theme'];const preset=mushroomThemes[key];if(!preset)return;actions.setParameters({...p,colors:{...preset.colors},mushroom:{...p.mushroom,capFinish:preset.finish,decoration:normalizeDecoration({...decorationDefaults,...preset.decoration,theme:key})}});refresh()});
  const numericLabels={density:'Densidade de props',moss:'Musgo e raízes',wear:'Desgaste',magic:'Intensidade mágica',doorWidth:'Largura da porta ×',doorHeight:'Altura da porta ×',windowSize:'Tamanho das janelas ×',lanternSize:'Tamanho das lanternas ×',lanternIntensity:'Intensidade das lanternas',chimneyHeight:'Altura da chaminé ×',lanternAngle:'Afastamento das lanternas (rad)',chimneyAngle:'Posição da chaminé (rad)',smokeDensity:'Densidade da fumaça',doorOpening:'Abertura da porta (°)',annexRadius:'Raio do anexo (m)',annexHeight:'Altura do anexo (m)'};
  for(const key of Object.keys(numericLabels) as (keyof typeof numericLabels)[]){
    const input=document.createElement('input');input.type='number';input.className='parameter-exact';input.id='mushroom-decor-'+key;
    const [min,max,step]=decorationRanges[key];input.min=String(min);input.max=String(max);input.step=String(step);input.required=true;
    row(numericLabels[key],input);input.addEventListener('change',()=>{if(input.validity.valid)commit(key,input.valueAsNumber);else input.reportValidity()});readers.push(d=>{input.value=String(d[key]??0)});
  }
  const color=document.createElement('input');color.type='color';color.id='mushroom-decor-lanternColor';row('Cor das lanternas',color);color.addEventListener('change',()=>commit('lanternColor',color.value));readers.push(d=>{color.value=d.lanternColor});
  for(const [key,label] of [['smoke','Fumaça animada'],['gardenProps','Props de jardim'],['awning','Toldo de folha'],['balcony','Deck elevado e acesso'],['annex','Cogumelo secundário habitável'],['roomDivider','Divisória interna (raio ≥ 2,2 m)'],['spiralStairs','Escada curva'],['bridge','Passagem com ponte para anexo'],['roofWindow','Janela na cobertura'],['dormer','Mansarda volumétrica'],['interiorStairs','Escada interna (2 pavimentos, raio ≥ 1,9 m)'],['upperStorey','Segundo pavimento (altura ≥ 4,8 m)']] as const){const input=document.createElement('input');input.type='checkbox';input.id='mushroom-decor-'+key;row(label,input);input.addEventListener('change',()=>commit(key,input.checked));readers.push(d=>{input.checked=d[key]===true});}
  const windowIndex=document.createElement('select');windowIndex.id='mushroom-window-index';windowIndex.className='architecture-select';row('Janela individual',windowIndex);
  const windowStyle=document.createElement('select');windowStyle.id='mushroom-window-style';windowStyle.className='architecture-select';windowStyle.append(new Option('Padrão global',''));for(const value of decorationOptions.window)windowStyle.append(new Option(names[value]??value,value));row('Estilo individual',windowStyle);
  const windowSize=document.createElement('input');windowSize.type='number';windowSize.min='.65';windowSize.max='1.35';windowSize.step='.05';windowSize.id='mushroom-window-size';row('Tamanho individual',windowSize);
  const offset=document.createElement('input');offset.type='number';offset.min='-.12';offset.max='.12';offset.step='.01';offset.id='mushroom-window-offset';row('Deslocamento angular (rad)',offset);
  const curtains=document.createElement('input');curtains.type='checkbox';row('Cortinas',curtains);
  const flowerBox=document.createElement('input');flowerBox.type='checkbox';row('Floreira anexada',flowerBox);
  const skylight=document.createElement('input');skylight.type='checkbox';skylight.id='mushroom-skylight';row('Claraboia no topo',skylight);skylight.addEventListener('change',()=>commit('skylight',skylight.checked));
  function refreshWindow(d:MushroomDecoration){const item=d.windows?.[Number(windowIndex.value)]??{};windowStyle.value=item.style??'';windowSize.value=String(item.size??d.windowSize);offset.value=String(item.offset??0);curtains.checked=item.curtains===true;flowerBox.checked=item.flowerBox===true;}
  function changeWindow(){const p=actions.getParameters();if(!p.mushroom||!windowSize.validity.valid||!offset.validity.valid)return;const d=normalizeDecoration(p.mushroom.decoration);const windows=Array.from({length:p.mushroom.windowCount},(_,i)=>({...d.windows?.[i]}));windows[Number(windowIndex.value)]={style:windowStyle.value?windowStyle.value as MushroomDecoration['window']:undefined,size:windowSize.valueAsNumber,offset:offset.valueAsNumber,curtains:curtains.checked,flowerBox:flowerBox.checked};commit('windows',windows);}
  windowIndex.addEventListener('change',()=>refreshWindow(normalizeDecoration(actions.getParameters().mushroom?.decoration)));for(const input of [windowStyle,windowSize,offset,curtains,flowerBox])input.addEventListener('change',changeWindow);
  function refresh(){const p=actions.getParameters();fields.hidden=!p.mushroom;if(!p.mushroom)return;const d=normalizeDecoration(p.mushroom.decoration);for(const read of readers)read(d);const index=Number(windowIndex.value);windowIndex.replaceChildren(...Array.from({length:p.mushroom.windowCount},(_,i)=>new Option('Janela '+(i+1),String(i))));windowIndex.value=String(Math.min(index,p.mushroom.windowCount-1));refreshWindow(d);skylight.checked=d.skylight===true;}
  return refresh;
}
