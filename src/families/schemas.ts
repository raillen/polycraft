import { chaletVariants, normalizeChalet } from '../model/chalet';
import { capAsymmetryRange, mushroomDefaults, mushroomRanges, normalizeMushroom } from '../model/mushroom-house';
import { capFinishes } from '../model/mushroom-palettes';
import type { BuildingParameters } from '../model/parameters';
import type { FamilySchema } from './schema';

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
  controls: [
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
  ],
};