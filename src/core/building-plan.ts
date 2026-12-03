import type { FoundationShape } from '../model/architecture';
import type { FamilyId, InteriorMode } from '../model/recipe-v2';

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];

export interface AxisAlignedBounds {
  readonly min: Vec3;
  readonly max: Vec3;
  readonly size: Vec3;
}

export interface PolygonLoop2D {
  readonly points: readonly Vec2[];
}

export interface SurfaceGeometryDescriptor {
  readonly kind: 'planar-polygon' | 'curved-loft' | 'hex-prism-face' | 'pitched-roof-plane';
  readonly origin: Vec3;
  readonly normal: Vec3;
  readonly tangentU?: Vec3;
  readonly tangentV?: Vec3;
  readonly width?: number;
  readonly height?: number;
  readonly outerLoop?: PolygonLoop2D;
  readonly curvatureParams?: Readonly<Record<string, number>>;
}

export type SurfaceRole =
  | 'facade'
  | 'roof'
  | 'foundation'
  | 'floor-slab'
  | 'hex-front'
  | 'hex-back'
  | 'hex-shell'
  | 'hex-roof'
  | 'organic-stem'
  | 'organic-cap'
  | 'organic-gills';

export interface SurfaceDefinition {
  readonly id: string;
  readonly volumeId: string;
  readonly floorIndex: number | null;
  readonly role: SurfaceRole;
  readonly side?: 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'radial';
  readonly materialSlot: string;
  readonly geometry: SurfaceGeometryDescriptor;
  readonly openingIds: readonly string[];
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export interface MassVolume {
  readonly id: string;
  readonly role: 'main' | 'wing' | 'annex' | 'stem' | 'cap' | 'cell';
  readonly bounds: AxisAlignedBounds;
  readonly footprint?: PolygonLoop2D;
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export interface FloorPlan {
  readonly id: string;
  readonly volumeId: string;
  readonly floorIndex: number;
  readonly elevationY: number;
  readonly height: number;
  readonly areaSqm: number;
  readonly wallTexture: string;
}

export interface SpacePlan {
  readonly id: string;
  readonly floorId: string;
  readonly usage: 'living' | 'bedroom' | 'dining' | 'office' | 'commercial' | 'storage' | 'mezzanine' | 'terrace' | 'generic';
  readonly bounds: AxisAlignedBounds;
  readonly interiorMode: InteriorMode;
}

export interface OpeningReservation {
  readonly id: string;
  readonly surfaceId: string;
  readonly kind: 'door' | 'window' | 'balcony-door' | 'loft-door' | 'hex-portal';
  readonly center: Vec3;
  readonly width: number;
  readonly height: number;
  readonly rigidMount?: boolean;
}

export interface ComponentInstance {
  readonly id: string;
  readonly componentType: string;
  readonly hostSurfaceId: string | null;
  readonly anchor: Vec3;
  readonly rigidMount: boolean;
  readonly parameters: Readonly<Record<string, string | number | boolean>>;
}

export interface ConnectorDefinition {
  readonly id: string;
  readonly kind: 'entrance' | 'balcony-access' | 'annex-junction' | 'cell-passage' | 'vertical-stair';
  readonly fromId: string;
  readonly toId: string;
  readonly anchor: Vec3;
  readonly clearWidth: number;
  readonly clearHeight: number;
}

export interface SpatialReservation {
  readonly id: string;
  readonly ownerId: string;
  readonly purpose: 'access-corridor' | 'door-swing' | 'window-clearance' | 'balcony-deck' | 'silo-pad' | 'exterior-seating';
  readonly bounds: AxisAlignedBounds;
}

export interface SupportEdge {
  readonly supportedId: string;
  readonly supporterId: string;
  readonly contactKind: 'ground' | 'slab' | 'wall-mount' | 'roof-mount' | 'cell-edge';
}

export interface CirculationEdge {
  readonly fromSpaceId: string;
  readonly toSpaceId: string;
  readonly viaConnectorId: string;
  readonly kind: 'entry' | 'horizontal' | 'vertical';
}

export interface BuildingPlan {
  readonly planVersion: 1;
  readonly familyId: FamilyId;
  readonly archetypeId: string;
  readonly seed: number | null;
  readonly interiorMode: InteriorMode;
  readonly footprintShape: FoundationShape | 'radial' | 'hexagonal-grid';
  readonly volumes: readonly MassVolume[];
  readonly floors: readonly FloorPlan[];
  readonly spaces: readonly SpacePlan[];
  readonly surfaces: readonly SurfaceDefinition[];
  readonly openings: readonly OpeningReservation[];
  readonly components: readonly ComponentInstance[];
  readonly connectors: readonly ConnectorDefinition[];
  readonly reservations: readonly SpatialReservation[];
  readonly supports: readonly SupportEdge[];
  readonly circulation: readonly CirculationEdge[];
  readonly bounds: AxisAlignedBounds;
}
