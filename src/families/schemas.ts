import { normalizeBarn } from '../model/barn';
import { normalizeCafe } from '../model/cafe';
import { chaletVariants, normalizeChalet } from '../model/chalet';
import { hiveDefaults, hiveRanges, hiveSideStyleLabels, hiveStairLabels, hiveVariantLabels, hiveVarandaLevelLabels, hiveVarandaStyleLabels, hiveWallMaterialLabels, normalizeHive } from '../model/hive';
import type { HiveDetail, HiveSideStyle, HiveStair, HiveVariant, HiveVarandaLevel, HiveVarandaStyle, HiveWallMaterial } from '../model/hive';
import { capAsymmetryRange, mushroomDefaults, mushroomRanges, normalizeMushroom } from '../model/mushroom-house';
import { capFinishes } from '../model/mushroom-palettes';
import type { BuildingParameters } from '../model/parameters';
import { isTavernVariant, normalizeTavern, tavernDefaults, tavernVariantLabels, tavernVariants } from '../model/tavern';
import type { TavernVariant } from '../model/tavern';
import type { FamilyControl, FamilySchema } from './schema';

const variantNames: Record<string, string> = { alpine: 'Alpino', aFrame: 'A-frame', refuge: 'Refúgio' };

export const chaletSchema: FamilySchema = {
  id: 'chalet',
  controls: [
    {
      kind: 'select',
      id: 'chalet-variant',
      label: 'Variante do chalé',
      options: chaletVariants.map(value => ({ value, label: variantNames[value] ?? value })),
      read: parameters => parameters.chalet?.variant ?? 'alpine',
      write: (parameters, value) => {
        const variant = chaletVariants.includes(value as typeof chaletVariants[number]) ? value as typeof chaletVariants[number] : 'alpine';
        return {
          ...parameters,
          roofType: variant === 'aFrame' ? 'aFrame' : 'gable',
          chalet: normalizeChalet({ ...parameters.chalet, variant }),
        };
      },
    },
    ...(['hasEaveBrackets', 'hasGableWindow', 'stoneFoundation'] as const).map(key => ({
      kind: 'toggle' as const,
      id: `chalet-${key}`,
      label: key === 'hasEaveBrackets' ? 'Suportes do beiral' : key === 'hasGableWindow' ? 'Janela da cumeeira' : 'Fundação de pedra',
      read: (parameters: BuildingParameters) => parameters.chalet?.[key] === true,
      write: (parameters: BuildingParameters, value: boolean) => ({
        ...parameters,
        chalet: normalizeChalet({ ...parameters.chalet, [key]: value }),
      }),
    })),
  ],
};

const mushroomNumericLabels: Record<string, string> = {
  stemRadius: 'Raio do caule (m)', stemHeight: 'Altura do caule (m)', capOverhang: 'Beiral do chapéu (m)',
  capHeight: 'Altura do chapéu (m)', windowCount: 'Quantidade de janelas', seed: 'Semente da decoração',
  widthScale: 'Largura (×)', depthScale: 'Profundidade (×)', bendX: 'Curvatura lateral (m)', bendZ: 'Curvatura frontal (m)',
  twist: 'Torção (°)', spotDensity: 'Quantidade de manchas', gillCount: 'Quantidade de lamelas',
};

export const mushroomSchema: FamilySchema = {
  id: 'mushroomHouse',
  controls: ([
    ...Object.entries(mushroomRanges).map(([key, range]) => ({
      kind: 'number' as const,
      id: `mushroom-${key}`,
      label: mushroomNumericLabels[key] ?? key,
      min: range.min,
      max: range.max,
      step: range.step,
      read: (parameters: BuildingParameters) => normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom })[key as keyof typeof mushroomRanges] ?? 0,
      write: (parameters: BuildingParameters, value: number) => ({
        ...parameters,
        mushroom: normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom,[key]: value }),
      }),
    })),
    {
      kind: 'select',
      id: 'mushroom-detail',
      label: 'Nível de detalhe da malha',
      options: [
        { value: 'compact', label: 'Compacto (LOD simplificado)' },
        { value: 'standard', label: 'Padrão' },
        { value: 'high', label: 'Alto detalhe' },
      ],
      read: parameters => normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom }).detail ?? 'standard',
      write: (parameters, value) => ({
        ...parameters,
        mushroom: normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom,detail: value === 'compact' || value === 'high' ? value : 'standard' }),
      }),
    },
    {
      kind: 'select',
      id: 'mushroom-capProfile',
      label: 'Perfil do chapéu',
      options: [
        { value: 'rounded', label: 'Arredondado' },
        { value: 'umbrella', label: 'Guarda-chuva' },
        { value: 'bell', label: 'Sino' },
        { value: 'conical', label: 'Cônico' },
      ],
      read: parameters => normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom }).capProfile,
      write: (parameters, value) => ({
        ...parameters,
        mushroom: normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom,capProfile: value === 'umbrella' || value === 'bell' || value === 'conical' ? value : 'rounded' }),
      }),
    },
    {
      kind: 'select',
      id: 'mushroom-capFinish',
      label: 'Acabamento do chapéu',
      options: capFinishes.map((value, index) => ({ value, label: ['Natural acetinado', 'Aveludado', 'Envelhecido', 'Veios orgânicos', 'Escamas', 'Fibroso', 'Musgoso'][index] ?? value })),
      read: parameters => normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom }).capFinish ?? 'natural',
      write: (parameters, value) => ({
        ...parameters,
        mushroom: normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom,capFinish: capFinishes.includes(value as typeof capFinishes[number]) ? value as typeof capFinishes[number] : 'natural' }),
      }),
    },
    {
      kind: 'number',
      id: 'mushroom-capAsymmetry',
      label: 'Assimetria do chapéu',
      min: capAsymmetryRange.min,
      max: capAsymmetryRange.max,
      step: capAsymmetryRange.step,
      read: parameters => normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom }).capAsymmetry ?? capAsymmetryRange.defaultValue,
      write: (parameters, value) => ({
        ...parameters,
        mushroom: normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom,capAsymmetry: value }),
      }),
    },
    ...(['capSpots', 'lanterns', 'chimney'] as const).map(key => ({
      kind: 'toggle' as const,
      id: `mushroom-${key}`,
      label: key === 'capSpots' ? 'Manchas orgânicas' : key === 'chimney' ? 'Chaminé' : 'Lanternas da entrada',
      read: (parameters: BuildingParameters) => normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom })[key] === true,
      write: (parameters: BuildingParameters, value: boolean) => ({
        ...parameters,
        mushroom: normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom,[key]: value }),
      }),
    })),
  ] as FamilyControl[]).map(control => ({ ...control, group: mushroomGroupFor(control.id) })),
};

// Agrupa os controles do cogumelo em seções recolhíveis (usabilidade).
function mushroomGroupFor(id: string): string {
  if (['mushroom-capFinish', 'mushroom-capSpots', 'mushroom-spotDensity', 'mushroom-gillCount'].includes(id)) return 'Superfície e manchas';
  if (['mushroom-windowCount', 'mushroom-lanterns', 'mushroom-chimney'].includes(id)) return 'Vãos e decoração';
  if (id === 'mushroom-seed') return 'Semente';
  return 'Forma e contorções';
}
export const cafeSchema: FamilySchema = {
  id: 'cafe',
  controls: [
    {
      kind: 'toggle',
      id: 'cafe-outdoorSeating',
      label: 'Mesas externas',
      read: parameters => parameters.cafe?.outdoorSeating === true,
      write: (parameters, value) => ({ ...parameters, cafe: normalizeCafe({ ...parameters.cafe, outdoorSeating: value }) }),
    },
    {
      kind: 'toggle',
      id: 'cafe-umbrellas',
      label: 'Guarda-sóis',
      read: parameters => parameters.cafe?.umbrellas === true,
      write: (parameters, value) => ({ ...parameters, cafe: normalizeCafe({ ...parameters.cafe, umbrellas: value }) }),
    },
    {
      kind: 'number',
      id: 'cafe-tables',
      label: 'Quantidade de mesas',
      min: 0,
      max: 8,
      step: 1,
      read: parameters => parameters.cafe?.tables ?? 4,
      write: (parameters, value) => ({ ...parameters, cafe: normalizeCafe({ ...parameters.cafe, tables: value }) }),
    },
  ],
};

export const barnSchema: FamilySchema = {
  id: 'barn',
  controls: [
    {
      kind: 'toggle',
      id: 'barn-silo',
      label: 'Silo anexo',
      read: parameters => parameters.barn?.silo === true,
      write: (parameters, value) => ({ ...parameters, barn: normalizeBarn({ ...parameters.barn, silo: value }) }),
    },
    {
      kind: 'toggle',
      id: 'barn-loftDoor',
      label: 'Porta do feno',
      read: parameters => parameters.barn?.loftDoor === true,
      write: (parameters, value) => ({ ...parameters, barn: normalizeBarn({ ...parameters.barn, loftDoor: value }) }),
    },
    {
      kind: 'toggle',
      id: 'barn-crossBraces',
      label: 'Travessas do portão',
      read: parameters => parameters.barn?.crossBraces === true,
      write: (parameters, value) => ({ ...parameters, barn: normalizeBarn({ ...parameters.barn, crossBraces: value }) }),
    },
  ],
};

const hiveNumericLabels: Record<string, string> = {
  cellRadius: 'Raio da célula (m)', cellCount: 'Quantidade de células', cellDepth: 'Profundidade da célula (m)',
  rimThickness: 'Espessura do aro (m)', wallThickness: 'Espessura da casca (m)',
  glassRatio: 'Proporção de vidro', gardenRatio: 'Proporção de jardim',
  glassRecess: 'Recuo do vidro / varanda (m)', varandaDepth: 'Extensão da varanda (m)',
  hexSquash: 'Achatar hexágono (vertical ×)', hexStretch: 'Alongar hexágono (horizontal ×)', seed: 'Semente',
};

const hiveDetailLabels: Record<HiveDetail, string> = {
  compact: 'Compacto (LOD simplificado)', standard: 'Padrão', high: 'Alto detalhe',
};
const hiveVariantOptions = Object.entries(hiveVariantLabels).map(([value, label]) => ({ value, label }));
const hiveWallMaterialOptions = Object.entries(hiveWallMaterialLabels).map(([value, label]) => ({ value, label }));
const hiveDetailOptions = Object.entries(hiveDetailLabels).map(([value, label]) => ({ value, label }));
const hiveToggleLabels = {
  hasMullions: 'Caixilhos no vidro',
  hasFloors: 'Piso interno',
  hasConnectors: 'Ligações entre células',
  hasGreenRoof: 'Terraços verdes',
  hasFurniture: 'Interiores mobiliados',
  hasVarandaPlants: 'Rameiras / flores / vasos',
  hasExternalStair: 'Escada externa',
  hasMezanino: 'Mezanino (2 andares)',
} as const;
const hiveVarandaLevelOptions = Object.entries(hiveVarandaLevelLabels).map(([value, label]) => ({ value, label: label as string }));
const hiveVarandaStyleOptions = Object.entries(hiveVarandaStyleLabels).map(([value, label]) => ({ value, label: label as string }));
const hiveStairOptions = Object.entries(hiveStairLabels).map(([value, label]) => ({ value, label: label as string }));
const hiveSideStyleOptions = Object.entries(hiveSideStyleLabels).map(([value, label]) => ({ value, label: label as string }));

// Guardas de enum contra os rótulos do contrato: o write só aplica valores
// declarados antes de normalizar, como nos demais schemas de família.
function isHiveVariant(value: string): value is HiveVariant {
  return Object.hasOwn(hiveVariantLabels, value);
}

function isHiveWallMaterial(value: string): value is HiveWallMaterial {
  return Object.hasOwn(hiveWallMaterialLabels, value);
}

function isHiveDetail(value: string): value is HiveDetail {
  return Object.hasOwn(hiveDetailLabels, value);
}

function isHiveStair(value: string): value is HiveStair {
  return Object.hasOwn(hiveStairLabels, value);
}

function isHiveSideStyle(value: string): value is HiveSideStyle {
  return Object.hasOwn(hiveSideStyleLabels, value);
}

export const hiveSchema: FamilySchema = {
  id: 'hiveHouse',
  controls: ([
    {
      kind: 'select',
      id: 'hive-variant',
      label: 'Variante da colmeia',
      options: hiveVariantOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).variant,
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, variant: isHiveVariant(value) ? value : 'clustered' }),
      }),
    },
    ...Object.entries(hiveRanges).map(([key, range]) => ({
      kind: 'number' as const,
      id: `hive-${key}`,
      label: hiveNumericLabels[key] ?? key,
      min: range.min,
      max: range.max,
      step: range.step,
      read: (parameters: BuildingParameters) => normalizeHive({ ...hiveDefaults, ...parameters.hive })[key as keyof typeof hiveRanges],
      write: (parameters: BuildingParameters, value: number) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, [key]: value }),
      }),
    })),
    {
      kind: 'select',
      id: 'hive-wallMaterial',
      label: 'Material das paredes',
      options: hiveWallMaterialOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).wallMaterial,
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, wallMaterial: isHiveWallMaterial(value) ? value : 'wood' }),
      }),
    },
    {
      kind: 'select',
      id: 'hive-detail',
      label: 'Nível de detalhe da malha',
      options: hiveDetailOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).detail ?? 'standard',
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, detail: isHiveDetail(value) ? value : 'standard' }),
      }),
    },
    {
      kind: 'select',
      id: 'hive-stairType',
      label: 'Escada interna',
      options: hiveStairOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).stairType,
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, stairType: isHiveStair(value) ? value : 'straight' }),
      }),
    },
    {
      kind: 'select',
      id: 'hive-sideStyle',
      label: 'Fechamento lateral',
      options: hiveSideStyleOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).sideStyle,
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, sideStyle: isHiveSideStyle(value) ? value : 'ventilated' }),
      }),
    },
    {
      kind: 'select',
      id: 'hive-varandaLevel',
      label: 'Nível da varanda',
      options: hiveVarandaLevelOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).varandaLevel,
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, varandaLevel: isHiveVarandaLevel(value) ? value : 'ground' }),
      }),
    },
    {
      kind: 'select',
      id: 'hive-varandaStyle',
      label: 'Estilo da varanda',
      options: hiveVarandaStyleOptions,
      read: parameters => normalizeHive({ ...hiveDefaults, ...parameters.hive }).varandaStyle,
      write: (parameters, value) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, varandaStyle: isHiveVarandaStyle(value) ? value : 'deck' }),
      }),
    },
    ...(['hasMullions', 'hasFloors', 'hasConnectors', 'hasGreenRoof', 'hasFurniture', 'hasVarandaPlants', 'hasExternalStair', 'hasMezanino'] as const).map(key => ({
      kind: 'toggle' as const,
      id: `hive-${key}`,
      label: hiveToggleLabels[key],
      read: (parameters: BuildingParameters) => normalizeHive({ ...hiveDefaults, ...parameters.hive })[key],
      write: (parameters: BuildingParameters, value: boolean) => ({
        ...parameters,
        hive: normalizeHive({ ...hiveDefaults, ...parameters.hive, [key]: value }),
      }),
    })),
  ] as FamilyControl[]).map(control => ({ ...control, group: hiveGroupFor(control.id) })),
};

// Agrupa os controles da colmeia em seções recolhíveis (usabilidade).
function hiveGroupFor(id: string): string {
  if (['hive-variant', 'hive-cellRadius', 'hive-cellCount', 'hive-cellDepth', 'hive-hexSquash', 'hive-hexStretch', 'hive-rimThickness', 'hive-wallThickness', 'hive-wallMaterial'].includes(id)) return 'Forma do hexágono';
  if (['hive-glassRatio', 'hive-gardenRatio', 'hive-sideStyle', 'hive-hasMullions', 'hive-hasGreenRoof'].includes(id)) return 'Fachadas e vegetação';
  if (['hive-glassRecess', 'hive-varandaDepth', 'hive-varandaLevel', 'hive-varandaStyle', 'hive-hasVarandaPlants', 'hive-hasExternalStair'].includes(id)) return 'Varanda e acesso';
  if (['hive-hasFloors', 'hive-hasMezanino', 'hive-stairType', 'hive-hasFurniture', 'hive-hasConnectors'].includes(id)) return 'Interior e ligações';
  return 'Detalhe e semente';
}

function isHiveVarandaLevel(value: string): value is HiveVarandaLevel {
  return Object.hasOwn(hiveVarandaLevelLabels, value);
}

function isHiveVarandaStyle(value: string): value is HiveVarandaStyle {
  return Object.hasOwn(hiveVarandaStyleLabels, value);
}

export function applyTavernVariant(
  parameters: BuildingParameters,
  variant: TavernVariant,
): BuildingParameters {
  const nextTavern = normalizeTavern({ ...parameters.tavern, variant });
  const baseArch = parameters.architecture ?? {};
  if (variant === 'harbor') {
    return {
      ...parameters,
      floors: 3,
      width: 10.6,
      depth: 7.8,
      roofType: 'gambrel',
      roofHeight: 3.1,
      balconyType: 'front',
      wallTexture: 'brick',
      colors: {
        wall: '#d8c5a8',
        accent: '#635b52',
        roof: '#3a4a58',
        frame: '#2d241e',
        door: '#5a3924',
        glass: '#a8c6cf',
      },
      architecture: {
        ...baseArch,
        groundWallTexture: 'stone',
        upperWallTexture: 'brick',
        cantilever: 'deep',
      },
      tavern: nextTavern,
    };
  }
  if (variant === 'forest') {
    return {
      ...parameters,
      floors: 2,
      width: 9.2,
      depth: 7.2,
      roofType: 'hip',
      roofHeight: 2.5,
      balconyType: 'wrap',
      wallTexture: 'wood',
      colors: {
        wall: '#c79f6e',
        accent: '#6c5a44',
        roof: '#3f5236',
        frame: '#3d281a',
        door: '#6b3e22',
        glass: '#d6be86',
      },
      architecture: {
        ...baseArch,
        groundWallTexture: 'wood',
        upperWallTexture: 'wood',
        cantilever: 'none',
      },
      tavern: nextTavern,
    };
  }
  return {
    ...parameters,
    floors: 2,
    width: 9.8,
    depth: 7.4,
    roofType: 'gable',
    roofHeight: 2.8,
    balconyType: 'front',
    wallTexture: 'stucco',
    colors: {
      wall: '#e6d7bd',
      accent: '#7c5d41',
      roof: '#6b3428',
      frame: '#432d1f',
      door: '#6c3e24',
      glass: '#c9a66b',
    },
    architecture: {
      ...baseArch,
      groundWallTexture: 'stone',
      upperWallTexture: 'stucco',
      cantilever: 'short',
    },
    tavern: nextTavern,
  };
}

const tavernVariantOptions = tavernVariants.map(value => ({
  value,
  label: tavernVariantLabels[value],
}));

export const tavernSchema: FamilySchema = {
  id: 'tavern',
  controls: [
    {
      kind: 'select',
      id: 'tavern-variant',
      label: 'Variante da taverna',
      options: tavernVariantOptions,
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).variant,
      write: (parameters, value) => applyTavernVariant(parameters, isTavernVariant(value) ? value : 'village'),
    },
    {
      kind: 'toggle',
      id: 'tavern-hasTimberFraming',
      label: 'Enxaimel 3D em madeira',
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).hasTimberFraming,
      write: (parameters, value) => ({
        ...parameters,
        tavern: normalizeTavern({ ...tavernDefaults, ...parameters.tavern, hasTimberFraming: value }),
      }),
    },
    {
      kind: 'toggle',
      id: 'tavern-hasLanterns',
      label: 'Lanternas da entrada',
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).hasLanterns,
      write: (parameters, value) => ({
        ...parameters,
        tavern: normalizeTavern({ ...tavernDefaults, ...parameters.tavern, hasLanterns: value }),
      }),
    },
    {
      kind: 'toggle',
      id: 'tavern-hasHangingSign',
      label: 'Placa pendurada',
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).hasHangingSign,
      write: (parameters, value) => ({
        ...parameters,
        tavern: normalizeTavern({ ...tavernDefaults, ...parameters.tavern, hasHangingSign: value }),
      }),
    },
    {
      kind: 'toggle',
      id: 'tavern-hasServiceWing',
      label: 'Ala de serviço (anexo)',
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).hasServiceWing,
      write: (parameters, value) => ({
        ...parameters,
        tavern: normalizeTavern({ ...tavernDefaults, ...parameters.tavern, hasServiceWing: value }),
      }),
    },
    {
      kind: 'toggle',
      id: 'tavern-hasOutdoorTables',
      label: 'Mesas externas',
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).hasOutdoorTables,
      write: (parameters, value) => ({
        ...parameters,
        tavern: normalizeTavern({ ...tavernDefaults, ...parameters.tavern, hasOutdoorTables: value }),
      }),
    },
    {
      kind: 'number',
      id: 'tavern-tables',
      label: 'Quantidade de mesas',
      min: 0,
      max: 8,
      step: 1,
      read: parameters => normalizeTavern({ ...tavernDefaults, ...parameters.tavern }).tables,
      write: (parameters, value) => ({
        ...parameters,
        tavern: normalizeTavern({ ...tavernDefaults, ...parameters.tavern, tables: value }),
      }),
    },
  ],
};
