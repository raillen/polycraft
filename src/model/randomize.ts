import { createSeededRandom, deriveSubSeeds, normalizeSeed } from '../core/seed';
import type { ArchitectureOptions } from './architecture';
import { normalizeBarn } from './barn';
import { normalizeCafe } from './cafe';
import { isValidSignText } from './signs';
import { chaletVariants, normalizeChalet } from './chalet';
import type { FacadeWindowOptions } from './facade-window-options';
import { randomizeHive } from './hive';
import { optionValues } from './parameters';
import type { BuildingParameters } from './parameters';
import { palettes } from './presets';
import { randomizeMushroom } from './mushroom-house';
import { signPlacements, signStyles } from './signs';
import type { StudioState } from './studio';
import { normalizeTavern, randomizeTavern } from './tavern';
import { facadeSides, maximumWindowColumns } from './window-layout';
import type { FacadeSide, WindowLayout } from './window-layout';

function createSampler(random: () => number) {
  const draw = () => Math.min(1 - Number.EPSILON, Math.max(0, random()));
  return {
    choose<Value>(values: readonly [Value, ...Value[]]): Value {
      return values[Math.floor(draw() * values.length)] ?? values[0];
    },
    chance(probability: number) {
      return draw() < probability;
    },
    sampleRange(minimum: number, maximum: number, step = 1) {
      const increments = Math.round((maximum - minimum) / step);
      return Number((minimum + Math.round(draw() * increments) * step).toFixed(4));
    },
  };
}

type Sampler = ReturnType<typeof createSampler>;

export function randomizeBuilding(random?: () => number): BuildingParameters;
export function randomizeBuilding(parameters: BuildingParameters, random?: () => number): BuildingParameters;
export function randomizeBuilding(
  parametersOrRandom?: BuildingParameters | (() => number),
  random = Math.random,
): BuildingParameters {
  if (typeof parametersOrRandom === 'function' || parametersOrRandom === undefined) {
    return createBuildingVariation(createSampler(parametersOrRandom ?? random));
  }
  if (parametersOrRandom.mushroom) {
    return {
      ...parametersOrRandom,
      colors: { ...parametersOrRandom.colors },
      mushroom: randomizeMushroom(parametersOrRandom.mushroom, random),
    };
  }
  if (parametersOrRandom.hive) {
    return {
      ...parametersOrRandom,
      colors: { ...parametersOrRandom.colors },
      hive: randomizeHive(parametersOrRandom.hive, random),
    };
  }
  return createBuildingVariation(createSampler(random));
}

export function randomizeBuildingFromSeed(seed: number): BuildingParameters {
  const normalizedSeed = normalizeSeed(seed);
  return createBuildingVariation(createSampler(createSeededRandom(normalizedSeed)), normalizedSeed);
}

function createBuildingVariation(sampler: Sampler, seed?: number): BuildingParameters {
  const { choose, chance, sampleRange } = sampler;
  const isBuilding = !chance(0.5);
  const floors = isBuilding ? sampleRange(3, 8) : sampleRange(1, 3);
  const roofType = choose(optionValues.roofType);
  const balconyType = choose(optionValues.balconyType);
  const topSetback = floors > 1 && chance(isBuilding ? 0.5 : 0.28);
  const showBase = chance(0.82);
  const isFlat = roofType === 'flat';
  const architecture = sampleArchitecture(sampler, { floors, roofType, balconyType, topSetback, showBase });
  if (seed !== undefined) architecture.weatheringSeed = seed;
  if (architecture.hasCommercialGroundFloor) architecture.entranceSwing = 'closed';
  if (!architecture.hasExternalStair) architecture.stairLayout = 'straight';

  const parameters: BuildingParameters = {
    floors,
    width: sampleRange(4.6, 9.6, 0.2),
    depth: sampleRange(4.4, 8.4, 0.2),
    floorHeight: sampleRange(2.2, 3.2, 0.1),
    foundationHeight: sampleRange(0.1, 0.85, 0.05),
    hasFloorTrim: chance(0.73),
    hasCornerPillars: chance(0.46),
    hasLouvers: chance(0.45),
    hasArchitecturalDetails: chance(0.77),
    topSetback,
    roofType,
    roofHeight: isFlat ? sampleRange(0.3, 0.9, 0.1) : sampleRange(0.7, 2.3, 0.1),
    roofOverhang: sampleRange(0.05, 0.75, 0.05),
    hasChimney: chance(0.33),
    hasAirConditioningUnits: isFlat && chance(0.58),
    hasSolarPanels: chance(0.49),
    hasRoofGarden: isFlat && chance(0.45),
    windowType: choose(optionValues.windowType),
    windowWidth: sampleRange(0.6, 2.1, 0.1),
    windowHeight: sampleRange(0.6, 1.8, 0.1),
    windowColumns: sampleRange(1, 5),
    windowFrame: sampleRange(0.04, 0.14, 0.01),
    hasFlowerBoxes: chance(0.43),
    windowGlow: chance(0.36),
    hasCurtains: chance(0.65),
    doorType: choose(optionValues.doorType),
    doorPosition: choose(optionValues.doorPosition),
    doorWidth: sampleRange(0.85, 2.05, 0.05),
    doorHeight: sampleRange(1.7, 2.4, 0.05),
    hasAwning: !architecture.hasPorch && !architecture.hasCommercialGroundFloor && chance(0.52),
    hasSteps: !architecture.hasPorch && !architecture.hasCommercialGroundFloor && chance(0.68),
    balconyType,
    railingType: choose(optionValues.railingType),
    balconyDepth: sampleRange(0.6, 1.9, 0.1),
    showBase,
    showFoliage: showBase && chance(0.67),
    basePadding: sampleRange(1, 4, 0.2),
    wallTexture: choose(optionValues.wallTexture),
    textureStrength: sampleRange(0, 1, 0.05),
    glassOpacity: sampleRange(0.18, 0.82, 0.04),
    colors: { ...choose<(typeof palettes)[number]>(palettes).colors },
    ...(seed === undefined ? {} : { seed }),
    architecture,
  };
  if (chance(0.5)) parameters.windowLayout = sampleWindowLayout(sampler);
  const facadeOptions = sampleFacadeWindowOptions(sampler, parameters);
  if (Object.keys(facadeOptions).length) parameters.facadeWindowOptions = facadeOptions;
  if (chance(0.36)) {
    parameters.balconySides = facadeSides.filter(side => (floors > 1 || side === 'front') && chance(0.45));
    architecture.balconyDoors = floors > 1 && (parameters.balconySides.length > 0 || topSetback)
      ? choose(['none', 'closed', 'open']) : 'none';
  }
  return parameters;
}

function sampleFacadeWindowOptions({ choose, chance }: Sampler, parameters: BuildingParameters) {
  const options: Partial<Record<FacadeSide, Partial<FacadeWindowOptions>>> = {};
  for (const side of facadeSides) {
    if (parameters.windowLayout?.counts[side] === 0 || !chance(0.28)) continue;
    const shutters = choose(['none', 'open', 'closed'] as const);
    const windowGlow = chance(0.5);
    options[side] = parameters.windowType === 'round'
      ? { shutters, windowGlow }
      : { shutters, windowGlow, hasFlowerBoxes: chance(0.5) };
  }
  return options;
}

function sampleWindowLayout({ chance, sampleRange }: Sampler): WindowLayout {
  const linkSides = chance(0.5);
  const left = sampleRange(0, maximumWindowColumns);
  return {
    linkSides,
    counts: {
      front: sampleRange(0, maximumWindowColumns),
      back: sampleRange(0, maximumWindowColumns),
      left,
      right: linkSides ? left : sampleRange(0, maximumWindowColumns),
    },
  };
}

function sampleArchitecture(
  { choose, chance, sampleRange }: Sampler,
  { floors, roofType, balconyType, topSetback, showBase }: Pick<BuildingParameters, 'floors' | 'roofType' | 'balconyType' | 'topSetback' | 'showBase'>,
): ArchitectureOptions {
  const annexSide = choose(['none', 'none', 'left', 'right'] as const);
  const hasAnnexTerrace = annexSide !== 'none' && chance(0.57);
  const hasDetailedFacade = chance(0.74);
  const canHaveRoofPergola = roofType === 'flat' || hasAnnexTerrace;
  const textures = ['inherit', 'inherit', ...optionValues.wallTexture] as const;
  const floorWallTextures: Partial<Record<number, BuildingParameters['wallTexture']>> = {};
  for (let floor = 1; floor <= floors; floor++) {
    if (chance(0.23)) floorWallTextures[floor] = choose(optionValues.wallTexture);
  }
  const foundationShape =
    roofType === 'hipL'
      ? 'lShape'
      : roofType === 'hipT'
        ? 'tShape'
        : roofType === 'hipU'
          ? 'uShape'
          : 'rectangle';
  return {
    foundationShape,
    annexSide,
    annexUse: choose(['garage', 'outbuilding', 'secondary']),
    garageDoor: choose(['slatted', 'tilt', 'raised', 'open']),
    hasAnnexTerrace,
    cantilever: floors > 1 ? choose(['none', 'none', 'short', 'deep']) : 'none',
    hasCommercialGroundFloor: chance(floors >= 3 ? 0.36 : 0.16),
    hasDetailedFacade,
    facadeWear: hasDetailedFacade ? choose(['clean', 'clean', 'light', 'strong']) : 'clean',
    facadeWearIntensity: sampleRange(0.4, 1.5, 0.05),
    facadeMossAmount: sampleRange(0, 1, 0.05),
    doorWear: choose(['inherit', 'inherit', 'clean', 'light', 'strong']),
    windowWear: choose(['inherit', 'inherit', 'clean', 'light', 'strong']),
    componentWear: choose(['inherit', 'inherit', 'clean', 'light', 'strong']),
    artisticProfile: choose(['natural', 'warm', 'dramatic', 'monochrome']),
    weatheringSeed: sampleRange(1, 999_999),
    groundWallTexture: choose(textures),
    upperWallTexture: floors > 1 ? choose(textures) : 'inherit',
    floorWallTextures,
    hasBayWindows: chance(0.29),
    hasCornerWindows: chance(0.28),
    shutters: choose(['none', 'none', 'none', 'open', 'ajar', 'closed']),
    shutterStyle: choose(['louvered', 'paneled', 'bifold']),
    blinds: choose(['none', 'none', 'open', 'half', 'closed']),
    blindsStyle: choose(['roller', 'venetian']),
    windowOpenState: choose(['closed', 'closed', 'ajar', 'open']),
    entranceOpenState: choose(['closed', 'closed', 'ajar', 'open']),
    balconyDoors: floors > 1 && (balconyType !== 'none' || topSetback) ? choose(['none', 'closed', 'ajar', 'open']) : 'none',
    hasDormers: roofType !== 'flat' && roofType !== 'shed' && chance(0.42),
    pergola: choose(['none', 'none', ...(canHaveRoofPergola ? ['terrace'] as const : []), ...(showBase ? ['yard'] as const : [])]),
    hasWaterTank: chance(0.30),
    hasElevatorTower: chance(floors >= 3 ? 0.34 : 0.13),
    hasAntennas: chance(0.31),
    // Letreiro não é sorteado: texto é campo personalizado do usuário.
    hasNeonSign: false,
    signText: '',
    signStyle: choose(signStyles),
    signPlacement: choose(signPlacements),
    hasPorch: chance(0.34),
    hasExternalStair: floors > 1 && chance(0.29),
    stairLayout: floors > 1 ? choose(['straight', 'corner', 'switchback', 'spiral', 'cantilever']) : 'straight',
    entranceSwing: choose(['closed', 'inward', 'outward']),
    railingJoin: choose(['standard', 'mitered']),
    hasWindowMoldings: chance(0.28),
    hasWallLanterns: chance(0.32),
    hasBalconyPlanters: floors > 1 && balconyType !== 'none' && chance(0.3),
  };
}

export function randomizeStudioFromSeed(state: StudioState, seed: number): StudioState {
  const normalizedSeed = normalizeSeed(seed);
  const subSeeds = deriveSubSeeds(normalizedSeed);
  const sampler = createSampler(createSeededRandom(subSeeds.structure));
  const facade = createSampler(createSeededRandom(subSeeds.facade));
  const { chance } = sampler;
  if (state.parameters.mushroom) {
    return {
      ...state,
      documentName: `Variação ${normalizedSeed}`,
      seed: normalizedSeed,
      isVariation: true,
      parameters: randomizeBuilding(state.parameters, createSeededRandom(subSeeds.props)),
    };
  }
  if (state.parameters.hive) {
    return {
      ...state,
      documentName: `Variação ${normalizedSeed}`,
      seed: normalizedSeed,
      isVariation: true,
      parameters: randomizeBuilding(state.parameters, createSeededRandom(subSeeds.props)),
    };
  }
  if (state.parameters.chalet) {
    return {
      ...state,
      documentName: `Variação ${normalizedSeed}`,
      seed: normalizedSeed,
      isVariation: true,
      parameters: randomizeChalet(state.parameters, normalizedSeed),
    };
  }
  if (state.parameters.barn) {
    return {
      ...state,
      documentName: `Variação ${normalizedSeed}`,
      seed: normalizedSeed,
      isVariation: true,
      parameters: randomizeBarn(state.parameters, normalizedSeed),
    };
  }
  if (state.parameters.cafe) {
    return {
      ...state,
      documentName: `Variação ${normalizedSeed}`,
      seed: normalizedSeed,
      isVariation: true,
      parameters: randomizeCafe(state.parameters, normalizedSeed),
    };
  }
  if (state.parameters.tavern) {
    return {
      ...state,
      documentName: `Variação ${normalizedSeed}`,
      seed: normalizedSeed,
      isVariation: true,
      parameters: randomizeTavernBuilding(state.parameters, normalizedSeed),
    };
  }
  const parameters = createBuildingVariation(sampler, normalizedSeed);
  if (facade.chance(0.5)) parameters.windowLayout = sampleWindowLayout(facade);
  else delete parameters.windowLayout;
  const facadeOptions = sampleFacadeWindowOptions(facade, parameters);
  if (Object.keys(facadeOptions).length) parameters.facadeWindowOptions = facadeOptions;
  else delete parameters.facadeWindowOptions;
  if (parameters.architecture) parameters.architecture = { ...parameters.architecture, weatheringSeed: subSeeds.wear };
  // O letreiro personalized do usuário sobrevive ao sorteio; a geração não
  // inventa palavras.
  const previousArchitecture = state.parameters.architecture;
  if (previousArchitecture?.hasNeonSign && isValidSignText(previousArchitecture.signText)) {
    parameters.architecture = {
      ...parameters.architecture,
      hasNeonSign: true,
      signText: previousArchitecture.signText,
      signStyle: previousArchitecture.signStyle ?? 'neon',
      signPlacement: previousArchitecture.signPlacement ?? 'facade',
    };
  }
  return {
    ...state,
    documentName: `Variação ${normalizedSeed}`,
    seed: normalizedSeed,
    isVariation: true,
    parameters,
    shader: state.shader,
    viewport: { ...state.viewport, isNight: chance(0.24) },
  };
}

export function randomizeChalet(parameters: BuildingParameters, seed: number): BuildingParameters {
  const subSeeds = deriveSubSeeds(seed);
  const structure = createSampler(createSeededRandom(subSeeds.structure));
  const roof = createSampler(createSeededRandom(subSeeds.roof));
  const facade = createSampler(createSeededRandom(subSeeds.facade));
  const props = createSampler(createSeededRandom(subSeeds.props));
  const wear = createSampler(createSeededRandom(subSeeds.wear));
  const variant = structure.choose(chaletVariants);
  const width = structure.sampleRange(6, 14, 0.2);
  const depth = structure.sampleRange(5, 10, 0.2);
  const floors = structure.chance(0.62) ? 2 : 1;
  const pitchDegrees = roof.sampleRange(30, 65, 1);
  const roofHeight = Number(Math.min(12, Math.tan((pitchDegrees * Math.PI) / 180) * width / 2).toFixed(2));
  const balconyType = variant === 'refuge' ? 'none' : structure.choose(['front', 'wrap'] as const);
  return {
    ...parameters,
    floors,
    width,
    depth,
    floorHeight: structure.sampleRange(2.2, 2.8, 0.05),
    foundationHeight: structure.sampleRange(0.4, 0.9, 0.05),
    hasFloorTrim: true,
    hasCornerPillars: true,
    hasLouvers: false,
    hasArchitecturalDetails: true,
    topSetback: false,
    roofType: variant === 'aFrame' ? 'aFrame' : 'gable',
    roofHeight,
    roofOverhang: roof.sampleRange(0.5, 1.1, 0.05),
    hasChimney: roof.chance(0.82),
    hasAirConditioningUnits: false,
    hasSolarPanels: false,
    hasRoofGarden: false,
    windowType: 'grid',
    windowWidth: facade.sampleRange(0.8, 1.3, 0.05),
    windowHeight: facade.sampleRange(1, 1.5, 0.05),
    windowColumns: facade.sampleRange(2, 4),
    windowFrame: 0.1,
    hasFlowerBoxes: facade.chance(0.72),
    windowGlow: facade.chance(0.3),
    hasCurtains: true,
    doorType: 'double',
    doorPosition: 'center',
    doorWidth: facade.sampleRange(1.2, 1.7, 0.05),
    doorHeight: 2.05,
    hasAwning: false,
    hasSteps: true,
    balconyType,
    railingType: 'bars',
    balconyDepth: structure.sampleRange(0.9, 1.6, 0.05),
    showBase: true,
    showFoliage: props.chance(0.8),
    basePadding: props.sampleRange(2, 3.6, 0.2),
    wallTexture: props.choose(['wood', 'stone'] as const),
    textureStrength: wear.sampleRange(0.7, 1, 0.05),
    glassOpacity: facade.sampleRange(0.3, 0.5, 0.02),
    colors: { ...props.choose<(typeof palettes)[number]>(palettes).colors },
    architecture: {
      ...parameters.architecture,
      hasDetailedFacade: true,
      shutters: facade.choose(['none', 'open', 'closed'] as const),
      hasDormers: roof.chance(0.6),
      balconyDoors: balconyType === 'none' ? 'none' : 'open',
      hasPorch: true,
      railingJoin: 'mitered',
      groundWallTexture: props.choose(['stone', 'wood'] as const),
      upperWallTexture: 'wood',
      facadeWear: wear.choose(['clean', 'light', 'strong'] as const),
      artisticProfile: 'warm',
    },
    chalet: normalizeChalet({
      variant,
      hasEaveBrackets: structure.chance(0.85),
      hasGableWindow: structure.chance(0.8),
      stoneFoundation: structure.chance(0.85),
    }),
  };
}

export function randomizeBarn(parameters: BuildingParameters, seed: number): BuildingParameters {
  const subSeeds = deriveSubSeeds(seed);
  const structure = createSampler(createSeededRandom(subSeeds.structure));
  const roof = createSampler(createSeededRandom(subSeeds.roof));
  const props = createSampler(createSeededRandom(subSeeds.props));
  const width = structure.sampleRange(6, 20, 0.5);
  const depth = structure.sampleRange(5, 12, 0.5);
  const floorHeight = structure.sampleRange(2.6, 3.4, 0.1);
  const roofHeight = roof.sampleRange(2, 4, 0.1);
  return {
    ...parameters,
    floors: 1,
    width,
    depth,
    floorHeight,
    foundationHeight: structure.sampleRange(0.2, 0.6, 0.05),
    roofType: roof.choose(['gambrel', 'gable'] as const),
    roofHeight,
    roofOverhang: roof.sampleRange(0.3, 0.8, 0.05),
    hasChimney: false,
    hasAirConditioningUnits: false,
    hasSolarPanels: false,
    hasRoofGarden: false,
    windowType: 'grid',
    windowWidth: structure.sampleRange(0.7, 1.2, 0.05),
    windowHeight: structure.sampleRange(0.7, 1.2, 0.05),
    windowColumns: structure.sampleRange(1, 3),
    hasFlowerBoxes: false,
    windowGlow: false,
    hasCurtains: false,
    doorType: 'double',
    doorPosition: 'center',
    doorWidth: structure.sampleRange(1.8, 2.4, 0.1),
    doorHeight: structure.sampleRange(2.2, 2.75, 0.05),
    hasAwning: false,
    hasSteps: true,
    balconyType: 'none',
    showBase: true,
    showFoliage: props.chance(0.7),
    basePadding: props.sampleRange(4.2, 5.5, 0.2),
    wallTexture: props.choose(['wood', 'brick', 'stone'] as const),
    colors: { ...props.choose<(typeof palettes)[number]>(palettes).colors },
    architecture: {
      ...parameters.architecture,
      hasDetailedFacade: true,
      facadeWear: 'light',
      artisticProfile: 'warm',
    },
    barn: normalizeBarn({
      silo: props.chance(0.7),
      loftDoor: structure.chance(0.8),
      crossBraces: structure.chance(0.8),
    }),
  };
}

export function randomizeCafe(parameters: BuildingParameters, seed: number): BuildingParameters {
  const subSeeds = deriveSubSeeds(seed);
  const structure = createSampler(createSeededRandom(subSeeds.structure));
  const facade = createSampler(createSeededRandom(subSeeds.facade));
  const props = createSampler(createSeededRandom(subSeeds.props));
  const width = structure.sampleRange(6, 20, 0.5);
  const depth = structure.sampleRange(5, 10, 0.5);
  return {
    ...parameters,
    floors: structure.chance(0.35) ? 2 : 1,
    width,
    depth,
    floorHeight: structure.sampleRange(2.8, 3.6, 0.1),
    foundationHeight: structure.sampleRange(0.2, 0.5, 0.05),
    roofType: structure.choose(['flat', 'shed'] as const),
    roofHeight: structure.sampleRange(0.4, 1.2, 0.1),
    roofOverhang: structure.sampleRange(0.15, 0.5, 0.05),
    hasChimney: false,
    hasAirConditioningUnits: structure.chance(0.6),
    hasSolarPanels: false,
    hasRoofGarden: false,
    windowType: 'panoramic',
    windowWidth: facade.sampleRange(1.6, 2.6, 0.1),
    windowHeight: facade.sampleRange(1.3, 1.9, 0.1),
    windowColumns: facade.sampleRange(2, 4),
    hasFlowerBoxes: facade.chance(0.4),
    windowGlow: true,
    hasCurtains: false,
    doorType: 'commercial',
    doorPosition: 'center',
    doorWidth: facade.sampleRange(1.8, 2.8, 0.1),
    doorHeight: 2.2,
    hasAwning: true,
    hasSteps: true,
    balconyType: 'none',
    showBase: true,
    showFoliage: props.chance(0.7),
    basePadding: props.sampleRange(2.2, 3.6, 0.2),
    wallTexture: props.choose(['brick', 'stucco', 'wood'] as const),
    colors: { ...props.choose<(typeof palettes)[number]>(palettes).colors },
    architecture: {
      ...parameters.architecture,
      hasCommercialGroundFloor: true,
      hasDetailedFacade: true,
      hasNeonSign: true,
      signText: isValidSignText(parameters.architecture?.signText) ? parameters.architecture!.signText! : 'CAFE',
      signStyle: 'neon',
      signPlacement: 'facade',
      facadeWear: 'light',
      artisticProfile: 'warm',
    },
    cafe: normalizeCafe({
      outdoorSeating: props.chance(0.85),
      umbrellas: props.chance(0.7),
      tables: props.sampleRange(2, 8),
    }),
  };
}

export function randomizeTavernBuilding(parameters: BuildingParameters, seed: number): BuildingParameters {
  const subSeeds = deriveSubSeeds(seed);
  const structure = createSampler(createSeededRandom(subSeeds.structure));
  const facade = createSampler(createSeededRandom(subSeeds.facade));
  const props = createSampler(createSeededRandom(subSeeds.props));
  const tavern = randomizeTavern(normalizeTavern(parameters.tavern), createSeededRandom(subSeeds.props));
  const floors = tavern.variant === 'harbor' ? 3 : 2;
  const roofType = tavern.variant === 'harbor' ? 'gambrel' : tavern.variant === 'forest' ? 'hip' : 'gable';
  const cantilever = tavern.variant === 'harbor' ? 'deep' : tavern.variant === 'village' ? 'short' : 'none';
  const preservedSignText = isValidSignText(parameters.architecture?.signText)
    ? parameters.architecture!.signText!
    : '';
  return {
    ...parameters,
    floors,
    width: structure.sampleRange(8.2, 12.2, 0.2),
    depth: structure.sampleRange(6.2, 8.8, 0.2),
    floorHeight: structure.sampleRange(2.7, 3.2, 0.05),
    foundationHeight: structure.sampleRange(0.35, 0.65, 0.05),
    hasFloorTrim: true,
    hasCornerPillars: true,
    hasArchitecturalDetails: true,
    topSetback: false,
    roofType,
    roofHeight: structure.sampleRange(2.2, 3.4, 0.1),
    roofOverhang: structure.sampleRange(0.45, 0.85, 0.05),
    hasChimney: structure.chance(0.85),
    windowType: facade.choose(['grid', 'arch'] as const),
    windowWidth: facade.sampleRange(0.95, 1.3, 0.05),
    windowHeight: facade.sampleRange(1.05, 1.35, 0.05),
    windowColumns: facade.sampleRange(2, 4),
    hasFlowerBoxes: facade.chance(0.75),
    windowGlow: true,
    doorType: facade.choose(['arch', 'pointed', 'double'] as const),
    doorPosition: 'center',
    doorWidth: facade.sampleRange(1.35, 1.75, 0.05),
    doorHeight: 2.15,
    balconyType: tavern.variant === 'forest' ? 'wrap' : 'front',
    railingType: 'wood',
    balconyDepth: structure.sampleRange(0.9, 1.3, 0.05),
    showBase: true,
    showFoliage: props.chance(0.8),
    basePadding: props.sampleRange(3.0, 4.2, 0.2),
    wallTexture: tavern.variant === 'forest' ? 'wood' : 'stucco',
    colors: { ...props.choose<(typeof palettes)[number]>(palettes).colors },
    architecture: {
      ...parameters.architecture,
      hasDetailedFacade: true,
      groundWallTexture: tavern.variant === 'forest' ? 'wood' : 'stone',
      upperWallTexture: tavern.variant === 'harbor' ? 'brick' : tavern.variant === 'forest' ? 'wood' : 'stucco',
      cantilever,
      annexSide: tavern.hasServiceWing ? structure.choose(['left', 'right'] as const) : 'none',
      annexUse: 'outbuilding',
      hasPorch: true,
      shutters: facade.choose(['open', 'closed'] as const),
      shutterStyle: 'paneled',
      hasDormers: structure.chance(0.75),
      hasNeonSign: tavern.hasHangingSign && preservedSignText.length > 0,
      signText: preservedSignText,
      signStyle: 'wood',
      signPlacement: 'hanging',
      facadeWear: 'light',
      artisticProfile: 'warm',
    },
    tavern,
  };
}

export function randomizeStudio(state: StudioState, random = Math.random): StudioState {
  return randomizeStudioFromSeed(state, Math.floor(random() * 4_294_967_296));
}
