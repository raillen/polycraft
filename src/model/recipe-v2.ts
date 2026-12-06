import type { BuildingParameters } from './parameters';
import { isPresetName } from './presets';
import type { PresetName } from './presets';
import {
  generatorVersion as defaultGeneratorVersion,
  parseStudioDocument,
  serializeRecipeDocument,
} from './recipe-document';
import type { ParseResult, ValidationMessage } from './recipe-document';
import type { ShaderSettings } from './settings';

export const recipeV2SchemaVersion = 2 as const;

export const knownFamilyIds = [
  'rectangularBuilding',
  'chalet',
  'barn',
  'cafe',
  'mushroomHouse',
  'hiveHouse',
  'tavern',
] as const;

export type FamilyId = (typeof knownFamilyIds)[number];

export const conditionIds = ['pristine', 'light-wear', 'weathered'] as const;
export type ConditionId = (typeof conditionIds)[number];

export const detailLevels = ['compact', 'standard', 'high'] as const;
export type DetailLevel = (typeof detailLevels)[number];

export const interiorModes = ['shell', 'furnished'] as const;
export type InteriorMode = (typeof interiorModes)[number];

export const overrideScopes = [
  'floor',
  'surface',
  'component',
  'instance',
  'cell',
] as const;
export type OverrideScope = (typeof overrideScopes)[number];

export interface InstanceOverride {
  readonly targetPath: string;
  readonly scope: OverrideScope;
  readonly values: Readonly<Record<string, unknown>>;
}

export interface RecipeV2GeneratorInfo {
  readonly name: 'PolyCraft Studio';
  readonly familyId: FamilyId;
  readonly generatorVersion: number;
}

export interface RecipeDocumentV2 {
  readonly schemaVersion: typeof recipeV2SchemaVersion;
  readonly kind: 'recipe';
  readonly generator: RecipeV2GeneratorInfo;
  readonly name: string;
  readonly basePreset: PresetName | null;
  readonly seed: number | null;
  readonly typologyId: string;
  readonly structuralArchetypeId: string;
  readonly architecturalStyleId: string;
  readonly architecturalStyleVersion: number;
  readonly artisticProfileId: string;
  readonly conditionId: ConditionId;
  readonly detailLevel: DetailLevel;
  readonly interiorMode: InteriorMode;
  readonly shader: ShaderSettings;
  readonly parameters: BuildingParameters;
  readonly overrides: readonly InstanceOverride[];
  readonly lockedPaths: readonly string[];
  readonly extensions?: Readonly<Record<string, unknown>>;
}

export function isFamilyId(value: unknown): value is FamilyId {
  return typeof value === 'string' && (knownFamilyIds as readonly string[]).includes(value);
}

export function expectedGeneratorVersionForFamily(familyId: FamilyId): number {
  return familyId === 'mushroomHouse' ? 9 : defaultGeneratorVersion;
}

const allowedRootKeys = new Set<string>([
  'schemaVersion',
  'kind',
  'generator',
  'name',
  'basePreset',
  'seed',
  'typologyId',
  'structuralArchetypeId',
  'architecturalStyleId',
  'architecturalStyleVersion',
  'artisticProfileId',
  'conditionId',
  'detailLevel',
  'interiorMode',
  'shader',
  'parameters',
  'overrides',
  'lockedPaths',
  'extensions',
]);

const identifierPattern = /^[a-z][a-z0-9-]{1,63}$/;
const pathPattern = /^[a-zA-Z0-9_./*-]{1,160}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createMessage(code: string, path: string, message: string): ValidationMessage {
  return { code, path, message };
}

function isValidSeed(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4_294_967_295;
}

function validateGeneratorInfo(
  value: unknown,
  errors: ValidationMessage[],
): RecipeV2GeneratorInfo | undefined {
  if (!isRecord(value)) {
    errors.push(createMessage('recipeV2.generator', 'generator', 'Informações do gerador devem ser um objeto.'));
    return undefined;
  }
  const allowedKeys = new Set(['name', 'familyId', 'generatorVersion']);
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) {
      errors.push(createMessage('recipeV2.generator.unknown', `generator.${key}`, 'Campo desconhecido em generator.'));
    }
  }
  if (value.name !== 'PolyCraft Studio') {
    errors.push(createMessage('recipeV2.generator.name', 'generator.name', 'Gerador incompatível.'));
  }
  if (!isFamilyId(value.familyId)) {
    errors.push(createMessage('recipeV2.generator.familyId', 'generator.familyId', 'Família discriminada inválida.'));
    return undefined;
  }
  const expectedVersion = expectedGeneratorVersionForFamily(value.familyId);
  if (value.generatorVersion !== expectedVersion) {
    errors.push(
      createMessage(
        'recipeV2.generator.version',
        'generator.generatorVersion',
        `Versão esperada ${expectedVersion} para a família ${value.familyId}.`,
      ),
    );
  }
  return {
    name: 'PolyCraft Studio',
    familyId: value.familyId,
    generatorVersion: expectedVersion,
  };
}

function validateOverrides(
  value: unknown,
  errors: ValidationMessage[],
): readonly InstanceOverride[] | undefined {
  if (!Array.isArray(value)) {
    errors.push(createMessage('recipeV2.overrides', 'overrides', 'Overrides devem ser uma lista.'));
    return undefined;
  }
  const result: InstanceOverride[] = [];
  for (let index = 0; index < value.length; index++) {
    const entry = value[index];
    const basePath = `overrides[${index}]`;
    if (!isRecord(entry)) {
      errors.push(createMessage('recipeV2.override.type', basePath, 'Override deve ser um objeto.'));
      continue;
    }
    for (const key of Object.keys(entry)) {
      if (key !== 'targetPath' && key !== 'scope' && key !== 'values') {
        errors.push(createMessage('recipeV2.override.unknown', `${basePath}.${key}`, 'Campo desconhecido no override.'));
      }
    }
    if (typeof entry.targetPath !== 'string' || !pathPattern.test(entry.targetPath)) {
      errors.push(createMessage('recipeV2.override.targetPath', `${basePath}.targetPath`, 'Caminho alvo inválido.'));
    }
    if (typeof entry.scope !== 'string' || !(overrideScopes as readonly string[]).includes(entry.scope)) {
      errors.push(createMessage('recipeV2.override.scope', `${basePath}.scope`, 'Escopo de override inválido.'));
    }
    if (!isRecord(entry.values)) {
      errors.push(createMessage('recipeV2.override.values', `${basePath}.values`, 'Valores do override devem ser um objeto.'));
    }
    if (
      typeof entry.targetPath === 'string' &&
      pathPattern.test(entry.targetPath) &&
      typeof entry.scope === 'string' &&
      (overrideScopes as readonly string[]).includes(entry.scope) &&
      isRecord(entry.values)
    ) {
      result.push({
        targetPath: entry.targetPath,
        scope: entry.scope as OverrideScope,
        values: { ...entry.values },
      });
    }
  }
  return result;
}

function validateLockedPaths(
  value: unknown,
  errors: ValidationMessage[],
): readonly string[] | undefined {
  if (!Array.isArray(value)) {
    errors.push(createMessage('recipeV2.lockedPaths', 'lockedPaths', 'lockedPaths deve ser uma lista de caminhos.'));
    return undefined;
  }
  const unique = new Set<string>();
  const paths: string[] = [];
  for (let index = 0; index < value.length; index++) {
    const candidate = value[index];
    if (typeof candidate !== 'string' || !pathPattern.test(candidate)) {
      errors.push(createMessage('recipeV2.lockedPath.invalid', `lockedPaths[${index}]`, 'Caminho bloqueado inválido.'));
      continue;
    }
    if (unique.has(candidate)) {
      errors.push(createMessage('recipeV2.lockedPath.duplicate', `lockedPaths[${index}]`, 'Caminho bloqueado duplicado.'));
      continue;
    }
    unique.add(candidate);
    paths.push(candidate);
  }
  return paths;
}

function validateFamilyConsistency(
  familyId: FamilyId,
  parameters: BuildingParameters,
  errors: ValidationMessage[],
): void {
  const familyBlockPresence: Record<Exclude<FamilyId, 'rectangularBuilding'>, boolean> = {
    mushroomHouse: Boolean(parameters.mushroom),
    hiveHouse: Boolean(parameters.hive),
    chalet: Boolean(parameters.chalet),
    barn: Boolean(parameters.barn),
    cafe: Boolean(parameters.cafe),
    tavern: Boolean(parameters.tavern),
  };

  if (familyId === 'rectangularBuilding') {
    const conflicting = Object.entries(familyBlockPresence)
      .filter(([, present]) => present)
      .map(([id]) => id);
    if (conflicting.length > 0) {
      errors.push(
        createMessage(
          'recipeV2.familyConflict',
          'parameters',
          `Família rectangularBuilding não pode conter blocos especializados (${conflicting.join(', ')}).`,
        ),
      );
    }
    return;
  }

  if (!familyBlockPresence[familyId]) {
    errors.push(
      createMessage(
        'recipeV2.familyBlockMissing',
        'parameters',
        `A família discriminada ${familyId} exige seu bloco de parâmetros correspondente.`,
      ),
    );
  }

  const otherBlocks = Object.entries(familyBlockPresence)
    .filter(([id, present]) => id !== familyId && present)
    .map(([id]) => id);
  if (otherBlocks.length > 0) {
    errors.push(
      createMessage(
        'recipeV2.ambiguousFamily',
        'parameters',
        `Blocos de outras famílias presentes junto a ${familyId}: ${otherBlocks.join(', ')}.`,
      ),
    );
  }
}

export function parseRecipeV2(input: unknown): ParseResult<RecipeDocumentV2> {
  if (!isRecord(input)) {
    return { ok: false, errors: [createMessage('root.type', '', 'O documento V2 deve ser um objeto JSON.')] };
  }

  const errors: ValidationMessage[] = [];
  const warnings: ValidationMessage[] = [];

  for (const key of Object.keys(input)) {
    if (!allowedRootKeys.has(key)) {
      errors.push(createMessage('recipeV2.unknown', key, 'Campo desconhecido na receita V2.'));
    }
  }

  if (input.schemaVersion !== recipeV2SchemaVersion) {
    errors.push(
      createMessage(
        'recipeV2.schemaVersion',
        'schemaVersion',
        `Esperada schemaVersion ${recipeV2SchemaVersion}, recebida ${String(input.schemaVersion)}.`,
      ),
    );
  }

  if (input.kind !== 'recipe') {
    errors.push(createMessage('recipeV2.kind', 'kind', 'O campo kind deve ser "recipe".'));
  }

  const generator = validateGeneratorInfo(input.generator, errors);

  if (typeof input.name !== 'string' || input.name.trim().length === 0 || input.name.length > 120) {
    errors.push(createMessage('recipeV2.name', 'name', 'Informe um nome com 1 a 120 caracteres.'));
  }

  if (input.basePreset !== null && (typeof input.basePreset !== 'string' || !isPresetName(input.basePreset))) {
    errors.push(createMessage('recipeV2.basePreset', 'basePreset', 'Preset base inválido.'));
  }

  if (input.seed !== null && !isValidSeed(input.seed)) {
    errors.push(createMessage('recipeV2.seed', 'seed', 'A seed deve ser um inteiro entre 1 e 4294967295.'));
  }

  for (const field of ['typologyId', 'structuralArchetypeId', 'architecturalStyleId', 'artisticProfileId'] as const) {
    const candidate = input[field];
    if (typeof candidate !== 'string' || !identifierPattern.test(candidate)) {
      errors.push(createMessage(`recipeV2.${field}`, field, `Identificador inválido em ${field}.`));
    }
  }

  if (
    typeof input.architecturalStyleVersion !== 'number' ||
    !Number.isInteger(input.architecturalStyleVersion) ||
    input.architecturalStyleVersion < 1
  ) {
    errors.push(
      createMessage(
        'recipeV2.architecturalStyleVersion',
        'architecturalStyleVersion',
        'Versão de estilo deve ser inteiro >= 1.',
      ),
    );
  }

  if (typeof input.conditionId !== 'string' || !(conditionIds as readonly string[]).includes(input.conditionId)) {
    errors.push(createMessage('recipeV2.conditionId', 'conditionId', 'Condição de desgaste inválida.'));
  }

  if (typeof input.detailLevel !== 'string' || !(detailLevels as readonly string[]).includes(input.detailLevel)) {
    errors.push(createMessage('recipeV2.detailLevel', 'detailLevel', 'Nível de detalhe inválido.'));
  }

  if (typeof input.interiorMode !== 'string' || !(interiorModes as readonly string[]).includes(input.interiorMode)) {
    errors.push(createMessage('recipeV2.interiorMode', 'interiorMode', 'Modo de interior inválido.'));
  }

  const overrides = validateOverrides(input.overrides, errors);
  const lockedPaths = validateLockedPaths(input.lockedPaths, errors);

  if (input.extensions !== undefined && !isRecord(input.extensions)) {
    errors.push(createMessage('recipeV2.extensions', 'extensions', 'Extensions deve ser um objeto JSON.'));
  }

  let validatedParameters: BuildingParameters | undefined;
  let validatedShader: ShaderSettings | undefined;

  if (isRecord(input.parameters) && isRecord(input.shader)) {
    // Reuse V1 parameter & shader rules as the single source of truth for parameter bounds/enums.
    const candidateParameters = input.parameters as unknown as BuildingParameters;
    const candidateShader = input.shader as unknown as ShaderSettings;
    const syntheticV1 = serializeRecipeDocument(candidateParameters, candidateShader, {
      name: typeof input.name === 'string' && input.name.trim().length > 0 ? input.name : 'Receita V2',
      basePreset: isPresetName(input.basePreset as string | undefined) ? (input.basePreset as PresetName) : null,
      seed: isValidSeed(input.seed) ? input.seed : null,
    });
    const parsedInner = parseStudioDocument(syntheticV1);
    if (!parsedInner.ok) {
      for (const issue of parsedInner.errors) {
        const mappedPath = issue.path.startsWith('params')
          ? issue.path.replace(/^params/, 'parameters')
          : issue.path;
        errors.push(createMessage(issue.code, mappedPath, issue.message));
      }
    } else {
      validatedParameters = parsedInner.data.params;
      validatedShader = parsedInner.data.shader;
    }
  } else {
    if (!isRecord(input.parameters)) {
      errors.push(createMessage('recipeV2.parameters', 'parameters', 'Parâmetros devem ser um objeto.'));
    }
    if (!isRecord(input.shader)) {
      errors.push(createMessage('recipeV2.shader', 'shader', 'Shader deve ser um objeto.'));
    }
  }

  if (generator && validatedParameters) {
    validateFamilyConsistency(generator.familyId, validatedParameters, errors);
  }

  if (errors.length > 0 || !generator || !validatedParameters || !validatedShader || !overrides || !lockedPaths) {
    return { ok: false, errors };
  }

  const recipe: RecipeDocumentV2 = {
    schemaVersion: recipeV2SchemaVersion,
    kind: 'recipe',
    generator,
    name: input.name as string,
    basePreset: input.basePreset as PresetName | null,
    seed: input.seed as number | null,
    typologyId: input.typologyId as string,
    structuralArchetypeId: input.structuralArchetypeId as string,
    architecturalStyleId: input.architecturalStyleId as string,
    architecturalStyleVersion: input.architecturalStyleVersion as number,
    artisticProfileId: input.artisticProfileId as string,
    conditionId: input.conditionId as ConditionId,
    detailLevel: input.detailLevel as DetailLevel,
    interiorMode: input.interiorMode as InteriorMode,
    shader: validatedShader,
    parameters: validatedParameters,
    overrides,
    lockedPaths,
    ...(isRecord(input.extensions) ? { extensions: structuredClone(input.extensions) } : {}),
  };

  return { ok: true, data: recipe, warnings };
}
