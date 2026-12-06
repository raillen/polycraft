import { getArchitectureOptions, resolveWeatheringLevel } from '../model/architecture';
import type { WeatheringLevel } from '../model/architecture';
import {
  applyArtisticProfileColor,
  getArtisticProfileSettings,
  resolveArtisticFinish,
} from '../model/artistic-profiles';
import type { ArtisticProfile, ArtisticProfileSettings } from '../model/artistic-profiles';
import type { CustomMaterialOverride, CustomMaterialSlot } from '../model/custom-materials';
import type { BuildingParameters } from '../model/parameters';
import { detectSpecializedFamilies } from '../model/recipe-migration';
import type { FamilyId } from '../model/recipe-v2';
import type { ShaderMode, ShaderSettings } from '../model/settings';
import { resolveFloorWallTexture } from './plan-builder';

export type SemanticMaterialSlotId =
  | 'foundation'
  | 'exteriorWall'
  | 'roof'
  | 'frame'
  | 'doorLeaf'
  | 'glazing'
  | 'trim'
  | 'pavement'
  | 'vegetation'
  | 'woodAccent'
  | 'emissive';

export type SemanticMaterialFamily =
  | 'masonry'
  | 'stone'
  | 'concrete'
  | 'wood'
  | 'ceramic'
  | 'metal'
  | 'glass'
  | 'organic'
  | 'terrain'
  | 'emissive';

export type MaterialSlotSource =
  | 'custom-texture'
  | 'custom-override'
  | 'procedural-pbr'
  | 'procedural-color';

export type ExportFidelityStatus = 'exact' | 'approximate' | 'unsupported';

export type ExportTargetFormat = 'glb' | 'obj' | 'html' | 'json';

export interface SemanticMaterialSlotManifest {
  readonly slot: SemanticMaterialSlotId;
  readonly customSlotKey: CustomMaterialSlot | null;
  readonly source: MaterialSlotSource;
  readonly materialFamily: SemanticMaterialFamily;
  readonly baseColorSrgb: string;
  readonly displayColorSrgb: string;
  readonly texturePattern: string;
  readonly floorPatterns?: readonly { readonly floorIndex: number; readonly pattern: string }[];
  readonly hasCustomMaps: {
    readonly albedo: boolean;
    readonly normal: boolean;
    readonly roughness: boolean;
  };
  readonly customName?: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly opacity: number;
  readonly alphaMode: 'OPAQUE' | 'BLEND';
  readonly normalConvention: 'OpenGL (+Y)';
  readonly uvMapping: 'physical-length' | 'triplanar-world' | 'procedural-parametric';
  readonly offlineSafe: true;
}

export interface WeatheringChannelManifest {
  readonly facade: {
    readonly level: WeatheringLevel;
    readonly intensity: number;
    readonly mossAmount: number;
    readonly seed: number;
  };
  readonly door: { readonly level: WeatheringLevel; readonly inherited: boolean };
  readonly window: { readonly level: WeatheringLevel; readonly inherited: boolean };
  readonly component: { readonly level: WeatheringLevel; readonly inherited: boolean };
  readonly activeChannels: readonly string[];
  readonly altersCollisionGeometry: false;
}

export interface ExportFormatFidelityReport {
  readonly format: ExportTargetFormat;
  readonly status: ExportFidelityStatus;
  readonly preservesGeometry: true;
  readonly preservesPbrMaterials: ExportFidelityStatus;
  readonly preservesWeathering: ExportFidelityStatus;
  readonly preservesCustomShaders: ExportFidelityStatus;
  readonly preservesArticulations: ExportFidelityStatus;
  readonly losses: readonly string[];
  readonly notes: readonly string[];
}

export interface MaterialFidelityManifest {
  readonly schemaVersion: 1;
  readonly familyId: FamilyId;
  readonly artisticProfile: {
    readonly shaderMode: ShaderMode;
    readonly colorProfile: ArtisticProfile;
    readonly nonDestructiveToSavedColors: true;
    readonly finishSettings: ArtisticProfileSettings;
  };
  readonly weathering: WeatheringChannelManifest;
  readonly customSlotCount: number;
  readonly semanticSlots: readonly SemanticMaterialSlotManifest[];
  readonly exportFidelity: Readonly<Record<ExportTargetFormat, ExportFormatFidelityReport>>;
}

const WALL_TEXTURE_TO_FAMILY: Record<BuildingParameters['wallTexture'], SemanticMaterialFamily> = {
  stucco: 'masonry',
  brick: 'masonry',
  concrete: 'concrete',
  wood: 'wood',
  stone: 'stone',
};

const NON_PBR_STYLIZED_MODES: ReadonlySet<ShaderMode> = new Set([
  'toon',
  'comic',
  'clay',
  'blueprint',
  'holo',
  'matcapStudio',
  'xray',
  'sketch',
  'dither',
]);

function roundMetric(value: number): number {
  return Number(value.toFixed(3));
}

function resolveSlotSource(
  customOverride: CustomMaterialOverride | undefined,
  usesProceduralTexture: boolean,
): MaterialSlotSource {
  if (customOverride?.mapDataUrl || customOverride?.normalDataUrl || customOverride?.roughnessDataUrl) {
    return 'custom-texture';
  }
  if (customOverride) {
    return 'custom-override';
  }
  return usesProceduralTexture ? 'procedural-pbr' : 'procedural-color';
}

function resolveUvMapping(shaderMode: ShaderMode, familyId: FamilyId): SemanticMaterialSlotManifest['uvMapping'] {
  if (shaderMode === 'triplanar') return 'triplanar-world';
  if (familyId === 'mushroomHouse') return 'procedural-parametric';
  return 'physical-length';
}

function buildSlotManifest(input: {
  slot: SemanticMaterialSlotId;
  customSlotKey: CustomMaterialSlot | null;
  materialFamily: SemanticMaterialFamily;
  defaultColor: string;
  defaultRoughness: number;
  defaultMetalness: number;
  texturePattern: string;
  usesProceduralTexture: boolean;
  opacity?: number;
  alphaMode?: 'OPAQUE' | 'BLEND';
  floorPatterns?: readonly { readonly floorIndex: number; readonly pattern: string }[];
  customOverride?: CustomMaterialOverride;
  colorProfile: ArtisticProfile;
  uvMapping: SemanticMaterialSlotManifest['uvMapping'];
}): SemanticMaterialSlotManifest {
  const baseColorSrgb = (input.customOverride?.color ?? input.defaultColor).toLowerCase();
  const displayColorSrgb = applyArtisticProfileColor(baseColorSrgb, input.colorProfile);
  const rawRoughness = input.customOverride?.roughness ?? input.defaultRoughness;
  const rawMetalness = input.customOverride?.metalness ?? input.defaultMetalness;
  const finish = resolveArtisticFinish(rawRoughness, rawMetalness, input.colorProfile);
  const hasCustomMaps = {
    albedo: Boolean(input.customOverride?.mapDataUrl),
    normal: Boolean(input.customOverride?.normalDataUrl),
    roughness: Boolean(input.customOverride?.roughnessDataUrl),
  };

  return {
    slot: input.slot,
    customSlotKey: input.customSlotKey,
    source: resolveSlotSource(input.customOverride, input.usesProceduralTexture),
    materialFamily: input.materialFamily,
    baseColorSrgb,
    displayColorSrgb,
    texturePattern: input.texturePattern,
    ...(input.floorPatterns && input.floorPatterns.length > 0 ? { floorPatterns: input.floorPatterns } : {}),
    hasCustomMaps,
    ...(input.customOverride?.name ? { customName: input.customOverride.name } : {}),
    roughness: roundMetric(finish.roughness),
    metalness: roundMetric(finish.metalness),
    opacity: roundMetric(input.opacity ?? 1),
    alphaMode: input.alphaMode ?? 'OPAQUE',
    normalConvention: 'OpenGL (+Y)',
    uvMapping: input.uvMapping,
    offlineSafe: true,
  };
}

function buildWeatheringManifest(parameters: BuildingParameters): WeatheringChannelManifest {
  const architecture = getArchitectureOptions(parameters.architecture);
  const facadeLevel = architecture.facadeWear;
  const doorLevel = resolveWeatheringLevel(architecture.doorWear, facadeLevel);
  const windowLevel = resolveWeatheringLevel(architecture.windowWear, facadeLevel);
  const componentLevel = resolveWeatheringLevel(architecture.componentWear, facadeLevel);

  const anyActive =
    facadeLevel !== 'clean' ||
    doorLevel !== 'clean' ||
    windowLevel !== 'clean' ||
    componentLevel !== 'clean';

  const activeChannels: string[] = [];
  if (anyActive) {
    activeChannels.push('vertexColorPatina', 'normalMicroRelief', 'ormRoughnessAo');
  }
  if (facadeLevel !== 'clean') {
    activeChannels.push('facadeWearBake');
    if (architecture.facadeMossAmount > 0.01) {
      activeChannels.push('mossAccumulation');
    }
  }

  return {
    facade: {
      level: facadeLevel,
      intensity: roundMetric(architecture.facadeWearIntensity),
      mossAmount: roundMetric(architecture.facadeMossAmount),
      seed: architecture.weatheringSeed,
    },
    door: {
      level: doorLevel,
      inherited: architecture.doorWear === 'inherit',
    },
    window: {
      level: windowLevel,
      inherited: architecture.windowWear === 'inherit',
    },
    component: {
      level: componentLevel,
      inherited: architecture.componentWear === 'inherit',
    },
    activeChannels,
    altersCollisionGeometry: false,
  };
}

function buildExportFidelityMatrix(
  parameters: BuildingParameters,
  shader: ShaderSettings,
  weathering: WeatheringChannelManifest,
): Readonly<Record<ExportTargetFormat, ExportFormatFidelityReport>> {
  const architecture = getArchitectureOptions(parameters.architecture);
  const mode = shader.mode;
  const isTriplanar = mode === 'triplanar';
  const isRetroPs1 = mode === 'retroPs1';
  const isStylizedNonPbr = NON_PBR_STYLIZED_MODES.has(mode);
  const hasWeathering = weathering.activeChannels.length > 0;
  const hasNonNaturalProfile = architecture.artisticProfile !== 'natural';

  const glbLosses: string[] = [];
  const glbNotes: string[] = [
    'Geometria, hierarquia de nós, pivôs de articulação e escala métrica (+Y up, 1 unidade = 1 metro) preservados.',
  ];

  let glbStatus: ExportFidelityStatus = 'exact';
  let glbPbr: ExportFidelityStatus = 'exact';
  let glbCustomShaders: ExportFidelityStatus = 'exact';
  const glbWeathering: ExportFidelityStatus = hasWeathering ? 'approximate' : 'exact';

  if (isTriplanar) {
    glbStatus = 'approximate';
    glbPbr = 'approximate';
    glbCustomShaders = 'approximate';
    glbLosses.push(
      'Modo Triplanar utiliza bake por eixo dominante (src/rendering/triplanar-bake.ts); a mistura suave entre três projeções em costuras curvas é aproximada no GLB.',
    );
  } else if (isRetroPs1) {
    glbStatus = 'approximate';
    glbCustomShaders = 'unsupported';
    glbLosses.push(
      'Efeitos de shader Retro PS1 (snap de vértice GTE, UV afim, dither 4x4 e quantização RGB555) são exclusivos da viewport e não portáveis nativamente em glTF PBR padrão.',
    );
  } else if (isStylizedNonPbr) {
    glbStatus = 'approximate';
    glbCustomShaders = 'unsupported';
    glbLosses.push(
      `Shader estilizado "${mode}" é exclusivo da viewport; o GLB exporta os canais PBR subjacentes.`,
    );
  }

  if (hasWeathering) {
    glbNotes.push(
      'Desgaste é exportado via mapas normal/ORM e cores por vértice; variações dependentes de shader de viewport podem diferir em engines externas.',
    );
  }
  if (hasNonNaturalProfile) {
    glbNotes.push(
      `Perfil artístico "${architecture.artisticProfile}" ajusta cor/rugosidade na renderização sem alterar as cores autorais salvas na receita.`,
    );
  }
  if (parameters.glassOpacity < 0.99) {
    glbNotes.push(
      'Vidraças exportadas com alphaMode BLEND; refração física depende da engine de destino.',
    );
  }
  if (parameters.hasChimney) {
    glbNotes.push(
      'Partículas animadas de fumaça da chaminé são efeitos de viewport e são omitidas do asset 3D exportado.',
    );
  }

  const objLosses: string[] = [
    'Wavefront OBJ omite mapas PBR (normal, roughness, metalness, AO), cores por vértice de desgaste, shaders customizados e pivôs/animações de articulação.',
  ];
  if (parameters.customMaterials && Object.keys(parameters.customMaterials).length > 0) {
    objLosses.push('Texturas customizadas embutidas nos slots não são empacotadas no arquivo .obj.');
  }

  const htmlLosses: string[] = [];
  let htmlStatus: ExportFidelityStatus = 'exact';
  if (isRetroPs1 || isStylizedNonPbr) {
    htmlStatus = 'approximate';
    htmlLosses.push(
      `Visualizador HTML autônomo reproduz a malha PBR sem o pipeline de shader customizado "${mode}".`,
    );
  }

  return {
    glb: {
      format: 'glb',
      status: glbStatus,
      preservesGeometry: true,
      preservesPbrMaterials: glbPbr,
      preservesWeathering: glbWeathering,
      preservesCustomShaders: glbCustomShaders,
      preservesArticulations: 'exact',
      losses: glbLosses,
      notes: glbNotes,
    },
    obj: {
      format: 'obj',
      status: 'approximate',
      preservesGeometry: true,
      preservesPbrMaterials: 'unsupported',
      preservesWeathering: 'unsupported',
      preservesCustomShaders: 'unsupported',
      preservesArticulations: 'unsupported',
      losses: objLosses,
      notes: ['Exporta malha triangulada com grupos nomeados, normais e coordenadas UV.'],
    },
    html: {
      format: 'html',
      status: htmlStatus,
      preservesGeometry: true,
      preservesPbrMaterials: isTriplanar ? 'approximate' : 'exact',
      preservesWeathering: glbWeathering,
      preservesCustomShaders: htmlStatus,
      preservesArticulations: 'exact',
      losses: htmlLosses,
      notes: ['Visualizador autônomo offline com câmera orbital e iluminação integrada.'],
    },
    json: {
      format: 'json',
      status: 'exact',
      preservesGeometry: true,
      preservesPbrMaterials: 'exact',
      preservesWeathering: 'exact',
      preservesCustomShaders: 'exact',
      preservesArticulations: 'exact',
      losses: [],
      notes: [
        'Receita serializa parâmetros, materiais customizados em base64, seed de desgaste, shader, locks e overrides sem dependência de rede.',
      ],
    },
  };
}

export function buildMaterialFidelityManifest(
  parameters: BuildingParameters,
  shader: ShaderSettings,
  options?: { readonly familyId?: FamilyId },
): MaterialFidelityManifest {
  const familyId = options?.familyId ?? detectSpecializedFamilies(parameters)[0] ?? 'rectangularBuilding';
  const architecture = getArchitectureOptions(parameters.architecture);
  const colorProfile = architecture.artisticProfile;
  const finishSettings = getArtisticProfileSettings(colorProfile);
  const custom = parameters.customMaterials;
  const usesProceduralTexture = parameters.textureStrength > 0.02;
  const uvMapping = resolveUvMapping(shader.mode, familyId);
  const weathering = buildWeatheringManifest(parameters);

  const floorPatterns: { readonly floorIndex: number; readonly pattern: string }[] = [];
  if (familyId === 'rectangularBuilding' || familyId === 'cafe' || familyId === 'tavern') {
    for (let floor = 1; floor <= parameters.floors; floor++) {
      floorPatterns.push({
        floorIndex: floor,
        pattern: resolveFloorWallTexture(parameters, floor),
      });
    }
  }

  const wallFamily: SemanticMaterialFamily =
    familyId === 'mushroomHouse'
      ? 'organic'
      : WALL_TEXTURE_TO_FAMILY[parameters.wallTexture];

  const roofFamily: SemanticMaterialFamily =
    familyId === 'mushroomHouse'
      ? 'organic'
      : parameters.roofType === 'flat'
        ? 'concrete'
        : 'ceramic';

  const semanticSlots: SemanticMaterialSlotManifest[] = [
    buildSlotManifest({
      slot: 'foundation',
      customSlotKey: 'foundation',
      materialFamily: 'stone',
      defaultColor: '#7b8288',
      defaultRoughness: 0.9,
      defaultMetalness: 0.04,
      texturePattern: 'stone',
      usesProceduralTexture,
      customOverride: custom?.foundation,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'exteriorWall',
      customSlotKey: 'wall',
      materialFamily: wallFamily,
      defaultColor: parameters.colors.wall,
      defaultRoughness: parameters.wallTexture === 'wood' ? 0.78 : 0.85,
      defaultMetalness: 0.04,
      texturePattern: familyId === 'mushroomHouse' ? 'organic-stem' : parameters.wallTexture,
      floorPatterns,
      usesProceduralTexture,
      customOverride: custom?.wall,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'roof',
      customSlotKey: 'roof',
      materialFamily: roofFamily,
      defaultColor: parameters.colors.roof,
      defaultRoughness: 0.72,
      defaultMetalness: 0.08,
      texturePattern: familyId === 'mushroomHouse' ? 'organic-cap' : `roof-${parameters.roofType}`,
      usesProceduralTexture,
      customOverride: custom?.roof,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'frame',
      customSlotKey: 'frame',
      materialFamily: 'metal',
      defaultColor: parameters.colors.frame,
      defaultRoughness: 0.48,
      defaultMetalness: 0.25,
      texturePattern: 'frame',
      usesProceduralTexture: false,
      customOverride: custom?.frame,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'doorLeaf',
      customSlotKey: 'door',
      materialFamily: 'wood',
      defaultColor: parameters.colors.door,
      defaultRoughness: 0.68,
      defaultMetalness: 0.06,
      texturePattern: `door-${parameters.doorType}`,
      usesProceduralTexture,
      customOverride: custom?.door,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'glazing',
      customSlotKey: null,
      materialFamily: 'glass',
      defaultColor: parameters.colors.glass,
      defaultRoughness: 0.08,
      defaultMetalness: 0.1,
      texturePattern: 'glass',
      usesProceduralTexture: false,
      opacity: parameters.glassOpacity,
      alphaMode: parameters.glassOpacity < 0.99 ? 'BLEND' : 'OPAQUE',
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'trim',
      customSlotKey: 'accent',
      materialFamily: 'masonry',
      defaultColor: parameters.colors.accent,
      defaultRoughness: 0.76,
      defaultMetalness: 0.05,
      texturePattern: 'accent-trim',
      usesProceduralTexture,
      customOverride: custom?.accent,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'pavement',
      customSlotKey: 'pavement',
      materialFamily: 'terrain',
      defaultColor: '#9ca3af',
      defaultRoughness: 0.92,
      defaultMetalness: 0.02,
      texturePattern: 'pavement',
      usesProceduralTexture,
      customOverride: custom?.pavement,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'vegetation',
      customSlotKey: 'grass',
      materialFamily: 'terrain',
      defaultColor: '#5a8f49',
      defaultRoughness: 0.95,
      defaultMetalness: 0,
      texturePattern: 'foliage',
      usesProceduralTexture,
      customOverride: custom?.grass,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'woodAccent',
      customSlotKey: 'woodAccent',
      materialFamily: 'wood',
      defaultColor: '#9a6b42',
      defaultRoughness: 0.78,
      defaultMetalness: 0.04,
      texturePattern: 'wood',
      usesProceduralTexture,
      customOverride: custom?.woodAccent,
      colorProfile,
      uvMapping,
    }),
    buildSlotManifest({
      slot: 'emissive',
      customSlotKey: null,
      materialFamily: 'emissive',
      defaultColor: parameters.windowGlow ? '#ffe29a' : '#2b2d30',
      defaultRoughness: 0.25,
      defaultMetalness: 0,
      texturePattern: parameters.windowGlow ? 'warm-glow' : 'inactive',
      usesProceduralTexture: false,
      colorProfile,
      uvMapping,
    }),
  ];

  const customSlotCount = custom ? Object.keys(custom).length : 0;

  return {
    schemaVersion: 1,
    familyId,
    artisticProfile: {
      shaderMode: shader.mode,
      colorProfile,
      nonDestructiveToSavedColors: true,
      finishSettings,
    },
    weathering,
    customSlotCount,
    semanticSlots,
    exportFidelity: buildExportFidelityMatrix(parameters, shader, weathering),
  };
}
