import type { BuildingParameters } from './parameters';
import { defaultSignText } from './signs';
import type { SignPlacement, SignStyle } from './signs';

export type AnnexSide = 'none' | 'left' | 'right';
export type FoundationShape = 'rectangle' | 'lShape' | 'tShape' | 'uShape';
export type WeatheringLevel = 'clean' | 'light' | 'strong';
export type InheritableWeatheringLevel = 'inherit' | WeatheringLevel;

export interface ArchitectureOptions {
  foundationShape: FoundationShape;
  annexSide: AnnexSide;
  annexUse: 'garage' | 'outbuilding' | 'secondary' | 'sunroom' | 'carport';
  garageDoor: 'slatted' | 'tilt' | 'raised' | 'open';
  hasAnnexTerrace: boolean;
  cantilever: 'none' | 'short' | 'deep';
  hasCommercialGroundFloor: boolean;
  hasDetailedFacade: boolean;
  facadeWear: WeatheringLevel;
  facadeWearIntensity: number;
  facadeMossAmount: number;
  doorWear: InheritableWeatheringLevel;
  windowWear: InheritableWeatheringLevel;
  componentWear: InheritableWeatheringLevel;
  artisticProfile: 'natural' | 'warm' | 'dramatic' | 'monochrome';
  weatheringSeed: number;
  groundWallTexture: BuildingParameters['wallTexture'] | 'inherit';
  upperWallTexture: BuildingParameters['wallTexture'] | 'inherit';
  floorWallTextures: Readonly<Partial<Record<number, BuildingParameters['wallTexture']>>>;
  hasBayWindows: boolean;
  hasCornerWindows: boolean;
  shutters: 'none' | 'open' | 'ajar' | 'closed';
  shutterStyle: 'louvered' | 'paneled' | 'bifold';
  blinds: 'none' | 'open' | 'half' | 'closed';
  blindsStyle: 'roller' | 'venetian';
  windowOpenState: 'closed' | 'ajar' | 'open';
  entranceOpenState: 'closed' | 'ajar' | 'open';
  balconyDoors: 'none' | 'closed' | 'ajar' | 'open';
  hasWindowMoldings: boolean;
  hasWallLanterns: boolean;
  hasBalconyPlanters: boolean;
  hasDormers: boolean;
  pergola: 'none' | 'terrace' | 'yard';
  hasWaterTank: boolean;
  hasElevatorTower: boolean;
  hasAntennas: boolean;
  /** Nome legado do campo que habilita a placa personalizada. */
  hasNeonSign: boolean;
  signText: string;
  signStyle: SignStyle;
  signPlacement: SignPlacement;
  hasPorch: boolean;
  hasExternalStair: boolean;
  stairLayout: 'straight' | 'corner' | 'switchback' | 'spiral' | 'cantilever';
  entranceSwing: 'closed' | 'inward' | 'outward';
  railingJoin: 'standard' | 'mitered';
}

const architectureDefaults: Readonly<ArchitectureOptions> = {
  foundationShape: 'rectangle',
  annexSide: 'none',
  annexUse: 'garage',
  garageDoor: 'slatted',
  hasAnnexTerrace: true,
  cantilever: 'none',
  hasCommercialGroundFloor: false,
  hasDetailedFacade: false,
  facadeWear: 'clean',
  facadeWearIntensity: 1,
  facadeMossAmount: 0.35,
  doorWear: 'inherit',
  windowWear: 'inherit',
  componentWear: 'inherit',
  artisticProfile: 'natural',
  weatheringSeed: 1,
  groundWallTexture: 'inherit',
  upperWallTexture: 'inherit',
  floorWallTextures: {},
  hasBayWindows: false,
  hasCornerWindows: false,
  shutters: 'none',
  shutterStyle: 'louvered',
  blinds: 'none',
  blindsStyle: 'roller',
  windowOpenState: 'closed',
  entranceOpenState: 'closed',
  balconyDoors: 'closed',
  hasWindowMoldings: false,
  hasWallLanterns: false,
  hasBalconyPlanters: false,
  hasDormers: false,
  pergola: 'none',
  hasWaterTank: false,
  hasElevatorTower: false,
  hasAntennas: false,
  hasNeonSign: false,
  signText: defaultSignText,
  signStyle: 'neon',
  signPlacement: 'roof',
  hasPorch: false,
  hasExternalStair: false,
  stairLayout: 'straight',
  entranceSwing: 'closed',
  railingJoin: 'standard',
};

export const cantileverDepths = { none: 0, short: 0.8, deep: 1.6 } as const;

export function getArchitectureOptions(overrides?: Partial<ArchitectureOptions>): ArchitectureOptions {
  return overrides ? { ...architectureDefaults, ...overrides } : { ...architectureDefaults };
}

export function resolveWeatheringLevel(level: InheritableWeatheringLevel, fallback: WeatheringLevel): WeatheringLevel {
  return level === 'inherit' ? fallback : level;
}

export function setArchitectureOption<Name extends keyof ArchitectureOptions>(
  parameters: BuildingParameters,
  name: Name,
  value: ArchitectureOptions[Name],
): BuildingParameters {
  const { architecture, ...baseParameters } = parameters;
  const overrides = { ...architecture };
  if (value === architectureDefaults[name]) delete overrides[name];
  else overrides[name] = value;
  return Object.keys(overrides).length ? { ...baseParameters, architecture: overrides } : baseParameters;
}

export function resolveHouseShape(
  parameters: Pick<BuildingParameters, 'roofType' | 'architecture'>,
): FoundationShape {
  const explicit = parameters.architecture?.foundationShape;
  if (explicit && explicit !== 'rectangle') return explicit;
  if (parameters.roofType === 'hipL') return 'lShape';
  if (parameters.roofType === 'hipT') return 'tShape';
  if (parameters.roofType === 'hipU') return 'uShape';
  return 'rectangle';
}

export function getMatchingRoofForShape(
  shape: FoundationShape,
  currentRoof: BuildingParameters['roofType'],
): BuildingParameters['roofType'] {
  if (shape === 'lShape') return 'hipL';
  if (shape === 'tShape') return 'hipT';
  if (shape === 'uShape') return 'hipU';
  if (currentRoof === 'hipL' || currentRoof === 'hipT' || currentRoof === 'hipU') return 'hip';
  return currentRoof;
}

export function syncParametersForFoundationShape(
  parameters: BuildingParameters,
  shape: FoundationShape,
): BuildingParameters {
  const withShape = setArchitectureOption(parameters, 'foundationShape', shape);
  const nextRoof = getMatchingRoofForShape(shape, withShape.roofType);
  const nextRoofHeight = shape !== 'rectangle' && withShape.roofType === 'flat' && withShape.roofHeight < 1.1
    ? 1.5
    : withShape.roofHeight;
  return { ...withShape, roofType: nextRoof, roofHeight: nextRoofHeight };
}

export function syncParametersForRoofType(
  parameters: BuildingParameters,
  roofType: BuildingParameters['roofType'],
): BuildingParameters {
  const nextRoofHeight = (roofType === 'hipL' || roofType === 'hipT' || roofType === 'hipU')
    && parameters.roofType === 'flat' && parameters.roofHeight < 1.1
    ? 1.5
    : parameters.roofHeight;
  const updated: BuildingParameters = { ...parameters, roofType, roofHeight: nextRoofHeight };
  if (roofType === 'hipL') return setArchitectureOption(updated, 'foundationShape', 'lShape');
  if (roofType === 'hipT') return setArchitectureOption(updated, 'foundationShape', 'tShape');
  if (roofType === 'hipU') return setArchitectureOption(updated, 'foundationShape', 'uShape');
  return updated;
}

export function setFloorWallTexture(
  parameters: BuildingParameters,
  floor: number,
  texture: ArchitectureOptions['groundWallTexture'],
): BuildingParameters {
  if (!Number.isInteger(floor) || floor < 1 || floor > parameters.floors) return parameters;
  const textures = { ...parameters.architecture?.floorWallTextures };
  if (texture === 'inherit') delete textures[floor];
  else textures[floor] = texture;
  return setArchitectureOption(parameters, 'floorWallTextures',
    Object.keys(textures).length ? textures : architectureDefaults.floorWallTextures);
}
