export const decorationOptions = {
  door: ['arched','round','pointed','crooked','double','leaf','stained','roots','runic'],
  window: ['arched','round','oval','gothic','diamond','shutters','rose','leaf','bay'],
  lantern: ['iron','branch','crystal','mushroom','firefly','post'],
  chimney: ['stone','curved','spiral','copper','organic','ornate'],
  theme: ['forest','witch','elven','bio','steam','ruins','winter','alien'],
} as const;
export type DecorationKey = keyof typeof decorationOptions;
export type DecorationStyle<K extends DecorationKey> = typeof decorationOptions[K][number];
export interface MushroomDecoration {
  door: DecorationStyle<'door'>;
  window: DecorationStyle<'window'>;
  lantern: DecorationStyle<'lantern'>;
  chimney: DecorationStyle<'chimney'>;
  theme: DecorationStyle<'theme'>;
  density: number; moss: number; wear: number; magic: number;
  doorWidth: number; doorHeight: number; windowSize: number;
  lanternSize: number; chimneyHeight: number;
  balcony: boolean; awning: boolean; annex: boolean; smoke: boolean; gardenProps: boolean;
}
export const decorationDefaults: Readonly<MushroomDecoration> = {
  door: 'arched', window: 'arched', lantern: 'iron', chimney: 'stone', theme: 'forest',
  density: .55, moss: .25, wear: .15, magic: .1, doorWidth: 1, doorHeight: 1, windowSize: 1,
  lanternSize: 1, chimneyHeight: 1, balcony: false, awning: false, annex: false, smoke: false, gardenProps: true,
};
export const decorationRanges = {
  density: [0,1,.05], moss: [0,1,.05], wear: [0,1,.05], magic: [0,1,.05],
  doorWidth: [.7,1.4,.05], doorHeight: [.7,1.25,.05], windowSize: [.65,1.35,.05],
  lanternSize: [.65,1.5,.05], chimneyHeight: [.65,1.7,.05],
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
  return result;
}
