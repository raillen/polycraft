import { barnSchema, cafeSchema, chaletSchema, hiveSchema, mushroomSchema, tavernSchema } from '../families/schemas';
import type { FamilySchema } from '../families/schema';
import { getArchitectureOptions, syncParametersForFoundationShape, syncParametersForRoofType } from '../model/architecture';
import { optionValues } from '../model/parameters';
import type { BuildingParameters } from '../model/parameters';
import { randomizeStudioFromSeed } from '../model/randomize';
import type { FamilyId } from '../model/recipe-v2';
import type { StudioState } from '../model/studio';
import { resolveCurrentArchetypeId } from './registries';

export type ParameterScope =
  | 'universal'
  | 'typology'
  | 'structure'
  | 'style'
  | 'floor'
  | 'surface'
  | 'component'
  | 'instance';

export type ParameterImpact = 'plan' | 'geometry' | 'material' | 'viewport';
export type SubsystemSeedKind = 'structure' | 'facade' | 'roof' | 'props' | 'wear';

export interface EffectiveParameterDescriptor {
  readonly id: string;
  readonly type: 'number' | 'boolean' | 'enum' | 'color' | 'string';
  readonly label: string;
  readonly unit?: 'm' | 'deg' | 'ratio' | 'count' | 'hex';
  readonly defaultValue: number | boolean | string;
  readonly currentValue: number | boolean | string;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly integer?: boolean;
  readonly enumValues?: readonly string[];
  readonly group: string;
  readonly scope: ParameterScope;
  readonly visibilityRuleId?: string;
  readonly editable: boolean;
  readonly impact: ParameterImpact;
  readonly subsystemSeed: SubsystemSeedKind;
  readonly versionIntroduced: number;
  readonly locked: boolean;
}

export interface EffectiveSchemaSnapshot {
  readonly schemaVersion: 1;
  readonly familyId: FamilyId;
  readonly archetypeId: string;
  readonly parameterCount: number;
  readonly lockedPaths: readonly string[];
  readonly parameters: readonly EffectiveParameterDescriptor[];
}

const familyControlSchemas: Partial<Record<FamilyId, FamilySchema>> = {
  chalet: chaletSchema,
  barn: barnSchema,
  cafe: cafeSchema,
  mushroomHouse: mushroomSchema,
  hiveHouse: hiveSchema,
  tavern: tavernSchema,
};

function isPathLocked(path: string, lockedPaths: readonly string[]): boolean {
  return lockedPaths.some(
    (locked) => locked === path || path.startsWith(`${locked}.`),
  );
}

function buildSharedColorDescriptors(
  parameters: BuildingParameters,
  lockedPaths: readonly string[],
): EffectiveParameterDescriptor[] {
  const labels: Record<keyof BuildingParameters['colors'], string> = {
    wall: 'Cor das paredes',
    accent: 'Cor de detalhe',
    roof: 'Cor da cobertura',
    frame: 'Cor das esquadrias',
    door: 'Cor da porta',
    glass: 'Cor do vidro',
  };
  return (Object.keys(labels) as Array<keyof BuildingParameters['colors']>).map((key) => {
    const id = `parameters.colors.${key}`;
    return {
      id,
      type: 'color',
      label: labels[key],
      unit: 'hex',
      defaultValue: parameters.colors[key],
      currentValue: parameters.colors[key],
      group: 'Paleta',
      scope: 'style',
      editable: true,
      impact: 'material',
      subsystemSeed: 'wear',
      versionIntroduced: 1,
      locked: isPathLocked(id, lockedPaths),
    };
  });
}

function buildRectangularParameterDescriptors(
  parameters: BuildingParameters,
  lockedPaths: readonly string[],
): EffectiveParameterDescriptor[] {
  const arch = getArchitectureOptions(parameters.architecture);
  const descriptors: EffectiveParameterDescriptor[] = [
    {
      id: 'parameters.floors',
      type: 'number',
      label: 'Pavimentos',
      unit: 'count',
      defaultValue: 2,
      currentValue: parameters.floors,
      min: 1,
      max: 10,
      step: 1,
      integer: true,
      group: 'Dimensões e planta',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.floors', lockedPaths),
    },
    {
      id: 'parameters.width',
      type: 'number',
      label: 'Largura',
      unit: 'm',
      defaultValue: 6.4,
      currentValue: parameters.width,
      min: 3.2,
      max: 14,
      step: 0.2,
      group: 'Dimensões e planta',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.width', lockedPaths),
    },
    {
      id: 'parameters.depth',
      type: 'number',
      label: 'Profundidade',
      unit: 'm',
      defaultValue: 5.2,
      currentValue: parameters.depth,
      min: 3.2,
      max: 11,
      step: 0.2,
      group: 'Dimensões e planta',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.depth', lockedPaths),
    },
    {
      id: 'parameters.floorHeight',
      type: 'number',
      label: 'Pé-direito',
      unit: 'm',
      defaultValue: 2.4,
      currentValue: parameters.floorHeight,
      min: 1.8,
      max: 3.4,
      step: 0.05,
      group: 'Dimensões e planta',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.floorHeight', lockedPaths),
    },
    {
      id: 'parameters.foundationHeight',
      type: 'number',
      label: 'Altura da fundação',
      unit: 'm',
      defaultValue: 0.45,
      currentValue: parameters.foundationHeight,
      min: 0.1,
      max: 1.2,
      step: 0.05,
      group: 'Dimensões e planta',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.foundationHeight', lockedPaths),
    },
    {
      id: 'parameters.architecture.foundationShape',
      type: 'enum',
      label: 'Formato da casa e fundação',
      defaultValue: 'rectangle',
      currentValue: arch.foundationShape,
      enumValues: ['rectangle', 'lShape', 'tShape', 'uShape'],
      group: 'Dimensões e planta',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 2,
      locked: isPathLocked('parameters.architecture.foundationShape', lockedPaths),
    },
    {
      id: 'parameters.roofType',
      type: 'enum',
      label: 'Tipo de cobertura',
      defaultValue: 'flat',
      currentValue: parameters.roofType,
      enumValues: optionValues.roofType,
      group: 'Cobertura',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'roof',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.roofType', lockedPaths),
    },
    {
      id: 'parameters.roofHeight',
      type: 'number',
      label: 'Altura da cobertura',
      unit: 'm',
      defaultValue: 0.5,
      currentValue: parameters.roofHeight,
      min: 0.3,
      max: 12,
      step: 0.1,
      group: 'Cobertura',
      scope: 'structure',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'roof',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.roofHeight', lockedPaths),
    },
    {
      id: 'parameters.roofOverhang',
      type: 'number',
      label: 'Beiral',
      unit: 'm',
      defaultValue: 0.25,
      currentValue: parameters.roofOverhang,
      min: 0,
      max: 1.2,
      step: 0.05,
      group: 'Cobertura',
      scope: 'style',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'roof',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.roofOverhang', lockedPaths),
    },
    {
      id: 'parameters.windowType',
      type: 'enum',
      label: 'Modelo de janela',
      defaultValue: 'modern',
      currentValue: parameters.windowType,
      enumValues: optionValues.windowType,
      group: 'Janelas',
      scope: 'component',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'facade',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.windowType', lockedPaths),
    },
    {
      id: 'parameters.windowColumns',
      type: 'number',
      label: 'Colunas de janelas',
      unit: 'count',
      defaultValue: 3,
      currentValue: parameters.windowColumns,
      min: 1,
      max: 6,
      step: 1,
      integer: true,
      group: 'Janelas',
      scope: 'surface',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'facade',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.windowColumns', lockedPaths),
    },
    {
      id: 'parameters.doorType',
      type: 'enum',
      label: 'Modelo de porta',
      defaultValue: 'modern',
      currentValue: parameters.doorType,
      enumValues: optionValues.doorType,
      group: 'Porta de entrada',
      scope: 'component',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'facade',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.doorType', lockedPaths),
    },
    {
      id: 'parameters.doorPosition',
      type: 'enum',
      label: 'Posição da porta',
      defaultValue: 'center',
      currentValue: parameters.doorPosition,
      enumValues: optionValues.doorPosition,
      group: 'Porta de entrada',
      scope: 'surface',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'facade',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.doorPosition', lockedPaths),
    },
    {
      id: 'parameters.balconyType',
      type: 'enum',
      label: 'Sacadas',
      defaultValue: 'front',
      currentValue: parameters.balconyType,
      enumValues: optionValues.balconyType,
      group: 'Sacadas',
      scope: 'structure',
      editable: true,
      impact: 'plan',
      subsystemSeed: 'facade',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.balconyType', lockedPaths),
    },
    {
      id: 'parameters.railingType',
      type: 'enum',
      label: 'Guarda-corpo',
      defaultValue: 'glass',
      currentValue: parameters.railingType,
      enumValues: optionValues.railingType,
      group: 'Sacadas',
      scope: 'style',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'facade',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.railingType', lockedPaths),
    },
    {
      id: 'parameters.wallTexture',
      type: 'enum',
      label: 'Revestimento principal',
      defaultValue: 'stucco',
      currentValue: parameters.wallTexture,
      enumValues: optionValues.wallTexture,
      group: 'Materiais',
      scope: 'style',
      editable: true,
      impact: 'material',
      subsystemSeed: 'wear',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.wallTexture', lockedPaths),
    },
    {
      id: 'parameters.architecture.cantilever',
      type: 'enum',
      label: 'Balanço do segundo pavimento',
      defaultValue: 'none',
      currentValue: arch.cantilever,
      enumValues: ['none', 'short', 'deep'],
      group: 'Estrutura',
      scope: 'structure',
      visibilityRuleId: 'floors >= 2',
      editable: parameters.floors >= 2,
      impact: 'plan',
      subsystemSeed: 'structure',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.architecture.cantilever', lockedPaths),
    },
    {
      id: 'parameters.architecture.signText',
      type: 'string',
      label: 'Texto da placa personalizada',
      defaultValue: '',
      currentValue: arch.signText,
      group: 'Placa personalizada',
      scope: 'instance',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'props',
      versionIntroduced: 1,
      locked: isPathLocked('parameters.architecture.signText', lockedPaths),
    },
  ];

  return descriptors;
}

function serializeFamilySchemaControls(
  familyId: FamilyId,
  parameters: BuildingParameters,
  lockedPaths: readonly string[],
): EffectiveParameterDescriptor[] {
  const schema = familyControlSchemas[familyId];
  if (!schema) return [];

  const blockPrefix =
    familyId === 'mushroomHouse'
      ? 'parameters.mushroom'
      : familyId === 'hiveHouse'
        ? 'parameters.hive'
        : `parameters.${familyId}`;

  return schema.controls.map((control) => {
    const keySuffix = control.id.replace(/^(chalet|mushroom|hive|cafe|barn|tavern)-/, '');
    const id = `${blockPrefix}.${keySuffix}`;
    const locked = isPathLocked(id, lockedPaths);

    if (control.kind === 'number') {
      const value = control.read(parameters);
      return {
        id,
        type: 'number',
        label: control.label,
        defaultValue: value,
        currentValue: value,
        min: control.min,
        max: control.max,
        step: control.step,
        integer: Number.isInteger(control.step),
        group: control.group ?? schema.id,
        scope: 'typology',
        editable: true,
        impact: 'plan',
        subsystemSeed: 'structure',
        versionIntroduced: 1,
        locked,
      };
    }

    if (control.kind === 'select') {
      const value = control.read(parameters);
      return {
        id,
        type: 'enum',
        label: control.label,
        defaultValue: value,
        currentValue: value,
        enumValues: control.options.map((option) => option.value),
        group: control.group ?? schema.id,
        scope: 'typology',
        editable: true,
        impact: 'plan',
        subsystemSeed: 'structure',
        versionIntroduced: 1,
        locked,
      };
    }

    const value = control.read(parameters);
    return {
      id,
      type: 'boolean',
      label: control.label,
      defaultValue: value,
      currentValue: value,
      group: control.group ?? schema.id,
      scope: 'typology',
      editable: true,
      impact: 'geometry',
      subsystemSeed: 'props',
      versionIntroduced: 1,
      locked,
    };
  });
}

export function resolveEffectiveSchema(
  familyId: FamilyId,
  parameters: BuildingParameters,
  lockedPaths: readonly string[] = [],
): EffectiveSchemaSnapshot {
  const archetypeId = resolveCurrentArchetypeId(familyId, parameters);
  const descriptors: EffectiveParameterDescriptor[] = [];

  if (familyId !== 'mushroomHouse' && familyId !== 'hiveHouse') {
    descriptors.push(...buildRectangularParameterDescriptors(parameters, lockedPaths));
  }

  descriptors.push(...serializeFamilySchemaControls(familyId, parameters, lockedPaths));
  descriptors.push(...buildSharedColorDescriptors(parameters, lockedPaths));

  return {
    schemaVersion: 1,
    familyId,
    archetypeId,
    parameterCount: descriptors.length,
    lockedPaths: [...lockedPaths],
    parameters: descriptors,
  };
}

function getNestedValue(root: Record<string, unknown>, segments: readonly string[]): unknown {
  let cursor: unknown = root;
  for (const segment of segments) {
    if (typeof cursor !== 'object' || cursor === null || !(segment in cursor)) {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  return cursor;
}

function setNestedValue(root: Record<string, unknown>, segments: readonly string[], value: unknown): void {
  let cursor: Record<string, unknown> = root;
  for (let index = 0; index < segments.length - 1; index++) {
    const segment = segments[index]!;
    const current = cursor[segment];
    if (typeof current !== 'object' || current === null || Array.isArray(current)) {
      cursor[segment] = {};
    }
    cursor = cursor[segment] as Record<string, unknown>;
  }
  const leaf = segments[segments.length - 1];
  if (!leaf) return;
  if (value === undefined) {
    delete cursor[leaf];
  } else {
    cursor[leaf] = structuredClone(value);
  }
}

export function randomizeStudioWithLocks(
  state: StudioState,
  seed: number,
  lockedPaths: readonly string[],
): StudioState {
  const randomized = randomizeStudioFromSeed(state, seed);
  if (lockedPaths.length === 0) return randomized;

  const previousRoot = { parameters: state.parameters, shader: state.shader } as unknown as Record<string, unknown>;
  const nextRoot = {
    parameters: structuredClone(randomized.parameters),
    shader: structuredClone(randomized.shader),
  } as unknown as Record<string, unknown>;

  let shapeLocked = false;
  let roofLocked = false;

  for (const lockedPath of lockedPaths) {
    const segments = lockedPath.split('.').filter(Boolean);
    if (segments.length === 0) continue;
    const normalizedSegments = segments[0] === 'parameters' || segments[0] === 'shader'
      ? segments
      : ['parameters', ...segments];
    const previousValue = getNestedValue(previousRoot, normalizedSegments);
    if (previousValue !== undefined) {
      setNestedValue(nextRoot, normalizedSegments, previousValue);
      if (normalizedSegments.join('.') === 'parameters.architecture.foundationShape') shapeLocked = true;
      if (normalizedSegments.join('.') === 'parameters.roofType') roofLocked = true;
    }
  }

  let reconciledParameters = nextRoot.parameters as unknown as BuildingParameters;
  if (shapeLocked && !roofLocked && reconciledParameters.architecture?.foundationShape) {
    reconciledParameters = syncParametersForFoundationShape(
      reconciledParameters,
      reconciledParameters.architecture.foundationShape,
    );
  } else if (roofLocked && !shapeLocked) {
    reconciledParameters = syncParametersForRoofType(reconciledParameters, reconciledParameters.roofType);
  }

  return {
    ...randomized,
    parameters: reconciledParameters,
    shader: nextRoot.shader as unknown as StudioState['shader'],
  };
}
