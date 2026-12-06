import { resolveHouseShape } from './architecture';
import type { BuildingParameters } from './parameters';
import type { PresetName } from './presets';
import { parseStudioDocument, serializeRecipeDocument } from './recipe-document';
import type { ParseResult, RecipeDocumentV1, ValidationMessage } from './recipe-document';
import {
  expectedGeneratorVersionForFamily,
  parseRecipeV2,
  recipeV2SchemaVersion,
} from './recipe-v2';
import type {
  ConditionId,
  DetailLevel,
  FamilyId,
  InstanceOverride,
  InteriorMode,
  RecipeDocumentV2,
} from './recipe-v2';
import type { ShaderMode, ShaderSettings } from './settings';

export interface MigrationOptions {
  readonly preferredFamilyId?: FamilyId;
  readonly lockedPaths?: readonly string[];
  readonly overrides?: readonly InstanceOverride[];
}

export function detectSpecializedFamilies(parameters: BuildingParameters): FamilyId[] {
  const detected: FamilyId[] = [];
  if (parameters.mushroom) detected.push('mushroomHouse');
  if (parameters.hive) detected.push('hiveHouse');
  if (parameters.chalet) detected.push('chalet');
  if (parameters.barn) detected.push('barn');
  if (parameters.cafe) detected.push('cafe');
  if (parameters.tavern) detected.push('tavern');
  return detected;
}

export function resolveArtisticProfileIdFromShader(mode: ShaderMode): string {
  switch (mode) {
    case 'realisticLowPoly':
      return 'realistic-low-poly';
    case 'retroPs1':
      return 'retro-ps1';
    case 'toon':
      return 'toon-studio';
    case 'comic':
      return 'comic-ink';
    case 'clay':
      return 'studio-clay';
    case 'blueprint':
      return 'gooch-cad';
    case 'holo':
      return 'hologram';
    case 'matcapStudio':
      return 'matcap-studio';
    case 'xray':
      return 'xray-cutaway';
    case 'sketch':
      return 'paper-sketch';
    case 'dither':
      return 'pixel-dither';
    case 'triplanar':
      return 'triplanar-pbr';
    case 'standard':
    default:
      return 'standard-pbr';
  }
}

export function inferDesignAxesFromParameters(
  familyId: FamilyId,
  parameters: BuildingParameters,
  shader: ShaderSettings,
  basePreset: PresetName | null,
): {
  typologyId: string;
  structuralArchetypeId: string;
  architecturalStyleId: string;
  architecturalStyleVersion: number;
  artisticProfileId: string;
  conditionId: ConditionId;
  detailLevel: DetailLevel;
  interiorMode: InteriorMode;
} {
  const houseShape = resolveHouseShape(parameters);
  const facadeWear = parameters.architecture?.facadeWear ?? 'clean';
  const conditionId: ConditionId =
    facadeWear === 'strong' ? 'weathered' : facadeWear === 'light' ? 'light-wear' : 'pristine';

  const artisticProfileId = resolveArtisticProfileIdFromShader(shader.mode);

  if (familyId === 'mushroomHouse') {
    return {
      typologyId: 'organic-dwelling',
      structuralArchetypeId: 'organic-revolution-loft',
      architecturalStyleId: 'fairy-fantasy',
      architecturalStyleVersion: 1,
      artisticProfileId,
      conditionId,
      detailLevel: parameters.mushroom?.detail ?? 'standard',
      interiorMode: 'shell',
    };
  }

  if (familyId === 'hiveHouse') {
    return {
      typologyId: 'modular-organic-housing',
      structuralArchetypeId: 'hexagonal-cellular',
      architecturalStyleId: 'biomimetic',
      architecturalStyleVersion: 1,
      artisticProfileId,
      conditionId,
      detailLevel: parameters.hive?.detail ?? 'standard',
      interiorMode: parameters.hive?.hasFurniture ? 'furnished' : 'shell',
    };
  }

  if (familyId === 'chalet') {
    return {
      typologyId: 'mountain-residential',
      structuralArchetypeId: 'pitched-timber-frame',
      architecturalStyleId: 'alpine',
      architecturalStyleVersion: 1,
      artisticProfileId,
      conditionId,
      detailLevel: 'standard',
      interiorMode: 'shell',
    };
  }

  if (familyId === 'barn') {
    return {
      typologyId: 'agricultural-rural',
      structuralArchetypeId: 'pitched-timber-frame',
      architecturalStyleId: 'vernacular-rural',
      architecturalStyleVersion: 1,
      artisticProfileId,
      conditionId,
      detailLevel: 'standard',
      interiorMode: 'shell',
    };
  }

  if (familyId === 'cafe') {
    return {
      typologyId: 'commercial-hospitality',
      structuralArchetypeId: houseShape === 'rectangle' ? 'rectangular-panel' : 'polygonal-footprint',
      architecturalStyleId: 'urban-contemporary',
      architecturalStyleVersion: 1,
      artisticProfileId,
      conditionId,
      detailLevel: 'standard',
      interiorMode: 'shell',
    };
  }

  if (familyId === 'tavern') {
    return {
      typologyId: 'fantasy-tavern',
      structuralArchetypeId: houseShape === 'rectangle' ? 'rectangular-panel' : 'polygonal-footprint',
      architecturalStyleId: 'storybook-vernacular',
      architecturalStyleVersion: 1,
      artisticProfileId,
      conditionId,
      detailLevel: 'standard',
      interiorMode: 'shell',
    };
  }

  const typologyId =
    basePreset === 'urbanBuilding'
      ? 'multifamily-urban'
      : basePreset === 'minimalLoft'
        ? 'studio-loft'
        : basePreset === 'terraceHouse'
          ? 'terrace-residential'
          : 'single-family-residential';

  const architecturalStyleId =
    basePreset === 'terraceHouse' || basePreset === 'modernHouse'
      ? 'minimalist'
      : basePreset === 'minimalLoft'
        ? 'scandinavian'
        : basePreset === 'urbanBuilding'
          ? 'urban-contemporary'
          : 'storybook-vernacular';

  return {
    typologyId,
    structuralArchetypeId: houseShape === 'rectangle' ? 'rectangular-panel' : 'polygonal-footprint',
    architecturalStyleId,
    architecturalStyleVersion: 1,
    artisticProfileId,
    conditionId,
    detailLevel: 'standard',
    interiorMode: 'shell',
  };
}

function stripOtherFamilyBlocks(parameters: BuildingParameters, keepFamily: FamilyId): BuildingParameters {
  const clone = structuredClone(parameters);
  if (keepFamily !== 'mushroomHouse') delete clone.mushroom;
  if (keepFamily !== 'hiveHouse') delete clone.hive;
  if (keepFamily !== 'chalet') delete clone.chalet;
  if (keepFamily !== 'barn') delete clone.barn;
  if (keepFamily !== 'cafe') delete clone.cafe;
  if (keepFamily !== 'tavern') delete clone.tavern;
  return clone;
}

export function buildRecipeV2FromState(
  parameters: BuildingParameters,
  shader: ShaderSettings,
  metadata: {
    readonly name: string;
    readonly basePreset: PresetName | null;
    readonly seed: number | null;
    readonly lockedPaths?: readonly string[];
    readonly overrides?: readonly InstanceOverride[];
    readonly preferredFamilyId?: FamilyId;
    readonly architecturalStyleId?: string;
    readonly architecturalStyleVersion?: number;
  },
): ParseResult<RecipeDocumentV2> {
  const detected = detectSpecializedFamilies(parameters);
  const warnings: ValidationMessage[] = [];

  if (detected.length > 1 && !metadata.preferredFamilyId) {
    return {
      ok: false,
      errors: [
        {
          code: 'recipe.ambiguousFamily',
          path: 'parameters',
          message: `Receita ambígua: múltiplos blocos de família detectados (${detected.join(', ')}). Informe preferredFamilyId para desambiguar.`,
        },
      ],
    };
  }

  let familyId: FamilyId;
  let cleanedParameters = structuredClone(parameters);

  if (metadata.preferredFamilyId) {
    if (metadata.preferredFamilyId !== 'rectangularBuilding' && !detected.includes(metadata.preferredFamilyId)) {
      return {
        ok: false,
        errors: [
          {
            code: 'recipe.preferredFamilyMissing',
            path: 'generator.familyId',
            message: `A família escolhida (${metadata.preferredFamilyId}) não possui bloco correspondente nos parâmetros.`,
          },
        ],
      };
    }
    familyId = metadata.preferredFamilyId;
    if (detected.length > 1 || (familyId === 'rectangularBuilding' && detected.length > 0)) {
      cleanedParameters = stripOtherFamilyBlocks(cleanedParameters, familyId);
      warnings.push({
        code: 'recipe.familyDisambiguated',
        path: 'parameters',
        message: `Blocos de famílias conflitantes removidos após escolha explícita de ${familyId}.`,
      });
    }
  } else {
    familyId = detected[0] ?? 'rectangularBuilding';
  }

  const axes = inferDesignAxesFromParameters(familyId, cleanedParameters, shader, metadata.basePreset);

  const candidate: RecipeDocumentV2 = {
    schemaVersion: recipeV2SchemaVersion,
    kind: 'recipe',
    generator: {
      name: 'PolyCraft Studio',
      familyId,
      generatorVersion: expectedGeneratorVersionForFamily(familyId),
    },
    name: metadata.name,
    basePreset: metadata.basePreset,
    seed: metadata.seed,
    typologyId: axes.typologyId,
    structuralArchetypeId: axes.structuralArchetypeId,
    architecturalStyleId: metadata.architecturalStyleId ?? axes.architecturalStyleId,
    architecturalStyleVersion: metadata.architecturalStyleVersion ?? axes.architecturalStyleVersion,
    artisticProfileId: axes.artisticProfileId,
    conditionId: axes.conditionId,
    detailLevel: axes.detailLevel,
    interiorMode: axes.interiorMode,
    shader: { ...shader },
    parameters: cleanedParameters,
    overrides: metadata.overrides ? [...metadata.overrides] : [],
    lockedPaths: metadata.lockedPaths ? [...metadata.lockedPaths] : [],
  };

  const validated = parseRecipeV2(candidate);
  if (!validated.ok) return validated;
  return {
    ok: true,
    data: validated.data,
    warnings: [...warnings, ...validated.warnings],
  };
}

export function migrateV1ToV2(
  input: unknown,
  options: MigrationOptions = {},
): ParseResult<RecipeDocumentV2> {
  if (typeof input === 'object' && input !== null && !Array.isArray(input) && (input as Record<string, unknown>).schemaVersion === 2) {
    return parseRecipeV2(input);
  }

  const parsedV1 = parseStudioDocument(input);
  if (!parsedV1.ok) {
    return { ok: false, errors: parsedV1.errors };
  }

  const v1 = parsedV1.data;
  if (v1.generatorId === 'mushroomHouse' && !v1.params.mushroom) {
    return {
      ok: false,
      errors: [
        {
          code: 'recipe.generatorMismatch',
          path: 'generatorId',
          message: 'generatorId="mushroomHouse" exige params.mushroom.',
        },
      ],
    };
  }

  const built = buildRecipeV2FromState(v1.params, v1.shader, {
    name: v1.name,
    basePreset: v1.basePreset,
    seed: v1.seed,
    preferredFamilyId: options.preferredFamilyId,
    lockedPaths: options.lockedPaths,
    overrides: options.overrides,
  });
  if (!built.ok) return built;

  return {
    ok: true,
    data: built.data,
    warnings: [...parsedV1.warnings, ...built.warnings],
  };
}

export function migrateV2ToV1(recipe: RecipeDocumentV2): ParseResult<RecipeDocumentV1> {
  const validated = parseRecipeV2(recipe);
  if (!validated.ok) return { ok: false, errors: validated.errors };

  const v1 = serializeRecipeDocument(validated.data.parameters, validated.data.shader, {
    name: validated.data.name,
    basePreset: validated.data.basePreset,
    seed: validated.data.seed,
  });

  const reparsed = parseStudioDocument(v1);
  if (!reparsed.ok) return { ok: false, errors: reparsed.errors };
  if (reparsed.data.kind !== 'recipe') {
    return {
      ok: false,
      errors: [{ code: 'recipe.kind', path: 'kind', message: 'Conversão V2→V1 produziu documento inválido.' }],
    };
  }
  return { ok: true, data: reparsed.data, warnings: validated.warnings };
}
