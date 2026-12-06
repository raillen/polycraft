import type { ArchitectureOptions } from './architecture';
import type { BarnParameters } from './barn';
import type { CafeParameters } from './cafe';
import type { ChaletParameters } from './chalet';
import type { CustomMaterialOverrides } from './custom-materials';
import type { FacadeWindowOverrides } from './facade-window-options';
import type { HiveParameters } from './hive';
import type { MushroomHouseParameters } from './mushroom-house';
import type { TavernParameters } from './tavern';
import type { FacadeSide, WindowLayout } from './window-layout';

export const optionValues = {
  roofType: ['flat', 'gable', 'gambrel', 'hip', 'shed', 'chamferedHip', 'hipL', 'hipT', 'hipU', 'aFrame'],
  windowType: ['modern', 'panoramic', 'grid', 'arch', 'round', 'casement', 'sash', 'industrial'],
  balconyType: ['none', 'front', 'side', 'wrap'],
  railingType: ['glass', 'solid', 'bars', 'wood', 'ornate', 'cable'],
  wallTexture: ['stucco', 'brick', 'concrete', 'wood', 'stone'],
  doorType: ['modern', 'double', 'cartoon', 'commercial', 'arch', 'pointed', 'french', 'paneled', 'dutch', 'industrial'],
  doorPosition: ['left', 'center', 'right'],
} as const;

export type AssetColors = Record<'wall' | 'accent' | 'roof' | 'frame' | 'door' | 'glass', string>;

export interface BuildingParameters {
  floors: number;
  width: number;
  depth: number;
  floorHeight: number;
  foundationHeight: number;
  hasFloorTrim: boolean;
  hasCornerPillars: boolean;
  hasLouvers: boolean;
  hasArchitecturalDetails: boolean;
  topSetback: boolean;
  roofType: (typeof optionValues.roofType)[number];
  roofHeight: number;
  roofOverhang: number;
  hasChimney: boolean;
  hasAirConditioningUnits: boolean;
  hasSolarPanels: boolean;
  hasRoofGarden: boolean;
  windowType: (typeof optionValues.windowType)[number];
  windowWidth: number;
  windowHeight: number;
  windowColumns: number;
  windowLayout?: WindowLayout;
  facadeWindowOptions?: FacadeWindowOverrides;
  windowFrame: number;
  hasFlowerBoxes: boolean;
  windowGlow: boolean;
  hasCurtains: boolean;
  doorType: (typeof optionValues.doorType)[number];
  doorPosition: (typeof optionValues.doorPosition)[number];
  doorWidth: number;
  doorHeight: number;
  hasAwning: boolean;
  hasSteps: boolean;
  balconyType: (typeof optionValues.balconyType)[number];
  balconySides?: readonly FacadeSide[];
  railingType: (typeof optionValues.railingType)[number];
  balconyDepth: number;
  showBase: boolean;
  showFoliage: boolean;
  basePadding: number;
  wallTexture: (typeof optionValues.wallTexture)[number];
  textureStrength: number;
  glassOpacity: number;
  colors: AssetColors;
  seed?: number;
  customMaterials?: CustomMaterialOverrides;
  architecture?: Partial<ArchitectureOptions>;
  mushroom?: MushroomHouseParameters;
  chalet?: ChaletParameters;
  cafe?: CafeParameters;
  barn?: BarnParameters;
  hive?: HiveParameters;
  tavern?: TavernParameters;
}
