import { optionValues } from './parameters';
import type { BuildingParameters } from './parameters';
import { isPresetName } from './presets';
import type { PresetName } from './presets';
import { renderQualities, shaderModes } from './settings';
import { isChaletVariant } from './chalet';
import { hiveDetailSettings, hiveFacadeLabels, hiveRanges, hiveSideStyleLabels, hiveStairLabels, hiveVariantLabels, hiveVarandaLevelLabels, hiveVarandaStyleLabels, hiveWallMaterialLabels } from './hive';
import { capAsymmetryRange, mushroomRanges } from './mushroom-house';
import { capFinishes } from './mushroom-palettes';
import { isValidSignText, signPlacements, signStyles } from './signs';
import { isTavernVariant } from './tavern';
import type { ShaderSettings, ViewportSettings } from './settings';
import { customMaterialSlots, isValidImageDataUrl } from './custom-materials';
import { facadeSides, maximumWindowColumns } from './window-layout';

export const recipeSchemaVersion = 1 as const;
export const generatorVersion = 1 as const;
export const maximumDocumentBytes = 1_048_576;

export interface RecipeMetadata {
  name: string;
  basePreset: PresetName | null;
  seed: number | null;
}

export interface RecipeDocumentV1 extends RecipeMetadata {
  schemaVersion: typeof recipeSchemaVersion;
  kind: 'recipe';
  generator: 'PolyCraft Studio';
  generatorVersion: number;
  generatorId?: 'mushroomHouse';
  category: 'Houses & Buildings';
  shader: ShaderSettings;
  params: BuildingParameters;
}

export interface CameraSnapshot {
  target: readonly [number, number, number];
  orbit: {
    radius: number;
    theta: number;
    phi: number;
  };
}

export interface ProjectDocumentV1 extends Omit<RecipeDocumentV1, 'kind'> {
  kind: 'project';
  viewport: ViewportSettings;
  camera: CameraSnapshot;
  aspect: number;
}

export type StudioDocumentV1 = RecipeDocumentV1 | ProjectDocumentV1;

export interface ValidationMessage {
  code: string;
  path: string;
  message: string;
}

export type ParseResult<Document> =
  | { ok: true; data: Document; warnings: ValidationMessage[] }
  | { ok: false; errors: ValidationMessage[] };

const numericRules = {
  floors: { minimum: 1, maximum: 10, integer: true },
  width: { minimum: 3.2, maximum: 14 },
  depth: { minimum: 3.2, maximum: 11 },
  floorHeight: { minimum: 1.8, maximum: 3.4 },
  foundationHeight: { minimum: 0.1, maximum: 1.2 },
  roofHeight: { minimum: 0.3, maximum: 12 },
  roofOverhang: { minimum: 0, maximum: 1.2 },
  windowWidth: { minimum: 0.5, maximum: 2.4 },
  windowHeight: { minimum: 0.5, maximum: 2 },
  windowColumns: { minimum: 1, maximum: 6, integer: true },
  windowFrame: { minimum: 0.04, maximum: 0.18 },
  doorWidth: { minimum: 0.75, maximum: 2.4 },
  doorHeight: { minimum: 1.5, maximum: 2.75 },
  balconyDepth: { minimum: 0.6, maximum: 2 },
  basePadding: { minimum: 0.8, maximum: 4.5 },
  textureStrength: { minimum: 0, maximum: 1 },
  glassOpacity: { minimum: 0.18, maximum: 0.85 },
} as const;

const booleanKeys = [
  'hasFloorTrim', 'hasCornerPillars', 'hasLouvers', 'hasArchitecturalDetails', 'topSetback',
  'hasChimney', 'hasAirConditioningUnits', 'hasSolarPanels', 'hasRoofGarden', 'hasFlowerBoxes',
  'windowGlow', 'hasCurtains', 'hasAwning', 'hasSteps', 'showBase', 'showFoliage',
] as const;

const colorKeys = ['wall', 'accent', 'roof', 'frame', 'door', 'glass'] as const;
const optionalKeys = ['seed', 'customMaterials', 'windowLayout', 'facadeWindowOptions', 'balconySides', 'architecture', 'mushroom', 'chalet', 'cafe', 'barn', 'hive', 'tavern'] as const;
const legacyAliases = {
  hasArchDetails: 'hasArchitecturalDetails',
  hasAcUnits: 'hasAirConditioningUnits',
  windowCols: 'windowColumns',
  doorPos: 'doorPosition',
} as const;

const architectureBooleanKeys = [
  'hasAnnexTerrace', 'hasCommercialGroundFloor', 'hasDetailedFacade', 'hasBayWindows', 'hasCornerWindows',
  'hasWindowMoldings', 'hasWallLanterns', 'hasBalconyPlanters',
  'hasDormers', 'hasWaterTank', 'hasElevatorTower', 'hasAntennas', 'hasNeonSign', 'hasPorch', 'hasExternalStair',
] as const;

const architectureChoices = {
  foundationShape: ['rectangle', 'lShape', 'tShape', 'uShape'],
  annexSide: ['none', 'left', 'right'],
  annexUse: ['garage', 'outbuilding', 'secondary', 'sunroom', 'carport'],
  garageDoor: ['slatted', 'tilt', 'raised', 'open'],
  cantilever: ['none', 'short', 'deep'],
  facadeWear: ['clean', 'light', 'strong'],
  doorWear: ['inherit', 'clean', 'light', 'strong'],
  windowWear: ['inherit', 'clean', 'light', 'strong'],
  componentWear: ['inherit', 'clean', 'light', 'strong'],
  artisticProfile: ['natural', 'warm', 'dramatic', 'monochrome'],
  signStyle: signStyles,
  signPlacement: signPlacements,
  groundWallTexture: ['inherit', ...optionValues.wallTexture],
  upperWallTexture: ['inherit', ...optionValues.wallTexture],
  shutters: ['none', 'open', 'ajar', 'closed'],
  shutterStyle: ['louvered', 'paneled', 'bifold'],
  blinds: ['none', 'open', 'half', 'closed'],
  blindsStyle: ['roller', 'venetian'],
  windowOpenState: ['closed', 'ajar', 'open'],
  entranceOpenState: ['closed', 'ajar', 'open'],
  balconyDoors: ['none', 'closed', 'ajar', 'open'],
  pergola: ['none', 'terrace', 'yard'],
  stairLayout: ['straight', 'corner', 'switchback', 'spiral', 'cantilever'],
  entranceSwing: ['closed', 'inward', 'outward'],
  railingJoin: ['standard', 'mitered'],
} as const;

export function serializeRecipeDocument(
  parameters: BuildingParameters,
  shader: ShaderSettings,
  metadata: RecipeMetadata = { name: 'Receita PolyCraft', basePreset: null, seed: parameters.seed ?? null },
): RecipeDocumentV1 {
  return {
    schemaVersion: recipeSchemaVersion,
    kind: 'recipe',
    generator: 'PolyCraft Studio',
    generatorVersion: parameters.mushroom ? 9 : generatorVersion,
    ...(parameters.mushroom ? { generatorId: 'mushroomHouse' as const } : {}),
    category: 'Houses & Buildings',
    name: metadata.name,
    basePreset: metadata.basePreset,
    seed: metadata.seed,
    shader,
    params: parameters,
  };
}

export function serializeProjectDocument(
  parameters: BuildingParameters,
  shader: ShaderSettings,
  viewport: ViewportSettings,
  camera: CameraSnapshot,
  aspect: number,
  metadata: RecipeMetadata = { name: 'Projeto PolyCraft', basePreset: null, seed: parameters.seed ?? null },
): ProjectDocumentV1 {
  return {
    ...serializeRecipeDocument(parameters, shader, metadata),
    kind: 'project',
    viewport,
    camera,
    aspect,
  };
}

export function parseStudioDocument(input: unknown): ParseResult<StudioDocumentV1> {
  if (!isRecord(input)) return failure('root.type', 'O arquivo deve conter um objeto JSON.');
  const warnings: ValidationMessage[] = [];
  const errors: ValidationMessage[] = [];
  const root = input.schemaVersion === undefined ? migrateLegacyRoot(input, warnings, errors) : input;
  if (errors.length > 0 || !root) return { ok: false, errors };

  validateRootKeys(root, errors);
  if (root.schemaVersion !== recipeSchemaVersion) {
    errors.push(message('schema.unsupported', 'schemaVersion', `A versão ${String(root.schemaVersion)} não é suportada.`));
  }
  if (root.kind !== 'recipe' && root.kind !== 'project') {
    errors.push(message('document.kind', 'kind', 'O tipo deve ser "recipe" ou "project".'));
  }
  if (root.generator !== 'PolyCraft Studio') errors.push(message('document.generator', 'generator', 'Gerador incompatível.'));
  const expectedGeneratorVersion = root.generatorId === 'mushroomHouse' ? 9 : generatorVersion;
  if (root.generatorVersion !== expectedGeneratorVersion) {
    errors.push(message('document.generatorVersion', 'generatorVersion', 'Versão do gerador incompatível.'));
  }
  if (root.generatorId !== undefined && root.generatorId !== 'mushroomHouse') {
    errors.push(message('document.generatorId', 'generatorId', 'Gerador específico incompatível.'));
  }
  if (root.category !== 'Houses & Buildings') errors.push(message('document.category', 'category', 'Categoria incompatível.'));
  if (typeof root.name !== 'string' || root.name.trim().length === 0 || root.name.length > 120) {
    errors.push(message('document.name', 'name', 'Informe um nome com 1 a 120 caracteres.'));
  }
  if (root.basePreset !== null && (typeof root.basePreset !== 'string' || !isPresetName(root.basePreset))) {
    errors.push(message('document.basePreset', 'basePreset', 'Preset base inválido.'));
  }
  if (root.seed !== null && !isSeed(root.seed)) {
    errors.push(message('document.seed', 'seed', 'A seed deve ser um inteiro entre 1 e 4294967295.'));
  }

  const shader = validateShader(root.shader, errors);
  const params = validateParameters(root.params, errors);
  if (params?.seed !== undefined && root.seed !== null && params.seed !== root.seed) {
    errors.push(message('document.seedMismatch', 'seed', 'A seed do documento difere da seed dos parâmetros.'));
  }

  if (root.kind === 'project') {
    const viewport = validateViewport(root.viewport, errors);
    const camera = validateCamera(root.camera, errors);
    if (typeof root.aspect !== 'number' || !Number.isFinite(root.aspect) || root.aspect <= 0 || root.aspect > 100) {
      errors.push(message('project.aspect', 'aspect', 'A proporção deve ser maior que zero e no máximo 100.'));
    }
    if (errors.length > 0 || !shader || !params || !viewport || !camera || typeof root.aspect !== 'number') {
      return { ok: false, errors };
    }
    return {
      ok: true,
      warnings,
      data: {
        schemaVersion: recipeSchemaVersion,
        kind: 'project',
        generator: 'PolyCraft Studio',
        generatorVersion: root.generatorVersion as number,
        ...(params.mushroom ? { generatorId: 'mushroomHouse' as const } : {}),
        category: 'Houses & Buildings',
        name: root.name as string,
        basePreset: root.basePreset as RecipeMetadata['basePreset'],
        seed: root.seed as number | null,
        shader,
        params,
        viewport,
        camera,
        aspect: root.aspect,
      },
    };
  }

  if (errors.length > 0 || !shader || !params) return { ok: false, errors };
  return {
    ok: true,
    warnings,
    data: {
      schemaVersion: recipeSchemaVersion,
      kind: 'recipe',
      generator: 'PolyCraft Studio',
      generatorVersion: root.generatorVersion as number,
      ...(params.mushroom ? { generatorId: 'mushroomHouse' as const } : {}),
      category: 'Houses & Buildings',
      name: root.name as string,
      basePreset: root.basePreset as RecipeMetadata['basePreset'],
      seed: root.seed as number | null,
      shader,
      params,
    },
  };
}

function migrateLegacyRoot(input: Record<string, unknown>, warnings: ValidationMessage[], errors: ValidationMessage[]): Record<string, unknown> | undefined {
  if (input.generator !== 'PolyCraft Studio'
      || (input.category !== 'Houses & Buildings' && input.category !== 'Organic Architecture')) {
    errors.push(message('schema.legacy', '', 'Formato legado inválido ou ausente.'));
    return undefined;
  }
  if (!isRecord(input.params)) {
    errors.push(message('params.type', 'params', 'Os parâmetros devem ser um objeto.'));
    return undefined;
  }
  const params = { ...input.params };
  for (const [alias, canonical] of Object.entries(legacyAliases)) {
    if (!(alias in params)) continue;
    if (canonical in params && params[alias] !== params[canonical]) {
      errors.push(message('params.aliasConflict', `params.${canonical}`, 'O alias legado conflita com o nome canônico.'));
      continue;
    }
    params[canonical] = params[alias];
    delete params[alias];
  }
  warnings.push(message('schema.migrated', 'schemaVersion', 'Receita legada migrada para a versão 1.'));
  return {
    schemaVersion: recipeSchemaVersion,
    kind: 'recipe',
    generator: 'PolyCraft Studio',
    generatorVersion,
    category: 'Houses & Buildings',
    name: 'Receita legada',
    basePreset: null,
    seed: isSeed(params.seed) ? params.seed : null,
    shader: input.shader,
    params,
  };
}

function validateRootKeys(root: Record<string, unknown>, errors: ValidationMessage[]) {
  const allowed = new Set<string>([
    'schemaVersion', 'kind', 'generator', 'generatorVersion', 'generatorId', 'category', 'name', 'basePreset', 'seed', 'shader', 'params',
  ]);
  if (root.kind === 'project') for (const key of ['viewport', 'camera', 'aspect']) allowed.add(key);
  for (const key of Object.keys(root)) {
    if (!allowed.has(key)) errors.push(message('root.unknown', key, 'Campo desconhecido no documento.'));
  }
}

function validateParameters(value: unknown, errors: ValidationMessage[]): BuildingParameters | undefined {
  if (!isRecord(value)) {
    errors.push(message('params.type', 'params', 'Os parâmetros devem ser um objeto.'));
    return undefined;
  }
  const allowed = new Set<string>([
    ...Object.keys(numericRules), ...booleanKeys, ...Object.keys(optionValues), 'colors', ...optionalKeys,
  ]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.unknown', `params.${key}`, 'Campo desconhecido nos parâmetros.'));
  }
  for (const [key, rule] of Object.entries(numericRules)) {
    validateNumber(value[key], `params.${key}`, rule, errors);
  }
  for (const key of booleanKeys) {
    if (typeof value[key] !== 'boolean') errors.push(message('params.boolean', `params.${key}`, 'Valor booleano esperado.'));
  }
  for (const [key, choices] of Object.entries(optionValues)) {
    if (!choices.includes(value[key] as never)) errors.push(message('params.enum', `params.${key}`, 'Valor de opção inválido.'));
  }
  validateColors(value.colors, errors);
  if (value.seed !== undefined && !isSeed(value.seed)) {
    errors.push(message('params.seed', 'params.seed', 'A seed deve ser um inteiro entre 1 e 4294967295.'));
  }
  validateCustomMaterials(value.customMaterials, errors);
  validateWindowLayout(value.windowLayout, errors);
  validateFacadeWindowOptions(value.facadeWindowOptions, errors);
  validateBalconySides(value.balconySides, errors);
  validateArchitecture(value.architecture, value.floors, errors);
  validateMushroom(value.mushroom, errors);
  validateChalet(value.chalet, errors);
  validateCafe(value.cafe, errors);
  validateBarn(value.barn, errors);
  validateHive(value.hive, errors);
  validateTavern(value.tavern, errors);
  return errors.length > 0 ? undefined : value as unknown as BuildingParameters;
}

function validateColors(value: unknown, errors: ValidationMessage[]) {
  if (!isRecord(value)) {
    errors.push(message('params.colors', 'params.colors', 'As cores devem ser um objeto.'));
    return;
  }
  for (const key of Object.keys(value)) {
    if (!colorKeys.includes(key as typeof colorKeys[number])) errors.push(message('params.colors.unknown', `params.colors.${key}`, 'Cor desconhecida.'));
  }
  for (const key of colorKeys) {
    if (typeof value[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(value[key])) {
      errors.push(message('params.colors.format', `params.colors.${key}`, 'Use uma cor hexadecimal #RRGGBB.'));
    }
  }
}

function validateWindowLayout(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value) || !isRecord(value.counts) || typeof value.linkSides !== 'boolean') {
    errors.push(message('params.windowLayout', 'params.windowLayout', 'Distribuição de janelas inválida.'));
    return;
  }
  for (const key of Object.keys(value.counts)) {
    if (!facadeSides.includes(key as typeof facadeSides[number])) {
      errors.push(message('params.windowLayout.side', `params.windowLayout.counts.${key}`, 'Fachada inválida.'));
    }
  }
  for (const side of facadeSides) {
    validateNumber(value.counts[side], `params.windowLayout.counts.${side}`, { minimum: 0, maximum: maximumWindowColumns, integer: true }, errors);
  }
  if (value.linkSides && value.counts.left !== value.counts.right) {
    errors.push(message('params.windowLayout.link', 'params.windowLayout.counts', 'Laterais vinculadas devem ter a mesma quantidade.'));
  }
}

function validateFacadeWindowOptions(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.facadeWindowOptions', 'params.facadeWindowOptions', 'Acessórios por fachada inválidos.'));
    return;
  }
  for (const [side, options] of Object.entries(value)) {
    if (!facadeSides.includes(side as typeof facadeSides[number])) {
      errors.push(message('params.facadeWindowOptions.side', `params.facadeWindowOptions.${side}`, 'Fachada inválida.'));
      continue;
    }
    if (!isRecord(options)) {
      errors.push(message('params.facadeWindowOptions.type', `params.facadeWindowOptions.${side}`, 'Opções da fachada devem ser um objeto.'));
      continue;
    }
    for (const key of Object.keys(options)) {
      if (!['shutters', 'hasFlowerBoxes', 'windowGlow'].includes(key)) {
        errors.push(message('params.facadeWindowOptions.unknown', `params.facadeWindowOptions.${side}.${key}`, 'Opção desconhecida.'));
      }
    }
    if (options.shutters !== undefined && !['none', 'open', 'ajar', 'closed'].includes(options.shutters as string)) {
      errors.push(message('params.facadeWindowOptions.shutters', `params.facadeWindowOptions.${side}.shutters`, 'Veneziana inválida.'));
    }
    for (const key of ['hasFlowerBoxes', 'windowGlow'] as const) {
      if (options[key] !== undefined && typeof options[key] !== 'boolean') {
        errors.push(message('params.facadeWindowOptions.boolean', `params.facadeWindowOptions.${side}.${key}`, 'Valor booleano esperado.'));
      }
    }
  }
}

function validateBalconySides(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!Array.isArray(value)) {
    errors.push(message('params.balconySides', 'params.balconySides', 'As fachadas da sacada devem ser uma lista.'));
    return;
  }
  const sides = value.map(side => {
    if (!facadeSides.includes(side as typeof facadeSides[number])) {
      errors.push(message('params.balconySides.side', 'params.balconySides', 'Fachada de sacada inválida.'));
    }
    return side;
  });
  if (new Set(sides).size !== sides.length) errors.push(message('params.balconySides.duplicate', 'params.balconySides', 'Há fachadas duplicadas.'));
}

function validateMushroom(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.mushroom', 'params.mushroom', 'Configuração orgânica inválida.'));
    return;
  }
  const allowed = new Set<string>([
    ...Object.keys(mushroomRanges), 'detail', 'capProfile', 'capSpots', 'capFinish', 'capAsymmetry', 'chimney', 'lanterns', 'decoration',
  ]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.mushroom.unknown', `params.mushroom.${key}`, 'Campo orgânico desconhecido.'));
  }
  const integerKeys = new Set(['seed', 'windowCount', 'spotDensity', 'gillCount', 'twist']);
  for (const [key, rule] of Object.entries(mushroomRanges)) {
    validateNumber(value[key], `params.mushroom.${key}`, {
      minimum: rule.min, maximum: rule.max, integer: integerKeys.has(key),
    }, errors, true);
  }
  validateNumber(value.capAsymmetry, 'params.mushroom.capAsymmetry', {
    minimum: capAsymmetryRange.min, maximum: capAsymmetryRange.max,
  }, errors, true);
  if (value.detail !== undefined && !['compact', 'standard', 'high'].includes(value.detail as string)) {
    errors.push(message('params.mushroom.detail', 'params.mushroom.detail', 'Nível de detalhe inválido.'));
  }
  if (value.capProfile !== undefined && !['rounded', 'umbrella', 'bell', 'conical'].includes(value.capProfile as string)) {
    errors.push(message('params.mushroom.capProfile', 'params.mushroom.capProfile', 'Perfil do chapéu inválido.'));
  }
  if (value.capFinish !== undefined && !capFinishes.includes(value.capFinish as typeof capFinishes[number])) {
    errors.push(message('params.mushroom.capFinish', 'params.mushroom.capFinish', 'Acabamento do chapéu inválido.'));
  }
  for (const key of ['capSpots', 'chimney', 'lanterns']) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.mushroom.boolean', `params.mushroom.${key}`, 'Valor booleano esperado.'));
    }
  }
  if (value.decoration !== undefined && !isRecord(value.decoration)) {
    errors.push(message('params.mushroom.decoration', 'params.mushroom.decoration', 'Decoração orgânica inválida.'));
  }
}

function validateBarn(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.barn', 'params.barn', 'Configuração de celeiro inválida.'));
    return;
  }
  const allowed = new Set<string>(['silo', 'loftDoor', 'crossBraces']);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.barn.unknown', `params.barn.${key}`, 'Campo de celeiro desconhecido.'));
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.barn.boolean', `params.barn.${key}`, 'Valor booleano esperado.'));
    }
  }
}

const hiveIntegerKeys = new Set(['cellCount', 'seed']);
const hiveVariants = Object.keys(hiveVariantLabels);
const hiveWallMaterials = Object.keys(hiveWallMaterialLabels);
const hiveDetails = Object.keys(hiveDetailSettings);
const hiveStairs = Object.keys(hiveStairLabels);
const hiveSideStyles = Object.keys(hiveSideStyleLabels);
const hiveVarandaLevels = Object.keys(hiveVarandaLevelLabels);
const hiveVarandaStyles = Object.keys(hiveVarandaStyleLabels);

function isChoice(value: unknown, choices: readonly string[]): boolean {
  return typeof value === 'string' && choices.includes(value);
}

// A receita hive não tem generatorId próprio: usa a versão de gerador padrão,
// como celeiro, chalé e cafeteria, para não invalidar receitas já exportadas.
function validateHive(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.hive', 'params.hive', 'Configuração da casa-colmeia inválida.'));
    return;
  }
  const allowed = new Set<string>([
    ...Object.keys(hiveRanges), 'variant', 'wallMaterial', 'hasMullions', 'hasFloors', 'hasConnectors', 'hasGreenRoof', 'hasFurniture', 'hasVarandaPlants', 'hasExternalStair', 'hasMezanino', 'stairType', 'sideStyle', 'varandaLevel', 'varandaStyle', 'detail', 'cellOverrides',
  ]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.hive.unknown', `params.hive.${key}`, 'Campo da casa-colmeia desconhecido.'));
  }
  for (const [key, rule] of Object.entries(hiveRanges)) {
    validateNumber(value[key], `params.hive.${key}`, {
      minimum: rule.min, maximum: rule.max, integer: hiveIntegerKeys.has(key),
    }, errors, true);
  }
  if (value.variant !== undefined && !isChoice(value.variant, hiveVariants)) {
    errors.push(message('params.hive.variant', 'params.hive.variant', 'Variante da colmeia inválida.'));
  }
  if (value.wallMaterial !== undefined && !isChoice(value.wallMaterial, hiveWallMaterials)) {
    errors.push(message('params.hive.wallMaterial', 'params.hive.wallMaterial', 'Material das paredes inválido.'));
  }
  if (value.detail !== undefined && !isChoice(value.detail, hiveDetails)) {
    errors.push(message('params.hive.detail', 'params.hive.detail', 'Nível de detalhe inválido.'));
  }
  if (value.stairType !== undefined && !isChoice(value.stairType, hiveStairs)) {
    errors.push(message('params.hive.stairType', 'params.hive.stairType', 'Tipo de escada inválido.'));
  }
  if (value.sideStyle !== undefined && !isChoice(value.sideStyle, hiveSideStyles)) {
    errors.push(message('params.hive.sideStyle', 'params.hive.sideStyle', 'Estilo de lateral inválido.'));
  }
  if (value.varandaLevel !== undefined && !isChoice(value.varandaLevel, hiveVarandaLevels)) {
    errors.push(message('params.hive.varandaLevel', 'params.hive.varandaLevel', 'Nível de varanda inválido.'));
  }
  if (value.varandaStyle !== undefined && !isChoice(value.varandaStyle, hiveVarandaStyles)) {
    errors.push(message('params.hive.varandaStyle', 'params.hive.varandaStyle', 'Estilo de varanda inválido.'));
  }
  for (const key of ['hasMullions', 'hasFloors', 'hasConnectors', 'hasGreenRoof', 'hasFurniture', 'hasVarandaPlants', 'hasExternalStair', 'hasMezanino'] as const) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.hive.boolean', `params.hive.${key}`, 'Valor booleano esperado.'));
    }
  }
  if (value.cellOverrides !== undefined) {
    if (!isRecord(value.cellOverrides)) {
      errors.push(message('params.hive.cellOverrides', 'params.hive.cellOverrides', 'Overrides por célula devem ser um objeto.'));
    } else {
      const facadeChoices = Object.keys(hiveFacadeLabels);
      const roomChoices = ['living', 'bedroom', 'dining', 'office'];
      for (const [cellCoord, cellEntry] of Object.entries(value.cellOverrides)) {
        if (!/^-?\d+,-?\d+$/.test(cellCoord)) {
          errors.push(message('params.hive.cellKey', `params.hive.cellOverrides.${cellCoord}`, 'Coordenada axial de célula inválida (use q,r).'));
          continue;
        }
        if (!isRecord(cellEntry)) {
          errors.push(message('params.hive.cellEntry', `params.hive.cellOverrides.${cellCoord}`, 'Override de célula deve ser um objeto.'));
          continue;
        }
        for (const entryKey of Object.keys(cellEntry)) {
          if (entryKey !== 'facade' && entryKey !== 'room') {
            errors.push(message('params.hive.cellField', `params.hive.cellOverrides.${cellCoord}.${entryKey}`, 'Campo de override de célula desconhecido.'));
          }
        }
        if (cellEntry.facade !== undefined && !isChoice(cellEntry.facade, facadeChoices)) {
          errors.push(message('params.hive.cellFacade', `params.hive.cellOverrides.${cellCoord}.facade`, 'Fachada de célula inválida.'));
        }
        if (cellEntry.room !== undefined && !isChoice(cellEntry.room, roomChoices)) {
          errors.push(message('params.hive.cellRoom', `params.hive.cellOverrides.${cellCoord}.room`, 'Cômodo de célula inválido.'));
        }
      }
    }
  }
}

function validateTavern(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.tavern', 'params.tavern', 'Configuração da taverna inválida.'));
    return;
  }
  const allowed = new Set<string>([
    'variant', 'hasTimberFraming', 'hasHangingSign', 'hasOutdoorTables', 'hasServiceWing', 'hasLanterns', 'tables',
  ]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.tavern.unknown', `params.tavern.${key}`, 'Campo da taverna desconhecido.'));
  }
  if (value.variant !== undefined && !isTavernVariant(value.variant)) {
    errors.push(message('params.tavern.variant', 'params.tavern.variant', 'Variante da taverna inválida.'));
  }
  for (const key of ['hasTimberFraming', 'hasHangingSign', 'hasOutdoorTables', 'hasServiceWing', 'hasLanterns'] as const) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.tavern.boolean', `params.tavern.${key}`, 'Valor booleano esperado.'));
    }
  }
  validateNumber(value.tables, 'params.tavern.tables', { minimum: 0, maximum: 8, integer: true }, errors, true);
}

function validateCafe(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.cafe', 'params.cafe', 'Configuração de cafeteria inválida.'));
    return;
  }
  const allowed = new Set<string>(['outdoorSeating', 'umbrellas', 'tables']);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.cafe.unknown', `params.cafe.${key}`, 'Campo de cafeteria desconhecido.'));
  }
  for (const key of ['outdoorSeating', 'umbrellas']) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.cafe.boolean', `params.cafe.${key}`, 'Valor booleano esperado.'));
    }
  }
  validateNumber(value.tables, 'params.cafe.tables', { minimum: 0, maximum: 8, integer: true }, errors, true);
}

function validateChalet(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.chalet', 'params.chalet', 'Configuração de chalé inválida.'));
    return;
  }
  const allowed = new Set<string>(['variant', 'hasEaveBrackets', 'hasGableWindow', 'stoneFoundation']);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.chalet.unknown', `params.chalet.${key}`, 'Campo de chalé desconhecido.'));
  }
  if (value.variant !== undefined && !isChaletVariant(value.variant)) {
    errors.push(message('params.chalet.variant', 'params.chalet.variant', 'Variante de chalé inválida.'));
  }
  for (const key of ['hasEaveBrackets', 'hasGableWindow', 'stoneFoundation']) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.chalet.boolean', `params.chalet.${key}`, 'Valor booleano esperado.'));
    }
  }
}

function validateArchitecture(value: unknown, floors: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.architecture', 'params.architecture', 'Arquitetura inválida.'));
    return;
  }
  const allowed = new Set<string>([...architectureBooleanKeys, ...Object.keys(architectureChoices), 'floorWallTextures', 'facadeWearIntensity', 'facadeMossAmount', 'weatheringSeed', 'signText']);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(message('params.architecture.unknown', `params.architecture.${key}`, 'Opção de arquitetura desconhecida.'));
  }
  for (const key of architectureBooleanKeys) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      errors.push(message('params.architecture.boolean', `params.architecture.${key}`, 'Valor booleano esperado.'));
    }
  }
  for (const [key, choices] of Object.entries(architectureChoices)) {
    if (value[key] !== undefined && !choices.includes(value[key] as never)) {
      errors.push(message('params.architecture.enum', `params.architecture.${key}`, 'Valor de arquitetura inválido.'));
    }
  }
  validateNumber(value.facadeWearIntensity, 'params.architecture.facadeWearIntensity', { minimum: 0, maximum: 1.5 }, errors, true);
  validateNumber(value.facadeMossAmount, 'params.architecture.facadeMossAmount', { minimum: 0, maximum: 1 }, errors, true);
  validateNumber(value.weatheringSeed, 'params.architecture.weatheringSeed', { minimum: 1, maximum: 4_294_967_295, integer: true }, errors, true);
  if (value.signText !== undefined && value.signText !== '' && !isValidSignText(value.signText)) {
    errors.push(message('params.architecture.signText', 'params.architecture.signText', 'Informe um texto com 1 a 24 caracteres suportados.'));
  }
  validateFloorTextures(value.floorWallTextures, floors, errors);
}

function validateFloorTextures(value: unknown, floors: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.architecture.floorWallTextures', 'params.architecture.floorWallTextures', 'Texturas por andar inválidas.'));
    return;
  }
  for (const [floor, texture] of Object.entries(value)) {
    const floorNumber = Number(floor);
    if (!Number.isInteger(floorNumber) || floorNumber < 1 || floorNumber > Number(floors)) {
      errors.push(message('params.architecture.floorWallTextures.floor', `params.architecture.floorWallTextures.${floor}`, 'Andar inválido.'));
    }
    if (!optionValues.wallTexture.includes(texture as typeof optionValues.wallTexture[number])) {
      errors.push(message('params.architecture.floorWallTextures.texture', `params.architecture.floorWallTextures.${floor}`, 'Textura inválida.'));
    }
  }
}

function validateCustomMaterials(value: unknown, errors: ValidationMessage[]) {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push(message('params.customMaterials', 'params.customMaterials', 'Materiais personalizados inválidos.'));
    return;
  }
  const allowedEntryKeys = new Set([
    'name', 'color', 'roughness', 'metalness', 'repeatX', 'repeatY', 'normalScale',
    'mapDataUrl', 'normalDataUrl', 'roughnessDataUrl',
  ]);
  for (const [slot, entry] of Object.entries(value)) {
    if (!(customMaterialSlots as readonly string[]).includes(slot)) {
      errors.push(message('params.customMaterials.slot', `params.customMaterials.${slot}`, 'Slot de material inválido.'));
      continue;
    }
    if (!isRecord(entry)) {
      errors.push(message('params.customMaterials.entry', `params.customMaterials.${slot}`, 'Definição de material deve ser um objeto.'));
      continue;
    }
    for (const key of Object.keys(entry)) {
      if (!allowedEntryKeys.has(key)) {
        errors.push(message('params.customMaterials.unknown', `params.customMaterials.${slot}.${key}`, 'Campo de material desconhecido.'));
      }
    }
    if (entry.name !== undefined && (typeof entry.name !== 'string' || entry.name.length > 64)) {
      errors.push(message('params.customMaterials.name', `params.customMaterials.${slot}.name`, 'Nome de material inválido.'));
    }
    if (entry.color !== undefined && (typeof entry.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(entry.color))) {
      errors.push(message('params.customMaterials.color', `params.customMaterials.${slot}.color`, 'Use uma cor hexadecimal #RRGGBB.'));
    }
    validateNumber(entry.roughness, `params.customMaterials.${slot}.roughness`, { minimum: 0.04, maximum: 1 }, errors, true);
    validateNumber(entry.metalness, `params.customMaterials.${slot}.metalness`, { minimum: 0, maximum: 1 }, errors, true);
    validateNumber(entry.repeatX, `params.customMaterials.${slot}.repeatX`, { minimum: 0.25, maximum: 16 }, errors, true);
    validateNumber(entry.repeatY, `params.customMaterials.${slot}.repeatY`, { minimum: 0.25, maximum: 16 }, errors, true);
    validateNumber(entry.normalScale, `params.customMaterials.${slot}.normalScale`, { minimum: 0, maximum: 2.5 }, errors, true);
    for (const mapKey of ['mapDataUrl', 'normalDataUrl', 'roughnessDataUrl'] as const) {
      if (entry[mapKey] !== undefined && !isValidImageDataUrl(entry[mapKey])) {
        errors.push(message('params.customMaterials.texture', `params.customMaterials.${slot}.${mapKey}`, 'Textura deve ser PNG/JPEG/WebP em Data URL válida.'));
      }
    }
  }
}

function validateShader(value: unknown, errors: ValidationMessage[]): ShaderSettings | undefined {
  if (!isRecord(value)) {
    errors.push(message('shader.type', 'shader', 'Configuração de shader inválida.'));
    return undefined;
  }
  for (const key of Object.keys(value)) {
    if (!['mode', 'celBands', 'outlineWidth', 'rimPower', 'sunAngle', 'ambientOcclusion'].includes(key)) {
      errors.push(message('shader.unknown', `shader.${key}`, 'Campo de shader desconhecido.'));
    }
  }
  if (!shaderModes.includes(value.mode as typeof shaderModes[number])) errors.push(message('shader.mode', 'shader.mode', 'Modo de shader inválido.'));
  validateNumber(value.celBands, 'shader.celBands', { minimum: 2, maximum: 6, integer: true }, errors);
  validateNumber(value.outlineWidth, 'shader.outlineWidth', { minimum: 0.01, maximum: 0.09 }, errors);
  validateNumber(value.rimPower, 'shader.rimPower', { minimum: 0, maximum: 1 }, errors);
  validateNumber(value.sunAngle, 'shader.sunAngle', { minimum: 0, maximum: 360 }, errors);
  if (value.ambientOcclusion !== undefined && typeof value.ambientOcclusion !== 'boolean') {
    errors.push(message('shader.ambientOcclusion', 'shader.ambientOcclusion', 'Valor booleano esperado.'));
  }
  return errors.length > 0 ? undefined : { ...value, ambientOcclusion: value.ambientOcclusion ?? false } as unknown as ShaderSettings;
}

function validateViewport(value: unknown, errors: ValidationMessage[]): ViewportSettings | undefined {
  if (!isRecord(value)) {
    errors.push(message('viewport.type', 'viewport', 'Configuração da viewport inválida.'));
    return undefined;
  }
  const keys = ['isNight', 'autoRotate', 'showGrid', 'wireframe', 'showDiagnostics'] as const;
  for (const key of Object.keys(value)) {
    if (![...keys, 'renderQuality'].includes(key as typeof keys[number])) errors.push(message('viewport.unknown', `viewport.${key}`, 'Campo de viewport desconhecido.'));
  }
  for (const key of keys) {
    if (typeof value[key] !== 'boolean') errors.push(message('viewport.boolean', `viewport.${key}`, 'Valor booleano esperado.'));
  }
  if (value.renderQuality !== undefined && !renderQualities.includes(value.renderQuality as typeof renderQualities[number])) {
    errors.push(message('viewport.renderQuality', 'viewport.renderQuality', 'Qualidade de renderização inválida.'));
  }
  return errors.length > 0 ? undefined : { ...value, renderQuality: value.renderQuality ?? 'balanced' } as unknown as ViewportSettings;
}

function validateCamera(value: unknown, errors: ValidationMessage[]): CameraSnapshot | undefined {
  if (!isRecord(value) || !Array.isArray(value.target) || !isRecord(value.orbit)) {
    errors.push(message('camera.type', 'camera', 'Câmera inválida.'));
    return undefined;
  }
  if (value.target.length !== 3) errors.push(message('camera.target', 'camera.target', 'O alvo deve ter três coordenadas.'));
  value.target.forEach((coordinate, index) => validateNumber(coordinate, `camera.target.${index}`, { minimum: -1_000, maximum: 1_000 }, errors));
  validateNumber(value.orbit.radius, 'camera.orbit.radius', { minimum: 5, maximum: 200 }, errors);
  validateNumber(value.orbit.theta, 'camera.orbit.theta', { minimum: -10_000, maximum: 10_000 }, errors);
  validateNumber(value.orbit.phi, 'camera.orbit.phi', { minimum: 0.12, maximum: Math.PI * 0.48 }, errors);
  return errors.length > 0 ? undefined : value as unknown as CameraSnapshot;
}

function validateNumber(
  value: unknown,
  path: string,
  rule: { minimum: number; maximum: number; integer?: boolean },
  errors: ValidationMessage[],
  optional = false,
) {
  if (value === undefined && optional) return;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(message('number.type', path, 'Número finito esperado.'));
    return;
  }
  if (value < rule.minimum || value > rule.maximum) {
    errors.push(message('number.range', path, `Use um valor entre ${rule.minimum} e ${rule.maximum}.`));
  }
  if (rule.integer && !Number.isInteger(value)) errors.push(message('number.integer', path, 'Número inteiro esperado.'));
}

function isSeed(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4_294_967_295;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function message(code: string, path: string, text: string): ValidationMessage {
  return { code, path, message: text };
}

function failure(path: string, text: string): { ok: false; errors: ValidationMessage[] } {
  return { ok: false, errors: [message('root.type', path, text)] };
}
