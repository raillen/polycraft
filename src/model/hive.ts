// Receita aninhada da Casa-colmeia (ficha O06), redesenhada a partir das
// referências reais: cada célula é um prisma hexagonal DEITADO, com a face
// hexagonal voltada para a frente (+Z) e a profundidade ao longo de Z. O favo
// organiza-se no plano vertical XY; a abertura frontal recebe vidro inteiro,
// ripado, brise, jardim ou painel sólido, por célula.
// Este módulo é o contrato compartilhado entre geometria (src/building/hive-*)
// e integração (presets, receita, comandos, UI).

export type HiveVariant = 'hexagonal' | 'clustered' | 'alveolar';
export type HiveDetail = 'compact' | 'standard' | 'high';
export type HiveWallMaterial = 'wood' | 'ceramic';
export type HiveFacade = 'glass' | 'slats' | 'louvers' | 'garden' | 'solid';
export type HiveStair = 'none' | 'straight' | 'spiral';
export type HiveSideStyle = 'opaque' | 'ventilated' | 'window';
export type HiveVarandaLevel = 'ground' | 'upper';
export type HiveVarandaStyle = 'deck' | 'balcony' | 'terrace' | 'pergola';
export type HiveRoom = 'living' | 'bedroom' | 'dining' | 'office';

export interface HiveCellOverride {
  facade?: HiveFacade;
  room?: HiveRoom;
}

export interface HiveParameters {
  variant: HiveVariant;
  cellRadius: number;
  cellCount: number;
  cellDepth: number;
  rimThickness: number;
  wallThickness: number;
  wallMaterial: HiveWallMaterial;
  glassRatio: number;
  gardenRatio: number;
  glassRecess: number;
  varandaDepth: number;
  varandaLevel: HiveVarandaLevel;
  varandaStyle: HiveVarandaStyle;
  hasVarandaPlants: boolean;
  hasExternalStair: boolean;
  hasMezanino: boolean;
  hexSquash: number;
  hexStretch: number;
  stairType: HiveStair;
  sideStyle: HiveSideStyle;
  hasConnectors: boolean;
  hasGreenRoof: boolean;
  hasFurniture: boolean;
  hasMullions: boolean;
  hasFloors: boolean;
  detail?: HiveDetail;
  seed: number;
  cellOverrides?: Readonly<Record<string, HiveCellOverride>>;
}

// LOD do motor Tiling + Instancing: reduz subdivisão de ripas/brises/mullions
// sem eliminar células nem a abertura frontal. compact < standard < high.
export const hiveDetailSettings = {
  compact: { slatCount: 6, louverCount: 5, mullionCount: 1, plantCount: 2 },
  standard: { slatCount: 10, louverCount: 8, mullionCount: 3, plantCount: 4 },
  high: { slatCount: 16, louverCount: 12, mullionCount: 5, plantCount: 6 },
} as const;

export const hiveDefaults: Readonly<HiveParameters> = {
  variant: 'hexagonal',
  cellRadius: 3,
  cellCount: 7,
  cellDepth: 4,
  rimThickness: 0.3,
  wallThickness: 0.2,
  wallMaterial: 'wood',
  glassRatio: 0.6,
  gardenRatio: 0.25,
  glassRecess: 0.15,
  varandaDepth: 0,
  varandaLevel: 'ground',
  varandaStyle: 'deck',
  hasVarandaPlants: true,
  hasExternalStair: false,
  hasMezanino: true,
  hexSquash: 1,
  hexStretch: 1,
  stairType: 'straight',
  sideStyle: 'ventilated',
  hasConnectors: true,
  hasGreenRoof: true,
  hasFurniture: true,
  hasMullions: true,
  hasFloors: true,
  detail: 'standard',
  seed: 42,
};

export const hiveSideStyleLabels: Record<HiveSideStyle, string> = {
  opaque: 'Lateral opaca',
  ventilated: 'Lateral ripada',
  window: 'Lateral com janela',
};

export const hiveRanges = {
  cellRadius: { min: 2, max: 6, step: 0.1 },
  cellCount: { min: 1, max: 20, step: 1 },
  cellDepth: { min: 2.5, max: 6, step: 0.1 },
  rimThickness: { min: 0.15, max: 0.5, step: 0.05 },
  wallThickness: { min: 0.12, max: 0.4, step: 0.02 },
  glassRatio: { min: 0, max: 1, step: 0.05 },
  gardenRatio: { min: 0, max: 1, step: 0.05 },
  glassRecess: { min: 0, max: 1.2, step: 0.05 },
  varandaDepth: { min: 0, max: 2.5, step: 0.1 },
  hexSquash: { min: 0.6, max: 1.4, step: 0.05 },
  hexStretch: { min: 0.8, max: 1.6, step: 0.05 },
  seed: { min: 0, max: 999999, step: 1 },
} as const;

export const hiveVarandaLevelLabels: Record<HiveVarandaLevel, string> = {
  ground: 'Térreo (borda do hexágono)',
  upper: 'Mezanino (tábua divisória)',
};

export const hiveVarandaStyleLabels: Record<HiveVarandaStyle, string> = {
  deck: 'Deck de madeira',
  balcony: 'Sacada com gradil',
  terrace: 'Terraço verde',
  pergola: 'Deck com pergolado',
};

export const hiveStairLabels: Record<HiveStair, string> = {
  none: 'Sem escada',
  straight: 'Escada reta',
  spiral: 'Escada espiral',
};

export const hiveVariantLabels: Record<HiveVariant, string> = {
  hexagonal: 'Hexagonal',
  clustered: 'Agrupada',
  alveolar: 'Alveolar',
};

export const hiveWallMaterialLabels: Record<HiveWallMaterial, string> = {
  wood: 'Madeira',
  ceramic: 'Cerâmica',
};

export const hiveFacadeLabels: Record<HiveFacade, string> = {
  glass: 'Vidro inteiro',
  slats: 'Ripado de madeira',
  louvers: 'Brise horizontal',
  garden: 'Jardim na abertura',
  solid: 'Painel sólido',
};

const hiveFacadesSet = new Set<string>(['glass', 'slats', 'louvers', 'garden', 'solid']);
const hiveRoomsSet = new Set<string>(['living', 'bedroom', 'dining', 'office']);

export function normalizeHiveCellOverrides(
  value: Readonly<Record<string, HiveCellOverride>> | undefined,
): Readonly<Record<string, HiveCellOverride>> | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const normalized: Record<string, HiveCellOverride> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!/^-?\d+,-?\d+$/.test(key) || !entry || typeof entry !== 'object') continue;
    const cellOverride: HiveCellOverride = {};
    if (typeof entry.facade === 'string' && hiveFacadesSet.has(entry.facade)) {
      cellOverride.facade = entry.facade as HiveFacade;
    }
    if (typeof entry.room === 'string' && hiveRoomsSet.has(entry.room)) {
      cellOverride.room = entry.room as HiveRoom;
    }
    if (cellOverride.facade !== undefined || cellOverride.room !== undefined) {
      normalized[key] = cellOverride;
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

export function normalizeHive(value: Partial<HiveParameters> | undefined): HiveParameters {
  function number(key: keyof typeof hiveRanges): number {
    const { min, max } = hiveRanges[key];
    const raw = value?.[key];
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : hiveDefaults[key];
  }
  const variant = value?.variant;
  const wallMaterial = value?.wallMaterial;
  const detail = value?.detail;
  const cellOverrides = normalizeHiveCellOverrides(value?.cellOverrides);
  return {
    variant: variant === 'hexagonal' || variant === 'alveolar' ? variant : 'clustered',
    cellRadius: number('cellRadius'),
    cellCount: Math.round(number('cellCount')),
    cellDepth: number('cellDepth'),
    rimThickness: number('rimThickness'),
    wallThickness: number('wallThickness'),
    wallMaterial: wallMaterial === 'ceramic' ? 'ceramic' : 'wood',
    glassRatio: number('glassRatio'),
    gardenRatio: number('gardenRatio'),
    glassRecess: number('glassRecess'),
    varandaDepth: number('varandaDepth'),
    varandaLevel: value?.varandaLevel === 'upper' ? 'upper' : 'ground',
    varandaStyle: value?.varandaStyle === 'balcony' || value?.varandaStyle === 'terrace' || value?.varandaStyle === 'pergola' ? value.varandaStyle : 'deck',
    hasVarandaPlants: value?.hasVarandaPlants ?? hiveDefaults.hasVarandaPlants,
    hasExternalStair: value?.hasExternalStair ?? hiveDefaults.hasExternalStair,
    hasMezanino: value?.hasMezanino ?? hiveDefaults.hasMezanino,
    hexSquash: number('hexSquash'),
    hexStretch: number('hexStretch'),
    stairType: value?.stairType === 'none' || value?.stairType === 'spiral' ? value.stairType : 'straight',
    sideStyle: value?.sideStyle === 'opaque' || value?.sideStyle === 'window' ? value.sideStyle : 'ventilated',
    hasConnectors: value?.hasConnectors ?? hiveDefaults.hasConnectors,
    hasGreenRoof: value?.hasGreenRoof ?? hiveDefaults.hasGreenRoof,
    hasFurniture: value?.hasFurniture ?? hiveDefaults.hasFurniture,
    hasMullions: value?.hasMullions ?? hiveDefaults.hasMullions,
    hasFloors: value?.hasFloors ?? hiveDefaults.hasFloors,
    detail: detail === 'compact' || detail === 'high' ? detail : 'standard',
    seed: Math.round(number('seed')),
    ...(cellOverrides ? { cellOverrides } : {}),
  };
}

export function randomizeHive(parameters: HiveParameters, random: () => number): HiveParameters {
  function sample(key: keyof typeof hiveRanges): number {
    const { min, max, step } = hiveRanges[key];
    return Math.min(max, Math.max(min, Math.round((min + random() * (max - min)) / step) * step));
  }
  const variants: readonly HiveVariant[] = ['hexagonal', 'clustered', 'alveolar'];
  return normalizeHive({
    ...parameters,
    variant: variants[Math.min(2, Math.floor(random() * 3))] ?? 'clustered',
    cellRadius: sample('cellRadius'),
    cellCount: sample('cellCount'),
    cellDepth: sample('cellDepth'),
    rimThickness: sample('rimThickness'),
    wallThickness: sample('wallThickness'),
    wallMaterial: random() > 0.5 ? 'ceramic' : 'wood',
    glassRatio: sample('glassRatio'),
    gardenRatio: sample('gardenRatio'),
    glassRecess: sample('glassRecess'),
    varandaDepth: random() > 0.5 ? sample('varandaDepth') : 0,
    varandaLevel: random() > 0.5 ? 'upper' : 'ground',
    varandaStyle: (['deck', 'balcony', 'terrace', 'pergola'] as const)[Math.min(3, Math.floor(random() * 4))] ?? 'deck',
    hasVarandaPlants: random() > 0.2,
    hasExternalStair: random() > 0.5,
    hasMezanino: random() > 0.25,
    hexSquash: sample('hexSquash'),
    hexStretch: sample('hexStretch'),
    stairType: (['none', 'straight', 'spiral'] as const)[Math.min(2, Math.floor(random() * 3))] ?? 'straight',
    sideStyle: (['opaque', 'ventilated', 'window'] as const)[Math.min(2, Math.floor(random() * 3))] ?? 'ventilated',
    hasConnectors: random() > 0.15,
    hasGreenRoof: random() > 0.2,
    hasFurniture: random() > 0.15,
    hasMullions: random() > 0.2,
    hasFloors: random() > 0.15,
    seed: sample('seed'),
  });
}

// Mulberry32: a fachada de cada célula e o jardim são determinísticos e
// independentes do viewport.
export function createHiveRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
