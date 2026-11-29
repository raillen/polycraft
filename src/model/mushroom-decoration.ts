export const decorationOptions = {
  door: ['arched','round','pointed','crooked','double','leaf','stained','roots','runic'],
  window: ['arched','round','oval','gothic','diamond','shutters','rose','leaf','bay'],
  lantern: ['iron','branch','crystal','mushroom','firefly','post'],
  chimney: ['stone','curved','spiral','copper','organic','ornate'],
  theme: ['forest','witch','elven','bio','steam','ruins','winter','alien'],
} as const;
export type DecorationKey = keyof typeof decorationOptions;
export type DecorationStyle<K extends DecorationKey> = typeof decorationOptions[K][number];
export interface MushroomWindowOverride {
  style?: DecorationStyle<'window'>; size?: number; offset?: number; curtains?: boolean; flowerBox?: boolean;
}
export interface MushroomDecoration {
  door: DecorationStyle<'door'>;
  window: DecorationStyle<'window'>;
  lantern: DecorationStyle<'lantern'>;
  chimney: DecorationStyle<'chimney'>;
  theme: DecorationStyle<'theme'>;
  density: number; moss: number; wear: number; magic: number;
  doorWidth: number; doorHeight: number; windowSize: number;
  lanternSize: number; chimneyHeight: number; lanternIntensity: number; lanternColor: string;
  windows?: MushroomWindowOverride[];
  stainedGlass?: 'none' | 'amber' | 'jewel' | 'forest';
  doorHardware?: 'simple' | 'forged' | 'brass';
  skylight?: boolean;
  roofWindow?: boolean;
  dormer?: boolean;
  interiorStairs?: boolean;
  upperStorey?: boolean;
  roomDivider?: boolean;
  annexRadius?: number;
  annexHeight?: number;
  doorOpening?: number;
  spiralStairs?: boolean;
  bridge?: boolean;
  lanternAngle?: number;
  chimneyAngle?: number;
  smokeDensity?: number;
  balcony: boolean; awning: boolean; annex: boolean; smoke: boolean; gardenProps: boolean;
}
export const decorationDefaults: Readonly<MushroomDecoration> = {
  stainedGlass: 'none', doorHardware: 'forged',
  door: 'arched', window: 'arched', lantern: 'iron', chimney: 'stone', theme: 'forest',
  density: .55, moss: .25, wear: .15, magic: .1, doorWidth: 1, doorHeight: 1, windowSize: 1,
  lanternSize: 1, chimneyHeight: 1, lanternIntensity: .8, lanternColor: '#ffd88a', balcony: false, awning: false, annex: false, smoke: false, gardenProps: false, skylight:false, roofWindow:false, dormer:false, interiorStairs:false, upperStorey:false, roomDivider:false, annexRadius:1.3, annexHeight:2.5, doorOpening:0, spiralStairs:false, bridge:false, lanternAngle:.56, chimneyAngle:-1.2, smokeDensity:.5,
};
export const decorationRanges = {
  density: [0,1,.05], moss: [0,1,.05], wear: [0,1,.05], magic: [0,1,.05],
  doorWidth: [.7,1.4,.05], doorHeight: [.7,1.25,.05], windowSize: [.65,1.35,.05],
  lanternSize: [.65,1.5,.05], chimneyHeight: [.65,1.7,.05], lanternIntensity: [0,1,.05], lanternAngle:[.48,.68,.01], chimneyAngle:[-3.14,3.14,.01], smokeDensity:[0,1,.05], doorOpening:[0,75,5], annexRadius:[1.1,1.8,.05], annexHeight:[2.3,3.2,.05],
} as const;
export function normalizeDecoration(input?: Partial<MushroomDecoration>): MushroomDecoration {
  const result = {...decorationDefaults};
  function setStyle<K extends DecorationKey>(key: K) {
    const value = input?.[key];
    if (typeof value === 'string' && (decorationOptions[key] as readonly string[]).includes(value)) result[key] = value as MushroomDecoration[K];
  }
  for (const key of Object.keys(decorationOptions) as DecorationKey[]) setStyle(key);
  for (const key of Object.keys(decorationRanges) as (keyof typeof decorationRanges)[]) {
    const value = input?.[key], [min,max] = decorationRanges[key];
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = Math.max(min,Math.min(max,value));
  }
  for (const key of ['balcony','awning','annex','smoke','gardenProps'] as const) {
    if (typeof input?.[key] === 'boolean') result[key] = input[key];
  }
  if (typeof input?.lanternColor==='string' && /^#[0-9a-f]{6}$/i.test(input.lanternColor)) result.lanternColor=input.lanternColor;
  result.stainedGlass = input?.stainedGlass === 'amber' || input?.stainedGlass === 'jewel' || input?.stainedGlass === 'forest' ? input.stainedGlass : 'none';
  result.doorHardware = input?.doorHardware === 'simple' || input?.doorHardware === 'brass' ? input.doorHardware : 'forged';
  result.skylight = input?.skylight === true;
  result.roofWindow = input?.roofWindow === true;
  result.dormer = input?.dormer === true;
  result.interiorStairs = input?.interiorStairs === true;
  result.upperStorey = input?.upperStorey === true;
  result.roomDivider = input?.roomDivider === true;
  result.spiralStairs = input?.spiralStairs === true;
  result.bridge = input?.bridge === true;
  if(Array.isArray(input?.windows)) result.windows=input.windows.slice(0,6).map(entry=>{
    const window:MushroomWindowOverride={};
    if(entry && typeof entry==='object') {
      if(entry.style && decorationOptions.window.includes(entry.style)) window.style=entry.style;
      if(typeof entry.size==='number'&&Number.isFinite(entry.size))window.size=Math.max(.65,Math.min(1.35,entry.size));
      if(typeof entry.offset==='number'&&Number.isFinite(entry.offset))window.offset=Math.max(-.12,Math.min(.12,entry.offset));
      if(typeof entry.curtains==='boolean')window.curtains=entry.curtains;
      if(typeof entry.flowerBox==='boolean')window.flowerBox=entry.flowerBox;
    }
    return window;
  });
  return result;
}

export const mushroomThemes: Record<DecorationStyle<'theme'>,{ colors:Record<'wall'|'accent'|'roof'|'frame'|'door'|'glass',string>; decoration:Partial<MushroomDecoration>; finish:'natural'|'velvet'|'weathered' }> = {
  forest:{colors:{wall:'#f0dfbb',accent:'#9b8262',roof:'#a64230',frame:'#5c3828',door:'#9b572e',glass:'#a9d8cf'},decoration:{door:'arched',window:'shutters',lantern:'iron',chimney:'stone',moss:.35,magic:.1,wear:.15},finish:'natural'},
  witch:{colors:{wall:'#d3c3ac',accent:'#66576e',roof:'#53345e',frame:'#342530',door:'#744936',glass:'#b99ce4'},decoration:{door:'runic',window:'gothic',lantern:'crystal',chimney:'curved',magic:.65,moss:.4,smoke:true},finish:'weathered'},
  elven:{colors:{wall:'#e3e1ba',accent:'#a79c65',roof:'#547548',frame:'#927145',door:'#80613e',glass:'#c1dcb1'},decoration:{door:'leaf',window:'leaf',lantern:'branch',chimney:'ornate',awning:true,magic:.25,moss:.45},finish:'natural'},
  bio:{colors:{wall:'#90a9bb',accent:'#405c79',roof:'#524a91',frame:'#273d56',door:'#415875',glass:'#71f4eb'},decoration:{door:'round',window:'rose',lantern:'mushroom',chimney:'organic',magic:1,moss:.2,annex:true},finish:'natural'},
  steam:{colors:{wall:'#c3a77f',accent:'#8d725c',roof:'#a45c3b',frame:'#55515a',door:'#684d31',glass:'#a5c4c6'},decoration:{door:'double',window:'bay',lantern:'iron',chimney:'copper',smoke:true,wear:.45},finish:'natural'},
  ruins:{colors:{wall:'#a9aa8b',accent:'#777969',roof:'#746b58',frame:'#4e4a39',door:'#655847',glass:'#82948a'},decoration:{door:'roots',window:'diamond',lantern:'branch',chimney:'stone',moss:1,wear:1,magic:0},finish:'weathered'},
  winter:{colors:{wall:'#e7e4dc',accent:'#a6b1b5',roof:'#e2e9eb',frame:'#725f53',door:'#9e6744',glass:'#c2e0ed'},decoration:{door:'stained',window:'round',lantern:'iron',chimney:'stone',moss:0,wear:.1,smoke:true},finish:'velvet'},
  alien:{colors:{wall:'#a7b5ad',accent:'#526961',roof:'#61518e',frame:'#3b5164',door:'#415d71',glass:'#88e8e9'},decoration:{door:'round',window:'oval',lantern:'crystal',chimney:'organic',magic:.9,annex:true,moss:.15},finish:'natural'},
};
