import type { PresetName } from './presets';

export const presetCatalog = {
  modernHouse: { name: 'Casa Moderna', description: 'Linhas retas e terraço' },
  cartoonTownhouse: { name: 'Sobrado Atual', description: 'Telhado de duas águas' },
  urbanBuilding: { name: 'Prédio Urbano', description: 'Vários andares e varandas' },
  minimalLoft: { name: 'Loft Estúdio', description: 'Telhado de uma água' },
  terraceHouse: { name: 'Casa Terraço', description: 'Balanço, vidro de canto e pergolado' },
  mountainChalet: { name: 'Chalé de Montanha', description: 'Telhado íngreme, beirais e varanda de madeira' },
  cafeRestaurant: { name: 'Cafeteria & Restaurante', description: 'Vitrine, toldo, letreiro e mesas externas' },
  barn: { name: 'Celeiro', description: 'Cobertura gambrel, portão, feno e silo' },
  mushroomHouse: { name: 'Casa-cogumelo', description: 'Cobertura orgânica e vãos radiais' },
  hiveHouse: { name: 'Casa-colmeia', description: 'Células hexagonais modulares e conectores de face' },
  fantasyTavern: { name: 'Taverna Fantástica', description: 'Enxaimel 3D, balanço, lanternas e mesas externas' },
} satisfies Record<PresetName, { name: string; description: string }>;

interface AvailableAssetCategory {
  identifier: string;
  name: string;
  status: 'available';
  presets: readonly [PresetName, ...PresetName[]];
}

interface PlannedAssetCategory {
  identifier: string;
  name: string;
  status: 'planned';
}

type AssetCategory = AvailableAssetCategory | PlannedAssetCategory;

export const assetCategories: readonly AssetCategory[] = [
  { identifier: 'buildings', name: 'Casas e prédios', status: 'available',
    presets: ['modernHouse', 'cartoonTownhouse', 'urbanBuilding', 'minimalLoft', 'terraceHouse', 'mountainChalet', 'cafeRestaurant', 'barn'] },
  { identifier: 'organic', name: 'Arquitetura orgânica', status: 'available', presets: ['mushroomHouse', 'hiveHouse'] },
  { identifier: 'fantasy', name: 'Fantasia', status: 'available', presets: ['fantasyTavern'] },
  { identifier: 'props', name: 'Objetos de cena', status: 'planned' },
];

export function getCategoryForPreset(preset: PresetName): AvailableAssetCategory {
  const category = assetCategories.find((entry): entry is AvailableAssetCategory =>
    entry.status === 'available' && entry.presets.includes(preset));
  if (!category) throw new Error(`Modelo sem categoria: ${preset}`);
  return category;
}
