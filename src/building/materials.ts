import type { Color, Material, Side } from 'three';
import { getArchitectureOptions, resolveWeatheringLevel } from '../model/architecture';
import type { CustomMaterialSlot } from '../model/custom-materials';
import type { BuildingParameters } from '../model/parameters';
import { applyArtisticProfile, applyArtisticProfileColor } from '../model/artistic-profiles';
import type { MaterialTextureKey } from '../model/surfaces';
import type { FacadeWear } from './facade-wear';
import { createWeatheringPlan } from './weathering';
import type { WeatheringPlan } from './weathering';

export interface MaterialOptions {
  opacity?: number;
  emissive?: number;
  side?: Side;
  textureKey?: MaterialTextureKey;
  slot?: CustomMaterialSlot;
  bumpScale?: number;
  roughness?: number;
  metalness?: number;
  isGlass?: boolean;
  flatShading?: boolean;
  hasSurfaceMaps?: boolean;
  facadeWear?: FacadeWear;
  weathering?: WeatheringPlan;
}

export type CreateMaterial = (color: Color | string | number, options?: MaterialOptions) => Material;

export function createBuildingMaterials(parameters: BuildingParameters, isNight: boolean, createMaterial: CreateMaterial) {
  const isLitInside = parameters.windowGlow || isNight;
  const architecture = getArchitectureOptions(parameters.architecture);
  const colors = applyArtisticProfile(parameters.colors, architecture.artisticProfile);
  const profileColor = (color: string) => applyArtisticProfileColor(color, architecture.artisticProfile);
  const groundTexture = architecture.groundWallTexture === 'inherit' && architecture.hasCommercialGroundFloor
    ? 'concrete'
    : architecture.groundWallTexture;
  const wallOptions = { bumpScale: 0.045, roughness: 0.84, hasSurfaceMaps: true, slot: 'wall' as const };
  const weatheringSeed = architecture.weatheringSeed;
  const doorWeathering = createWeatheringPlan(
    resolveWeatheringLevel(architecture.doorWear, architecture.facadeWear),
    architecture.facadeWearIntensity, architecture.facadeMossAmount, weatheringSeed, 'door',
  );
  const windowWeathering = createWeatheringPlan(
    resolveWeatheringLevel(architecture.windowWear, architecture.facadeWear),
    architecture.facadeWearIntensity, architecture.facadeMossAmount, weatheringSeed, 'window',
  );
  const componentWeathering = createWeatheringPlan(
    resolveWeatheringLevel(architecture.componentWear, architecture.facadeWear),
    architecture.facadeWearIntensity, architecture.facadeMossAmount, weatheringSeed, 'component',
  );
  const wallMaterials = new Map<BuildingParameters['wallTexture'], Material>();
  function createWall(texture: BuildingParameters['wallTexture']) {
    const existing = wallMaterials.get(texture);
    if (existing) return existing;
    const material = createMaterial(colors.wall, { ...wallOptions, textureKey: texture });
    wallMaterials.set(texture, material);
    return material;
  }
  function getFloorTexture(index: number) {
    const zone = index === 0 ? groundTexture : architecture.upperWallTexture;
    return architecture.floorWallTextures[index + 1] ?? (zone === 'inherit' ? parameters.wallTexture : zone);
  }
  const interiorMaterials = new Map<boolean, { interiorBack: Material; curtain: Material }>();
  function getWindowInterior(isLit = isLitInside) {
    const existing = interiorMaterials.get(isLit);
    if (existing) return existing;
    const interior = {
      interiorBack: createMaterial(profileColor(isLit ? '#ffe7a0' : '#232e3f'), { emissive: isLit ? 0.9 : 0, roughness: 0.95 }),
      curtain: createMaterial(profileColor(isLit ? '#fff5db' : '#dde3ec'), { emissive: isLit ? 0.35 : 0, roughness: 0.9 }),
    };
    interiorMaterials.set(isLit, interior);
    return interior;
  }

  return {
    wall: createWall(parameters.wallTexture),
    getFloorWall(index: number) {
      return createWall(getFloorTexture(index));
    },
    createWeatheredWall(index: number, facadeWear: FacadeWear, seed = weatheringSeed) {
      return createMaterial(colors.wall, {
        ...wallOptions,
        textureKey: getFloorTexture(index),
        facadeWear,
        weathering: createWeatheringPlan(
          architecture.facadeWear, architecture.facadeWearIntensity, architecture.facadeMossAmount, seed, 'wall',
        ),
      });
    },
    awningStripe: architecture.hasCommercialGroundFloor ? createMaterial(profileColor('#ac3447'), { roughness: 0.85 }) : undefined,
    signLetter: architecture.hasNeonSign && architecture.signStyle === 'neon'
      ? createMaterial(profileColor('#ff58a8'), { emissive: 1.15, roughness: 0.36 }) : undefined,
    accent: createMaterial(colors.accent, { textureKey: 'concrete', slot: 'accent', bumpScale: 0.03, roughness: 0.78, hasSurfaceMaps: true, weathering: componentWeathering }),
    foundation: createMaterial(colors.accent, { textureKey: parameters.chalet?.stoneFoundation ? 'stone' : 'brick', slot: 'foundation', bumpScale: 0.06, roughness: 0.88, hasSurfaceMaps: true, weathering: componentWeathering }),
    roof: createMaterial(colors.roof, { textureKey: parameters.roofType === 'flat' ? 'concrete' : 'roof', slot: 'roof', bumpScale: 0.065, roughness: 0.75, hasSurfaceMaps: true, weathering: componentWeathering }),
    frame: createMaterial(colors.frame, { textureKey: 'metal', slot: 'frame', roughness: 0.42, metalness: 0.25, hasSurfaceMaps: true, weathering: componentWeathering }),
    door: createMaterial(colors.door, { textureKey: 'wood', slot: 'door', bumpScale: 0.045, roughness: 0.65, hasSurfaceMaps: true, weathering: doorWeathering }),
    doorFrame: createMaterial(colors.frame, { textureKey: 'metal', slot: 'frame', roughness: 0.42, metalness: 0.25, hasSurfaceMaps: true, weathering: doorWeathering }),
    windowFrame: createMaterial(colors.frame, { textureKey: 'metal', slot: 'frame', roughness: 0.42, metalness: 0.25, hasSurfaceMaps: true, weathering: windowWeathering }),
    windowSill: createMaterial(colors.accent, { textureKey: 'concrete', slot: 'accent', bumpScale: 0.03, roughness: 0.78, hasSurfaceMaps: true, weathering: windowWeathering }),
    woodAccent: createMaterial(profileColor('#b87338'), { textureKey: 'wood', slot: 'woodAccent', bumpScale: 0.04, roughness: 0.7, hasSurfaceMaps: true, weathering: componentWeathering }),

    glass: createMaterial(colors.glass, { isGlass: true, opacity: parameters.glassOpacity }),
    balconyGlass: createMaterial(colors.glass, { isGlass: true, opacity: Math.min(0.45, parameters.glassOpacity * 0.85) }),

    ...getWindowInterior(),
    getWindowInterior,
    warmBulb: createMaterial(
      profileColor(isNight ? '#fde047' : '#f8fafc'),
      { emissive: isNight ? 1.2 : 0.0, roughness: 0.25 }
    ),
    metal: createMaterial(profileColor('#94a3b8'), { textureKey: 'metal', roughness: 0.3, metalness: 0.72, hasSurfaceMaps: true }),
    darkMetal: createMaterial(profileColor('#334155'), { textureKey: 'metal', roughness: 0.35, metalness: 0.55, hasSurfaceMaps: true }),
    equipmentMetal: createMaterial(profileColor('#94a3b8'), { textureKey: 'metal', roughness: 0.34, metalness: 0.82, hasSurfaceMaps: true, weathering: componentWeathering }),
    roofDeck: createMaterial(profileColor('#334155'), { textureKey: 'concrete', bumpScale: 0.035, roughness: 0.86, hasSurfaceMaps: true, weathering: componentWeathering }),
    dark: createMaterial(profileColor('#1e293b'), { textureKey: 'concrete', bumpScale: 0.02, roughness: 0.88 }),
    white: createMaterial(profileColor('#f8fafc'), { roughness: 0.6 }),
    grass: createMaterial(profileColor('#6fc26b'), { textureKey: 'grass', slot: 'grass', bumpScale: 0.04, roughness: 0.92, hasSurfaceMaps: true }),
    soil: createMaterial(profileColor('#7c4a26'), { textureKey: 'soil', bumpScale: 0.06, roughness: 0.95, hasSurfaceMaps: true }),
    pavement: createMaterial(profileColor('#cfd6df'), { textureKey: 'pavement', slot: 'pavement', bumpScale: 0.04, roughness: 0.82, hasSurfaceMaps: true }),
    lightFoliage: createMaterial(profileColor('#34a853'), { textureKey: 'foliage', bumpScale: 0.03, roughness: 0.85 }),
    darkFoliage: createMaterial(profileColor('#23863d'), { textureKey: 'foliage', bumpScale: 0.03, roughness: 0.88 }),
    brightFoliage: createMaterial(profileColor('#52c468'), { textureKey: 'foliage', bumpScale: 0.03, roughness: 0.82 }),
    trunk: createMaterial(profileColor('#6d4428'), { textureKey: 'wood', bumpScale: 0.06, roughness: 0.9, hasSurfaceMaps: true }),
    pinkFlower: createMaterial(profileColor('#fb7185'), { roughness: 0.6 }),
    yellowFlower: createMaterial(profileColor('#fbbf24'), { roughness: 0.6 }),
    solar: createMaterial(profileColor('#2563eb'), { textureKey: 'solar', bumpScale: 0.02, roughness: 0.22, metalness: 0.45, hasSurfaceMaps: true }),
  };
}

export type BuildingMaterials = ReturnType<typeof createBuildingMaterials>;
