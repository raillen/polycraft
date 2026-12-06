import type { ArchitectureOptions } from '../model/architecture';
import { resolveHouseShape } from '../model/architecture';
import type { AssetColors, BuildingParameters } from '../model/parameters';
import { knownFamilyIds } from '../model/recipe-v2';
import type { FamilyId } from '../model/recipe-v2';
import type { ShaderMode, ShaderSettings } from '../model/settings';

export type AvailabilityStatus = 'available' | 'experimental' | 'planned' | 'unsupported';

export interface RegistryItem {
  readonly id: string;
  readonly label: string;
  readonly status: AvailabilityStatus;
}

export interface TypologyEntry extends RegistryItem {
  readonly category: 'residential' | 'commercial' | 'rural' | 'organic' | 'fantasy';
  readonly defaultFamilyId: FamilyId;
  readonly supportedArchetypes: readonly string[];
  readonly description: string;
}

export interface StructuralArchetypeEntry extends RegistryItem {
  readonly supportedFamilies: readonly FamilyId[];
  readonly surfaceModel: 'planar' | 'polygonal-shell' | 'pitched-frame' | 'organic-loft' | 'hexagonal-cellular';
  readonly supportsLtuFootprint: boolean;
  readonly description: string;
}

export interface ArchitecturalStyleRules {
  readonly roofType?: BuildingParameters['roofType'];
  readonly roofOverhang?: number;
  readonly windowType?: BuildingParameters['windowType'];
  readonly doorType?: BuildingParameters['doorType'];
  readonly railingType?: BuildingParameters['railingType'];
  readonly wallTexture?: BuildingParameters['wallTexture'];
  readonly hasCornerPillars?: boolean;
  readonly hasFloorTrim?: boolean;
  readonly hasLouvers?: boolean;
  readonly hasFlowerBoxes?: boolean;
  readonly hasSolarPanels?: boolean;
  readonly hasRoofGarden?: boolean;
  readonly hasAwning?: boolean;
  readonly architecture?: Partial<ArchitectureOptions>;
  readonly colors?: AssetColors;
}

export interface ArchitecturalStyleEntry extends RegistryItem {
  readonly version: number;
  readonly familyGroup: 'modern' | 'historical' | 'vernacular' | 'organic' | 'fantasy' | 'futurist';
  readonly compatibleArchetypes: readonly string[];
  readonly structuralSummary: string;
  readonly rules: ArchitecturalStyleRules;
}

export interface ArtisticProfileEntry extends RegistryItem {
  readonly shaderMode?: ShaderMode;
  readonly colorProfile?: ArchitectureOptions['artisticProfile'];
  readonly shaderDefaults?: Partial<ShaderSettings>;
  readonly description: string;
}

export interface FamilyDescriptor {
  readonly id: FamilyId;
  readonly label: string;
  readonly generatorVersion: number;
  readonly defaultTypologyId: string;
  readonly defaultArchetypeId: string;
  readonly supportedArchetypes: readonly string[];
  readonly defaultStyleId: string;
  readonly description: string;
}

export class StrictRegistry<Entry extends { readonly id: string }> {
  private readonly items = new Map<string, Entry>();

  constructor(initialEntries: readonly Entry[] = []) {
    for (const entry of initialEntries) {
      this.register(entry);
    }
  }

  register(entry: Entry): void {
    if (this.items.has(entry.id)) {
      throw new Error(`Identificador duplicado no registro: ${entry.id}`);
    }
    this.items.set(entry.id, entry);
  }

  get(id: string): Entry | undefined {
    return this.items.get(id);
  }

  require(id: string): Entry {
    const found = this.items.get(id);
    if (!found) {
      throw new Error(`Entrada desconhecida no registro: ${id}`);
    }
    return found;
  }

  has(id: string): boolean {
    return this.items.has(id);
  }

  list(): readonly Entry[] {
    return [...this.items.values()];
  }
}

export const typologyRegistry = new StrictRegistry<TypologyEntry>([
  {
    id: 'single-family-residential',
    label: 'Residencial unifamiliar',
    status: 'available',
    category: 'residential',
    defaultFamilyId: 'rectangularBuilding',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    description: 'Casas térreas ou sobrados com planta retangular, L, T ou U.',
  },
  {
    id: 'terrace-residential',
    label: 'Residencial com terraço e balanço',
    status: 'available',
    category: 'residential',
    defaultFamilyId: 'rectangularBuilding',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    description: 'Piloto Casa Terraço: balanço, vidro de canto, terraço e pergolado.',
  },
  {
    id: 'multifamily-urban',
    label: 'Edifício urbano multifamiliar',
    status: 'available',
    category: 'residential',
    defaultFamilyId: 'rectangularBuilding',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    description: 'Prédio vertical com múltiplos pavimentos, sacadas e recuo superior.',
  },
  {
    id: 'studio-loft',
    label: 'Loft estúdio compacto',
    status: 'available',
    category: 'residential',
    defaultFamilyId: 'rectangularBuilding',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    description: 'Volume compacto com pé-direito alto e cobertura de uma água.',
  },
  {
    id: 'mountain-residential',
    label: 'Chalé de montanha (A02)',
    status: 'available',
    category: 'residential',
    defaultFamilyId: 'chalet',
    supportedArchetypes: ['pitched-timber-frame'],
    description: 'Chalé alpino, A-frame ou refúgio com beiral largo e embasamento.',
  },
  {
    id: 'commercial-hospitality',
    label: 'Cafeteria e restaurante (A07)',
    status: 'available',
    category: 'commercial',
    defaultFamilyId: 'cafe',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    description: 'Frente comercial com vitrine, toldo, letreiro e mesas externas.',
  },
  {
    id: 'agricultural-rural',
    label: 'Celeiro rural (A19)',
    status: 'available',
    category: 'rural',
    defaultFamilyId: 'barn',
    supportedArchetypes: ['pitched-timber-frame'],
    description: 'Celeiro gambrel ou duas águas com portão em X, porta do feno e silo.',
  },
  {
    id: 'organic-dwelling',
    label: 'Casa-cogumelo orgânica (O04)',
    status: 'available',
    category: 'organic',
    defaultFamilyId: 'mushroomHouse',
    supportedArchetypes: ['organic-revolution-loft'],
    description: 'Piloto orgânico com caule deformável, chapéu com lamelas e encaixes rígidos.',
  },
  {
    id: 'modular-organic-housing',
    label: 'Casa-colmeia modular (O06)',
    status: 'available',
    category: 'organic',
    defaultFamilyId: 'hiveHouse',
    supportedArchetypes: ['hexagonal-cellular'],
    description: 'Piloto celular com prismas hexagonais deitados voltados para +Z.',
  },
  {
    id: 'fantasy-tavern',
    label: 'Taverna fantástica (F08)',
    status: 'available',
    category: 'fantasy',
    defaultFamilyId: 'tavern',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint', 'pitched-timber-frame'],
    description: 'Piloto 4 (F08): composição modular com enxaimel 3D, balanço, lanternas e mesas externas.',
  },
]);

export const structuralArchetypeRegistry = new StrictRegistry<StructuralArchetypeEntry>([
  {
    id: 'rectangular-panel',
    label: 'Volume prismático por painéis',
    status: 'available',
    supportedFamilies: ['rectangularBuilding', 'cafe', 'tavern'],
    surfaceModel: 'planar',
    supportsLtuFootprint: true,
    description: 'Paredes planares ortogonais, lajes por pavimento, anexos e balanços.',
  },
  {
    id: 'polygonal-footprint',
    label: 'Planta poligonal unificada (L/T/U)',
    status: 'available',
    supportedFamilies: ['rectangularBuilding', 'cafe', 'tavern'],
    surfaceModel: 'polygonal-shell',
    supportsLtuFootprint: true,
    description: 'Fundação, alas estruturais e telhado sincronizados no mesmo contorno L, T ou U.',
  },
  {
    id: 'pitched-timber-frame',
    label: 'Estrutura inclinada em madeira/alvenaria',
    status: 'available',
    supportedFamilies: ['chalet', 'barn', 'tavern'],
    surfaceModel: 'pitched-frame',
    supportsLtuFootprint: false,
    description: 'Cobertura íngreme (duas águas, A-frame ou gambrel) com empena estrutural.',
  },
  {
    id: 'organic-revolution-loft',
    label: 'Casca orgânica por revolução/loft',
    status: 'available',
    supportedFamilies: ['mushroomHouse'],
    surfaceModel: 'organic-loft',
    supportsLtuFootprint: false,
    description: 'Superfície contínua com bend, torção, escala não uniforme e adaptadores rígidos.',
  },
  {
    id: 'hexagonal-cellular',
    label: 'Grade celular hexagonal frontal (+Z)',
    status: 'available',
    supportedFamilies: ['hiveHouse'],
    surfaceModel: 'hexagonal-cellular',
    supportsLtuFootprint: false,
    description: 'Favo vertical de prismas hexagonais deitados com abertura frontal e conectores.',
  },
]);

export const architecturalStyleRegistry = new StrictRegistry<ArchitecturalStyleEntry>([
  {
    id: 'minimalist',
    label: 'Minimalista contemporâneo',
    version: 1,
    status: 'available',
    familyGroup: 'modern',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Cobertura plana com platibanda, vãos panorâmicos, guarda-corpo de vidro e reboco liso.',
    rules: {
      roofType: 'flat',
      roofOverhang: 0.25,
      windowType: 'panoramic',
      doorType: 'modern',
      railingType: 'glass',
      wallTexture: 'stucco',
      hasCornerPillars: false,
      hasFloorTrim: true,
      hasLouvers: true,
      hasFlowerBoxes: false,
      architecture: {
        hasWindowMoldings: false,
        shutters: 'none',
        railingJoin: 'mitered',
      },
      colors: { wall: '#f3f1ec', accent: '#cbd5e1', roof: '#334155', frame: '#1e293b', door: '#9a5b32', glass: '#7dd3fc' },
    },
  },
  {
    id: 'scandinavian',
    label: 'Escandinavo',
    version: 1,
    status: 'available',
    familyGroup: 'modern',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint', 'pitched-timber-frame'],
    structuralSummary: 'Madeira clara, telhado inclinado limpo, vãos amplos e paleta sóbria.',
    rules: {
      roofType: 'shed',
      roofOverhang: 0.45,
      windowType: 'casement',
      doorType: 'double',
      railingType: 'wood',
      wallTexture: 'wood',
      hasCornerPillars: false,
      hasFloorTrim: false,
      hasLouvers: true,
      architecture: {
        hasWindowMoldings: false,
        shutters: 'none',
      },
      colors: { wall: '#e8e2d8', accent: '#b7aea2', roof: '#3f3a36', frame: '#262320', door: '#b45309', glass: '#93c5fd' },
    },
  },
  {
    id: 'urban-contemporary',
    label: 'Urbano contemporâneo',
    version: 1,
    status: 'available',
    familyGroup: 'modern',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Concreto aparente, esquadrias escuras, guarda-corpo de vidro e modulação urbana.',
    rules: {
      roofType: 'flat',
      roofOverhang: 0.15,
      windowType: 'modern',
      doorType: 'commercial',
      railingType: 'glass',
      wallTexture: 'concrete',
      hasCornerPillars: true,
      hasFloorTrim: true,
      hasLouvers: true,
      colors: { wall: '#e2e8f0', accent: '#64748b', roof: '#1e293b', frame: '#0f172a', door: '#9a5b32', glass: '#38bdf8' },
    },
  },
  {
    id: 'storybook-vernacular',
    label: 'Vernacular de sobrado',
    version: 1,
    status: 'available',
    familyGroup: 'vernacular',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Duas águas, alvenaria de tijolo, janelas em grade com floreiras e pilares de canto.',
    rules: {
      roofType: 'gable',
      roofOverhang: 0.4,
      windowType: 'grid',
      doorType: 'cartoon',
      railingType: 'bars',
      wallTexture: 'brick',
      hasCornerPillars: true,
      hasFloorTrim: true,
      hasFlowerBoxes: true,
      colors: { wall: '#fdf2d6', accent: '#f5d89a', roof: '#e8682c', frame: '#ffffff', door: '#0284c7', glass: '#93c5fd' },
    },
  },
  {
    id: 'alpine',
    label: 'Alpino de montanha',
    version: 1,
    status: 'available',
    familyGroup: 'vernacular',
    compatibleArchetypes: ['pitched-timber-frame', 'rectangular-panel'],
    structuralSummary: 'Base em pedra, pavimento superior em madeira, beirais profundos, venezianas e águas-furtadas.',
    rules: {
      roofType: 'gable',
      roofOverhang: 0.78,
      windowType: 'grid',
      doorType: 'double',
      railingType: 'wood',
      wallTexture: 'wood',
      hasCornerPillars: true,
      hasFloorTrim: true,
      hasFlowerBoxes: true,
      architecture: {
        groundWallTexture: 'stone',
        upperWallTexture: 'wood',
        shutters: 'open',
        shutterStyle: 'paneled',
        hasDormers: true,
        railingJoin: 'mitered',
      },
      colors: { wall: '#c89b6a', accent: '#8a8d90', roof: '#4a3f35', frame: '#3b2f26', door: '#7a4a28', glass: '#a9d8cf' },
    },
  },
  {
    id: 'vernacular-rural',
    label: 'Rural agrícola',
    version: 1,
    status: 'available',
    familyGroup: 'vernacular',
    compatibleArchetypes: ['pitched-timber-frame'],
    structuralSummary: 'Madeira rústica, cobertura gambrel ou duas águas e portão duplo reforçado.',
    rules: {
      roofType: 'gambrel',
      roofOverhang: 0.5,
      windowType: 'grid',
      doorType: 'double',
      railingType: 'wood',
      wallTexture: 'wood',
      hasCornerPillars: true,
      hasFloorTrim: true,
      colors: { wall: '#a63a2b', accent: '#8a8d90', roof: '#4a3f35', frame: '#3b2f26', door: '#7a4a28', glass: '#a9d8cf' },
    },
  },
  {
    id: 'medieval',
    label: 'Medieval / Enxaimel',
    version: 1,
    status: 'available',
    familyGroup: 'historical',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint', 'pitched-timber-frame'],
    structuralSummary: 'Embasamento em pedra, pavimento superior rebocado com enxaimel, arcos ogivais e lanternas de parede.',
    rules: {
      roofType: 'gable',
      roofOverhang: 0.55,
      windowType: 'arch',
      doorType: 'pointed',
      railingType: 'wood',
      wallTexture: 'stucco',
      hasCornerPillars: true,
      hasFloorTrim: true,
      hasLouvers: false,
      architecture: {
        groundWallTexture: 'stone',
        upperWallTexture: 'stucco',
        hasWindowMoldings: true,
        hasWallLanterns: true,
        shutters: 'open',
        shutterStyle: 'paneled',
        hasDormers: true,
      },
      colors: { wall: '#e9dec8', accent: '#7c6f64', roof: '#5b392b', frame: '#3c2a1e', door: '#633720', glass: '#a3c9c7' },
    },
  },
  {
    id: 'mediterranean',
    label: 'Mediterrâneo',
    version: 1,
    status: 'available',
    familyGroup: 'vernacular',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Reboco claro, telha terracota quatro águas, janelas arqueadas com venezianas e floreiras.',
    rules: {
      roofType: 'hip',
      roofOverhang: 0.45,
      windowType: 'arch',
      doorType: 'arch',
      railingType: 'ornate',
      wallTexture: 'stucco',
      hasCornerPillars: false,
      hasFloorTrim: true,
      hasFlowerBoxes: true,
      architecture: {
        shutters: 'open',
        shutterStyle: 'louvered',
        hasWindowMoldings: true,
        hasBalconyPlanters: true,
      },
      colors: { wall: '#faeadb', accent: '#e5b892', roof: '#b8431b', frame: '#5c2814', door: '#0f766e', glass: '#67e8f9' },
    },
  },
  {
    id: 'brutalism',
    label: 'Brutalista',
    version: 1,
    status: 'available',
    familyGroup: 'modern',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Concreto maciço, volumetria monolítica, brises pronunciados e guarda-corpo sólido.',
    rules: {
      roofType: 'flat',
      roofOverhang: 0.1,
      windowType: 'industrial',
      doorType: 'industrial',
      railingType: 'solid',
      wallTexture: 'concrete',
      hasCornerPillars: true,
      hasFloorTrim: true,
      hasLouvers: true,
      hasFlowerBoxes: false,
      architecture: {
        hasWindowMoldings: false,
        shutters: 'none',
        facadeWear: 'light',
      },
      colors: { wall: '#b8b5ae', accent: '#84817a', roof: '#5e5c57', frame: '#2a2a28', door: '#3f3d39', glass: '#7ea1b2' },
    },
  },
  {
    id: 'fairy-fantasy',
    label: 'Fantasia orgânica',
    version: 1,
    status: 'available',
    familyGroup: 'fantasy',
    compatibleArchetypes: ['organic-revolution-loft'],
    structuralSummary: 'Casca fúngica com chapéu assimétrico, janelas radiais e lanternas acolhedoras.',
    rules: {
      wallTexture: 'stucco',
      colors: { wall: '#f0dfbb', accent: '#9b8262', roof: '#a64230', frame: '#5c3828', door: '#9b572e', glass: '#a9d8cf' },
    },
  },
  {
    id: 'biomimetic',
    label: 'Biomimético celular',
    version: 1,
    status: 'available',
    familyGroup: 'organic',
    compatibleArchetypes: ['hexagonal-cellular'],
    structuralSummary: 'Módulos hexagonais em madeira/cerâmica, grandes aberturas de vidro e terraços verdes.',
    rules: {
      wallTexture: 'wood',
      colors: { wall: '#c99a5b', accent: '#9b8262', roof: '#a64230', frame: '#7a4a28', door: '#9b572e', glass: '#8fbdb7' },
    },
  },
  {
    id: 'solarpunk',
    label: 'Solarpunk',
    version: 1,
    status: 'available',
    familyGroup: 'futurist',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint', 'hexagonal-cellular'],
    structuralSummary: 'Terraços verdes, pérgola, brises de sombreamento, painéis solares, jardineiras e madeira clara.',
    rules: {
      roofType: 'shed',
      roofOverhang: 0.65,
      windowType: 'panoramic',
      doorType: 'modern',
      railingType: 'wood',
      wallTexture: 'wood',
      hasCornerPillars: false,
      hasFloorTrim: true,
      hasLouvers: true,
      hasFlowerBoxes: true,
      hasSolarPanels: true,
      hasRoofGarden: true,
      hasAwning: false,
      architecture: {
        pergola: 'terrace',
        hasBalconyPlanters: true,
        hasCornerWindows: true,
        hasWindowMoldings: false,
        shutters: 'none',
      },
      colors: { wall: '#ede6d3', accent: '#6d9b6b', roof: '#4d6b53', frame: '#6e4f34', door: '#8a5a36', glass: '#7dd3c8' },
    },
  },
  {
    id: 'atompunk',
    label: 'Atompunk / Googie',
    version: 1,
    status: 'available',
    familyGroup: 'futurist',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Beirais amplos Space Age, balanço frontal, marquise, frisos, antenas e esquadrias panorâmicas.',
    rules: {
      roofType: 'shed',
      roofOverhang: 0.85,
      windowType: 'panoramic',
      doorType: 'commercial',
      railingType: 'cable',
      wallTexture: 'stucco',
      hasCornerPillars: false,
      hasFloorTrim: true,
      hasLouvers: true,
      hasFlowerBoxes: false,
      hasSolarPanels: false,
      hasRoofGarden: false,
      hasAwning: true,
      architecture: {
        cantilever: 'short',
        hasCornerWindows: true,
        hasAntennas: true,
        hasWindowMoldings: false,
        hasBayWindows: false,
        shutters: 'none',
      },
      colors: { wall: '#f2f5f7', accent: '#38b2ac', roof: '#2d4a5e', frame: '#94a3b8', door: '#0d9488', glass: '#67e8f9' },
    },
  },
  {
    id: 'art-nouveau',
    label: 'Art Nouveau',
    version: 1,
    status: 'available',
    familyGroup: 'historical',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Cobertura chanfrada, vãos arqueados com molduras, bay windows, gradil ornamental, lanternas e floreiras.',
    rules: {
      roofType: 'chamferedHip',
      roofOverhang: 0.45,
      windowType: 'arch',
      doorType: 'arch',
      railingType: 'ornate',
      wallTexture: 'stucco',
      hasCornerPillars: true,
      hasFloorTrim: true,
      hasLouvers: false,
      hasFlowerBoxes: true,
      hasSolarPanels: false,
      hasRoofGarden: false,
      hasAwning: false,
      architecture: {
        hasWindowMoldings: true,
        hasBayWindows: true,
        hasWallLanterns: true,
        hasBalconyPlanters: true,
        shutters: 'open',
        shutterStyle: 'paneled',
      },
      colors: { wall: '#f4efe1', accent: '#7c9a82', roof: '#3d5a58', frame: '#3b4d3e', door: '#6b4c35', glass: '#eab308' },
    },
  },
  {
    id: 'japanese',
    label: 'Japonês tradicional',
    version: 1,
    status: 'planned',
    familyGroup: 'vernacular',
    compatibleArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    structuralSummary: 'Grade modular, engawa, esquadrias deslizantes shoji e beirais profundos (planejado).',
    rules: {},
  },
  {
    id: 'gothic',
    label: 'Gótico',
    version: 1,
    status: 'planned',
    familyGroup: 'historical',
    compatibleArchetypes: ['rectangular-panel', 'pitched-timber-frame'],
    structuralSummary: 'Arcos ogivais verticais, contrafortes, rosáceas e pináculos (planejado).',
    rules: {},
  },
  {
    id: 'art-deco',
    label: 'Art Déco',
    version: 1,
    status: 'planned',
    familyGroup: 'modern',
    compatibleArchetypes: ['rectangular-panel'],
    structuralSummary: 'Escalonamentos verticais, frisos geométricos e ornamentação metálica (planejado).',
    rules: {},
  },
]);

export const artisticProfileRegistry = new StrictRegistry<ArtisticProfileEntry>([
  {
    id: 'standard-pbr',
    label: 'PBR Studio',
    status: 'available',
    shaderMode: 'standard',
    description: 'Iluminação PBR padrão com mapas procedurais e acabamento equilibrado.',
  },
  {
    id: 'realistic-low-poly',
    label: 'Realistic Low Poly',
    status: 'available',
    shaderMode: 'realisticLowPoly',
    description: 'Mapas PBR de alta definição sobre geometria low-poly limpa.',
  },
  {
    id: 'retro-ps1',
    label: 'Retro PS1',
    status: 'available',
    shaderMode: 'retroPs1',
    description: 'Pipeline Sony PlayStation 1 (240p pixelated, snap GTE, UV afim, Gouraud, dither 4x4, RGB555).',
  },
  {
    id: 'toon-studio',
    label: 'Toon Cel',
    status: 'available',
    shaderMode: 'toon',
    shaderDefaults: { celBands: 3, outlineWidth: 0.035 },
    description: 'Sombreamento em faixas cel com contorno estilizado.',
  },
  {
    id: 'comic-ink',
    label: 'Comic Ink',
    status: 'available',
    shaderMode: 'comic',
    description: 'Estilo quadrinhos com hachuras e traço de tinta.',
  },
  {
    id: 'studio-clay',
    label: 'Studio Clay',
    status: 'available',
    shaderMode: 'clay',
    description: 'Maquete monocromática em argila para avaliação volumétrica.',
  },
  {
    id: 'gooch-cad',
    label: 'Blueprint / Gooch CAD',
    status: 'available',
    shaderMode: 'blueprint',
    description: 'Leitura técnica em azul-plano com arestas destacadas.',
  },
  {
    id: 'hologram',
    label: 'Holograma',
    status: 'available',
    shaderMode: 'holo',
    description: 'Visualização holográfica translúcida com scanlines.',
  },
  {
    id: 'matcap-studio',
    label: 'Matcap Studio',
    status: 'available',
    shaderMode: 'matcapStudio',
    description: 'Escultura e leitura de curvatura por matcap.',
  },
  {
    id: 'xray-cutaway',
    label: 'X-Ray / Cutaway',
    status: 'available',
    shaderMode: 'xray',
    description: 'Raio-X para inspeção de interiores e estrutura interna.',
  },
  {
    id: 'paper-sketch',
    label: 'Paper / Sketch',
    status: 'available',
    shaderMode: 'sketch',
    description: 'Croqui arquitetônico em papel.',
  },
  {
    id: 'pixel-dither',
    label: 'Pixel / Dither',
    status: 'available',
    shaderMode: 'dither',
    description: 'Pontilhismo ordenado sobre paleta reduzida.',
  },
  {
    id: 'triplanar-pbr',
    label: 'Triplanar PBR',
    status: 'available',
    shaderMode: 'triplanar',
    description: 'Projeção triplanar sem costuras UV.',
  },
  {
    id: 'stylized-hq',
    label: 'Stylized HQ',
    status: 'available',
    shaderMode: 'realisticLowPoly',
    colorProfile: 'dramatic',
    shaderDefaults: { ambientOcclusion: true },
    description: 'Perfil estilizado PBR de alta fidelidade com acabamento contrastado sem alterar cores salvas.',
  },
  {
    id: 'cartoon-cozy',
    label: 'Cartoon Cozy',
    status: 'available',
    shaderMode: 'toon',
    colorProfile: 'warm',
    shaderDefaults: { celBands: 4, outlineWidth: 0.025, rimPower: 0.35 },
    description: 'Perfil aconchegante com paleta quente não destrutiva e sombreamento cel suave.',
  },
  {
    id: 'hand-painted',
    label: 'Hand-painted (planejado)',
    status: 'planned',
    description: 'Camadas pictóricas manuais dedicadas por slot (planejado).',
  },
  {
    id: 'retro-n64',
    label: 'Retro PC / N64 (planejado)',
    status: 'planned',
    description: 'Orçamento de textura filtrada bilinear retrô com limite próprio por cena (planejado).',
  },
]);

export const familyDescriptorRegistry = new StrictRegistry<FamilyDescriptor>([
  {
    id: 'rectangularBuilding',
    label: 'Edifício retangular e poligonal (L/T/U)',
    generatorVersion: 1,
    defaultTypologyId: 'single-family-residential',
    defaultArchetypeId: 'rectangular-panel',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    defaultStyleId: 'minimalist',
    description: 'Gerador paramétrico principal para casas, sobrados, prédios urbanos, lofts e Casa Terraço.',
  },
  {
    id: 'chalet',
    label: 'Chalé de montanha (A02)',
    generatorVersion: 1,
    defaultTypologyId: 'mountain-residential',
    defaultArchetypeId: 'pitched-timber-frame',
    supportedArchetypes: ['pitched-timber-frame'],
    defaultStyleId: 'alpine',
    description: 'Família de chalés alpinos, A-frame e refúgios.',
  },
  {
    id: 'barn',
    label: 'Celeiro rural (A19)',
    generatorVersion: 1,
    defaultTypologyId: 'agricultural-rural',
    defaultArchetypeId: 'pitched-timber-frame',
    supportedArchetypes: ['pitched-timber-frame'],
    defaultStyleId: 'vernacular-rural',
    description: 'Família rural com cobertura gambrel/duas águas, portão em X e silo.',
  },
  {
    id: 'cafe',
    label: 'Cafeteria e restaurante (A07)',
    generatorVersion: 1,
    defaultTypologyId: 'commercial-hospitality',
    defaultArchetypeId: 'rectangular-panel',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint'],
    defaultStyleId: 'urban-contemporary',
    description: 'Família comercial com vitrine, toldo, letreiro e área externa.',
  },
  {
    id: 'mushroomHouse',
    label: 'Casa-cogumelo (O04)',
    generatorVersion: 9,
    defaultTypologyId: 'organic-dwelling',
    defaultArchetypeId: 'organic-revolution-loft',
    supportedArchetypes: ['organic-revolution-loft'],
    defaultStyleId: 'fairy-fantasy',
    description: 'Família orgânica com casca fúngica deformável e componentes rígidos adaptados.',
  },
  {
    id: 'hiveHouse',
    label: 'Casa-colmeia (O06)',
    generatorVersion: 1,
    defaultTypologyId: 'modular-organic-housing',
    defaultArchetypeId: 'hexagonal-cellular',
    supportedArchetypes: ['hexagonal-cellular'],
    defaultStyleId: 'biomimetic',
    description: 'Família celular com prismas hexagonais deitados voltados para +Z.',
  },
  {
    id: 'tavern',
    label: 'Taverna fantástica (F08)',
    generatorVersion: 1,
    defaultTypologyId: 'fantasy-tavern',
    defaultArchetypeId: 'rectangular-panel',
    supportedArchetypes: ['rectangular-panel', 'polygonal-footprint', 'pitched-timber-frame'],
    defaultStyleId: 'storybook-vernacular',
    description: 'Família fantástica modular com enxaimel 3D, balanço, lanternas e mesas externas.',
  },
]);

export function resolveCurrentArchetypeId(familyId: FamilyId, parameters: BuildingParameters): string {
  if (familyId === 'rectangularBuilding' || familyId === 'cafe' || familyId === 'tavern') {
    return resolveHouseShape(parameters) === 'rectangle' ? 'rectangular-panel' : 'polygonal-footprint';
  }
  return familyDescriptorRegistry.require(familyId).defaultArchetypeId;
}

export interface StyleApplicationOutcome {
  readonly ok: true;
  readonly parameters: BuildingParameters;
  readonly appliedFields: readonly string[];
  readonly preservedLockedFields: readonly string[];
  readonly preservedAuthorialOverrides: readonly string[];
  readonly style: ArchitecturalStyleEntry;
}

export interface DesignAxisError {
  readonly ok: false;
  readonly code: string;
  readonly message: string;
}

function isPathLocked(path: string, lockedPaths: readonly string[]): boolean {
  return lockedPaths.some(
    (locked) => locked === path || path.startsWith(`${locked}.`),
  );
}

export function applyArchitecturalStyleNonDestructively(
  parameters: BuildingParameters,
  familyId: FamilyId,
  styleId: string,
  lockedPaths: readonly string[] = [],
): StyleApplicationOutcome | DesignAxisError {
  const style = architecturalStyleRegistry.get(styleId);
  if (!style) {
    return { ok: false, code: 'design.style.unknown', message: `Estilo arquitetônico desconhecido: ${styleId}` };
  }
  if (style.status !== 'available' && style.status !== 'experimental') {
    return {
      ok: false,
      code: 'design.style.unavailable',
      message: `Estilo arquitetônico "${style.id}" está marcado como "${style.status}" e não pode ser aplicado.`,
    };
  }

  const archetypeId = resolveCurrentArchetypeId(familyId, parameters);
  if (!style.compatibleArchetypes.includes(archetypeId)) {
    return {
      ok: false,
      code: 'design.incompatible',
      message: `O estilo "${style.id}" é incompatível com o arquétipo "${archetypeId}" (compatíveis: ${style.compatibleArchetypes.join(', ')}).`,
    };
  }

  const next = structuredClone(parameters);
  const appliedFields: string[] = [];
  const preservedLockedFields: string[] = [];
  const preservedAuthorialOverrides: string[] = [];
  const rules = style.rules;

  // Preserve polygonal L/T/U roof shapes when switching styles on polygonal footprints.
  const houseShape = resolveHouseShape(parameters);

  type ScalarRuleKey = keyof Pick<
    ArchitecturalStyleRules,
    | 'roofType'
    | 'roofOverhang'
    | 'windowType'
    | 'doorType'
    | 'railingType'
    | 'wallTexture'
    | 'hasCornerPillars'
    | 'hasFloorTrim'
    | 'hasLouvers'
    | 'hasFlowerBoxes'
    | 'hasSolarPanels'
    | 'hasRoofGarden'
    | 'hasAwning'
  >;

  const assignScalarRule = <Key extends ScalarRuleKey>(key: Key) => {
    const ruleValue = rules[key];
    if (ruleValue === undefined) return;
    const path = `parameters.${key}`;
    if (isPathLocked(path, lockedPaths)) {
      preservedLockedFields.push(path);
      return;
    }
    if (key === 'roofType' && houseShape !== 'rectangle') {
      preservedAuthorialOverrides.push('parameters.roofType (preservado pela planta L/T/U)');
      return;
    }
    next[key] = ruleValue as BuildingParameters[Key];
    appliedFields.push(path);
  };

  const scalarKeys: readonly ScalarRuleKey[] = [
    'roofType',
    'roofOverhang',
    'windowType',
    'doorType',
    'railingType',
    'wallTexture',
    'hasCornerPillars',
    'hasFloorTrim',
    'hasLouvers',
    'hasFlowerBoxes',
    'hasSolarPanels',
    'hasRoofGarden',
    'hasAwning',
  ];

  for (const key of scalarKeys) {
    assignScalarRule(key);
  }

  if (rules.colors) {
    if (isPathLocked('parameters.colors', lockedPaths)) {
      preservedLockedFields.push('parameters.colors');
    } else {
      const nextColors = { ...next.colors };
      for (const colorKey of Object.keys(rules.colors) as Array<keyof AssetColors>) {
        const colorPath = `parameters.colors.${colorKey}`;
        if (isPathLocked(colorPath, lockedPaths)) {
          preservedLockedFields.push(colorPath);
          continue;
        }
        nextColors[colorKey] = rules.colors[colorKey];
        appliedFields.push(colorPath);
      }
      next.colors = nextColors;
    }
  }

  if (rules.architecture) {
    const nextArchitecture: Partial<ArchitectureOptions> = { ...next.architecture };
    for (const [archKey, archValue] of Object.entries(rules.architecture)) {
      const path = `parameters.architecture.${archKey}`;
      if (isPathLocked(path, lockedPaths)) {
        preservedLockedFields.push(path);
        continue;
      }
      (nextArchitecture as Record<string, unknown>)[archKey] = archValue;
      appliedFields.push(path);
    }
    next.architecture = nextArchitecture;
  }

  // Record preserved user authorial structures that style changes never erase.
  if (parameters.architecture?.signText) {
    preservedAuthorialOverrides.push('parameters.architecture.signText');
  }
  if (parameters.windowLayout) {
    preservedAuthorialOverrides.push('parameters.windowLayout');
  }
  if (parameters.customMaterials && Object.keys(parameters.customMaterials).length > 0) {
    preservedAuthorialOverrides.push('parameters.customMaterials');
  }

  return {
    ok: true,
    parameters: next,
    appliedFields,
    preservedLockedFields,
    preservedAuthorialOverrides,
    style,
  };
}

export function applyArtisticProfile(
  currentShader: ShaderSettings,
  artisticProfileId: string,
): {
  ok: true;
  shader: ShaderSettings;
  profile: ArtisticProfileEntry;
  colorProfile?: ArchitectureOptions['artisticProfile'];
} | DesignAxisError {
  const profile = artisticProfileRegistry.get(artisticProfileId);
  if (!profile) {
    return { ok: false, code: 'design.profile.unknown', message: `Perfil artístico desconhecido: ${artisticProfileId}` };
  }
  if (profile.status !== 'available' && profile.status !== 'experimental') {
    return {
      ok: false,
      code: 'design.profile.unavailable',
      message: `Perfil artístico "${profile.id}" está marcado como "${profile.status}".`,
    };
  }
  if (!profile.shaderMode) {
    return {
      ok: false,
      code: 'design.profile.unmapped',
      message: `Perfil artístico "${profile.id}" não possui shader configurado.`,
    };
  }
  return {
    ok: true,
    shader: {
      ...currentShader,
      ...profile.shaderDefaults,
      mode: profile.shaderMode,
    },
    profile,
    ...(profile.colorProfile ? { colorProfile: profile.colorProfile } : {}),
  };
}

export function listAllDesignRegistries() {
  return {
    families: knownFamilyIds.map((id) => familyDescriptorRegistry.require(id)),
    typologies: typologyRegistry.list(),
    structuralArchetypes: structuralArchetypeRegistry.list(),
    architecturalStyles: architecturalStyleRegistry.list(),
    artisticProfiles: artisticProfileRegistry.list(),
  };
}
