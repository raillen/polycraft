import type { AssetColors, BuildingParameters } from './parameters';
import { mushroomDefaults } from './mushroom-house';

export const palettes = [
  {
    name: 'Nórdico Atual',
    colors: { wall: '#f3f1ec', accent: '#cbd5e1', roof: '#334155', frame: '#1e293b', door: '#c26d27', glass: '#7dd3fc' }
  },
  {
    name: 'Pastel Cartoon',
    colors: { wall: '#fdf2d6', accent: '#f5d89a', roof: '#e8682c', frame: '#ffffff', door: '#0284c7', glass: '#93c5fd' }
  },
  {
    name: 'Urbano Moderno',
    colors: { wall: '#e2e8f0', accent: '#64748b', roof: '#1e293b', frame: '#0f172a', door: '#9a5b32', glass: '#38bdf8' }
  },
  {
    name: 'Terracota Sul',
    colors: { wall: '#faeadb', accent: '#e5b892', roof: '#b8431b', frame: '#5c2814', door: '#0f766e', glass: '#67e8f9' }
  },
  {
    name: 'Menta & Coral',
    colors: { wall: '#e8f7f1', accent: '#a7dfd0', roof: '#e65c73', frame: '#2c3a4b', door: '#e14b64', glass: '#60a5fa' }
  },
  {
    name: 'Concreto & Madeira',
    colors: { wall: '#d6d3ce', accent: '#a8a29e', roof: '#3f3a36', frame: '#262320', door: '#b45309', glass: '#93c5fd' }
  }
] as const satisfies readonly { name: string; colors: AssetColors }[];

const modernHouse = {
  floors: 2,
  width: 6.4,
  depth: 5.2,
  floorHeight: 2.4,
  foundationHeight: 0.45,
  hasFloorTrim: true,
  hasCornerPillars: false,
  hasLouvers: true,
  hasArchitecturalDetails: true,
  topSetback: true,
  roofType: 'flat',
  roofHeight: 0.5,
  roofOverhang: 0.25,
  hasChimney: false,
  hasAirConditioningUnits: true,
  hasSolarPanels: true,
  hasRoofGarden: true,
  windowType: 'panoramic',
  windowWidth: 1.5,
  windowHeight: 1.25,
  windowColumns: 3,
  windowFrame: 0.08,
  hasFlowerBoxes: false,
  windowGlow: false,
  hasCurtains: true,
  doorType: 'modern',
  doorPosition: 'left',
  doorWidth: 1.25,
  doorHeight: 1.95,
  hasAwning: true,
  hasSteps: true,
  balconyType: 'front',
  railingType: 'glass',
  balconyDepth: 1.15,
  showBase: true,
  showFoliage: true,
  basePadding: 2.4,
  wallTexture: 'stucco',
  textureStrength: 0.85,
  glassOpacity: 0.42,
  colors: { ...palettes[0].colors }
} satisfies BuildingParameters;

const minimalLoft = {
  floors: 1,
  width: 6.0,
  depth: 4.8,
  floorHeight: 2.9,
  foundationHeight: 0.5,
  hasFloorTrim: false,
  hasCornerPillars: false,
  hasLouvers: true,
  hasArchitecturalDetails: true,
  topSetback: false,
  roofType: 'shed',
  roofHeight: 1.3,
  roofOverhang: 0.45,
  hasChimney: true,
  hasAirConditioningUnits: false,
  hasSolarPanels: true,
  hasRoofGarden: false,
  windowType: 'arch',
  windowWidth: 1.3,
  windowHeight: 1.6,
  windowColumns: 3,
  windowFrame: 0.09,
  hasFlowerBoxes: true,
  windowGlow: false,
  hasCurtains: true,
  doorType: 'double',
  doorPosition: 'right',
  doorWidth: 1.6,
  doorHeight: 2.1,
  hasAwning: false,
  hasSteps: true,
  balconyType: 'front',
  railingType: 'solid',
  balconyDepth: 1.2,
  showBase: true,
  showFoliage: true,
  basePadding: 2.5,
  wallTexture: 'wood',
  textureStrength: 0.85,
  glassOpacity: 0.4,
  colors: { ...palettes[5].colors }
} satisfies BuildingParameters;

export const presets = {
  modernHouse,
  cartoonTownhouse: {
    floors: 2,
    width: 5.8,
    depth: 5.0,
    floorHeight: 2.3,
    foundationHeight: 0.5,
    hasFloorTrim: true,
    hasCornerPillars: true,
    hasLouvers: false,
    hasArchitecturalDetails: true,
    topSetback: false,
    roofType: 'gable',
    roofHeight: 1.7,
    roofOverhang: 0.4,
    hasChimney: true,
    hasAirConditioningUnits: false,
    hasSolarPanels: false,
    hasRoofGarden: false,
    windowType: 'grid',
    windowWidth: 1.1,
    windowHeight: 1.15,
    windowColumns: 3,
    windowFrame: 0.1,
    hasFlowerBoxes: true,
    windowGlow: false,
    hasCurtains: true,
    doorType: 'cartoon',
    doorPosition: 'center',
    doorWidth: 1.2,
    doorHeight: 1.9,
    hasAwning: true,
    hasSteps: true,
    balconyType: 'front',
    railingType: 'bars',
    balconyDepth: 1.0,
    showBase: true,
    showFoliage: true,
    basePadding: 2.4,
    wallTexture: 'brick',
    textureStrength: 0.9,
    glassOpacity: 0.42,
    colors: { ...palettes[1].colors }
  },
  urbanBuilding: {
    floors: 6,
    width: 7.4,
    depth: 6.2,
    floorHeight: 2.2,
    foundationHeight: 0.35,
    hasFloorTrim: true,
    hasCornerPillars: true,
    hasLouvers: true,
    hasArchitecturalDetails: true,
    topSetback: true,
    roofType: 'flat',
    roofHeight: 0.5,
    roofOverhang: 0.15,
    hasChimney: false,
    hasAirConditioningUnits: true,
    hasSolarPanels: true,
    hasRoofGarden: false,
    windowType: 'modern',
    windowWidth: 1.25,
    windowHeight: 1.2,
    windowColumns: 4,
    windowFrame: 0.08,
    hasFlowerBoxes: false,
    windowGlow: true,
    hasCurtains: true,
    doorType: 'commercial',
    doorPosition: 'center',
    doorWidth: 2.1,
    doorHeight: 2.0,
    hasAwning: true,
    hasSteps: true,
    balconyType: 'wrap',
    railingType: 'glass',
    balconyDepth: 1.05,
    showBase: true,
    showFoliage: true,
    basePadding: 2.2,
    wallTexture: 'concrete',
    textureStrength: 0.85,
    glassOpacity: 0.45,
    colors: { ...palettes[2].colors }
  },
  minimalLoft,
  terraceHouse: {
    ...modernHouse,
    width: 7.8,
    depth: 6.4,
    floorHeight: 2.6,
    foundationHeight: 0.35,
    topSetback: false,
    roofHeight: 0.4,
    roofOverhang: 0.3,
    hasAirConditioningUnits: false,
    hasLouvers: false,
    windowColumns: 2,
    windowWidth: 1.8,
    hasAwning: false,
    balconyDepth: 1.4,
    glassOpacity: 0.38,
    basePadding: 2.2,
    colors: { wall: '#eddfcc', accent: '#a59987', roof: '#374342', frame: '#263938', door: '#995c33', glass: '#93c2bd' },
    architecture: {
      cantilever: 'short',
      groundWallTexture: 'brick',
      hasDetailedFacade: true,
      hasBayWindows: true,
      hasCornerWindows: true,
      balconyDoors: 'open',
      pergola: 'terrace',
    },
  },
  mushroomHouse: {
    ...minimalLoft,
    floors: 1,
    width: 4.1,
    depth: 4.1,
    floorHeight: 3.35,
    foundationHeight: 0.22,
    hasChimney: false,
    hasSolarPanels: false,
    hasAwning: false,
    hasFlowerBoxes: false,
    hasArchitecturalDetails: false,
    balconyType: 'none',
    wallTexture: 'stucco',
    basePadding: 2.4,
    textureStrength: 0.9,
    showBase: false,
    showFoliage: false,
    colors: { wall: '#f0dfbb', accent: '#9b8262', roof: '#a64230', frame: '#5c3828', door: '#9b572e', glass: '#a9d8cf' },
    mushroom: { ...mushroomDefaults },
  },
} satisfies Record<string, BuildingParameters>;

export type PresetName = keyof typeof presets;

export function isPresetName(value: string | undefined): value is PresetName {
  return value !== undefined && Object.hasOwn(presets, value);
}

export function copyPreset(presetName: PresetName): BuildingParameters {
  const preset: BuildingParameters = presets[presetName];
  const { architecture, windowLayout, facadeWindowOptions, balconySides } = preset;
  const parameters = { ...preset, colors: { ...preset.colors } };
  if (architecture) {
    parameters.architecture = { ...architecture };
    if (architecture.floorWallTextures) parameters.architecture.floorWallTextures = { ...architecture.floorWallTextures };
  }
  if (windowLayout) parameters.windowLayout = { ...windowLayout, counts: { ...windowLayout.counts } };
  if (facadeWindowOptions) parameters.facadeWindowOptions = structuredClone(facadeWindowOptions);
  if (balconySides) parameters.balconySides = [...balconySides];
  if (preset.mushroom) parameters.mushroom = structuredClone(preset.mushroom);
  return parameters;
}
