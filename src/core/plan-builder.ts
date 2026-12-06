import {
  axialToWorld,
  cellKey,
  hiveCellSet,
  hiveGroundOffset,
  hiveInradius,
  hiveNeighborInSet,
  planHiveCells,
  selectHiveEntry,
  selectHiveFacades,
} from '../building/hive-layout';
import { getArchitectureOptions, resolveHouseShape } from '../model/architecture';
import { hiveDefaults, normalizeHive } from '../model/hive';
import { mushroomDefaults, normalizeMushroom } from '../model/mushroom-house';
import type { BuildingParameters } from '../model/parameters';
import { detectSpecializedFamilies } from '../model/recipe-migration';
import type { FamilyId, InteriorMode } from '../model/recipe-v2';
import type {
  AxisAlignedBounds,
  BuildingPlan,
  CirculationEdge,
  ComponentInstance,
  ConnectorDefinition,
  FloorPlan,
  MassVolume,
  OpeningReservation,
  PolygonLoop2D,
  SpacePlan,
  SpatialReservation,
  SupportEdge,
  SurfaceDefinition,
  Vec2,
  Vec3,
} from './building-plan';
import { resolveCurrentArchetypeId } from './registries';

function roundNumber(value: number): number {
  const rounded = Number(value.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function makeBounds(min: Vec3, max: Vec3): AxisAlignedBounds {
  return {
    min: [roundNumber(min[0]), roundNumber(min[1]), roundNumber(min[2])],
    max: [roundNumber(max[0]), roundNumber(max[1]), roundNumber(max[2])],
    size: [
      roundNumber(Math.max(0, max[0] - min[0])),
      roundNumber(Math.max(0, max[1] - min[1])),
      roundNumber(Math.max(0, max[2] - min[2])),
    ],
  };
}

function rectLoop(minX: number, maxX: number, minZ: number, maxZ: number): PolygonLoop2D {
  const pts: Vec2[] = [
    [roundNumber(minX), roundNumber(minZ)],
    [roundNumber(maxX), roundNumber(minZ)],
    [roundNumber(maxX), roundNumber(maxZ)],
    [roundNumber(minX), roundNumber(maxZ)],
  ];
  return { points: pts };
}

function unionBounds(boxes: readonly AxisAlignedBounds[]): AxisAlignedBounds {
  if (boxes.length === 0) return makeBounds([0, 0, 0], [0, 0, 0]);
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const box of boxes) {
    minX = Math.min(minX, box.min[0]);
    minY = Math.min(minY, box.min[1]);
    minZ = Math.min(minZ, box.min[2]);
    maxX = Math.max(maxX, box.max[0]);
    maxY = Math.max(maxY, box.max[1]);
    maxZ = Math.max(maxZ, box.max[2]);
  }
  return makeBounds([minX, minY, minZ], [maxX, maxY, maxZ]);
}

function resolveFamilyIdForPlan(parameters: BuildingParameters, explicitFamilyId?: FamilyId): FamilyId {
  if (explicitFamilyId) return explicitFamilyId;
  const specialized = detectSpecializedFamilies(parameters);
  return specialized[0] ?? 'rectangularBuilding';
}

export function resolveFloorWallTexture(parameters: BuildingParameters, floorNumber: number): string {
  const arch = getArchitectureOptions(parameters.architecture);
  const perFloor = arch.floorWallTextures[floorNumber];
  if (perFloor) return perFloor;
  if (floorNumber === 1 && arch.groundWallTexture !== 'inherit') return arch.groundWallTexture;
  if (floorNumber > 1 && arch.upperWallTexture !== 'inherit') return arch.upperWallTexture;
  return parameters.wallTexture;
}

function buildRectangularPlan(
  familyId: FamilyId,
  parameters: BuildingParameters,
  interiorMode: InteriorMode,
): BuildingPlan {
  const arch = getArchitectureOptions(parameters.architecture);
  const footprintShape = resolveHouseShape(parameters);
  const archetypeId = resolveCurrentArchetypeId(familyId, parameters);

  const halfW = parameters.width / 2;
  const halfD = parameters.depth / 2;
  const totalWallHeight = parameters.floors * parameters.floorHeight;
  const roofTopY = parameters.foundationHeight + totalWallHeight + parameters.roofHeight;

  const volumes: MassVolume[] = [];
  const floors: FloorPlan[] = [];
  const spaces: SpacePlan[] = [];
  const surfaces: SurfaceDefinition[] = [];
  const openings: OpeningReservation[] = [];
  const components: ComponentInstance[] = [];
  const connectors: ConnectorDefinition[] = [];
  const reservations: SpatialReservation[] = [];
  const supports: SupportEdge[] = [];
  const circulation: CirculationEdge[] = [];

  const mainBounds = makeBounds(
    [-halfW, 0, -halfD],
    [halfW, roofTopY, halfD],
  );
  volumes.push({
    id: 'volume/main',
    role: 'main',
    bounds: mainBounds,
    footprint: rectLoop(-halfW, halfW, -halfD, halfD),
    metadata: {
      footprintShape,
      floors: parameters.floors,
      roofType: parameters.roofType,
    },
  });

  // Foundation surface & ground support edge.
  surfaces.push({
    id: 'volume/main/foundation',
    volumeId: 'volume/main',
    floorIndex: null,
    role: 'foundation',
    side: 'bottom',
    materialSlot: 'accent',
    geometry: {
      kind: 'planar-polygon',
      origin: [0, 0, 0],
      normal: [0, 1, 0],
      width: roundNumber(parameters.width),
      height: roundNumber(parameters.depth),
      outerLoop: rectLoop(-halfW, halfW, -halfD, halfD),
    },
    openingIds: [],
  });
  supports.push({
    supportedId: 'volume/main/foundation',
    supporterId: 'ground',
    contactKind: 'ground',
  });

  // L / T / U synchronized wing volumes.
  if (footprintShape === 'lShape' || footprintShape === 'tShape' || footprintShape === 'uShape') {
    const wingDepth = roundNumber(parameters.depth * 0.52);
    const wingWidth = roundNumber(parameters.width * 0.44);
    const addWing = (wingId: string, minX: number, maxX: number, minZ: number, maxZ: number) => {
      const wingBounds = makeBounds([minX, 0, minZ], [maxX, roofTopY, maxZ]);
      volumes.push({
        id: wingId,
        role: 'wing',
        bounds: wingBounds,
        footprint: rectLoop(minX, maxX, minZ, maxZ),
        metadata: { footprintShape },
      });
      supports.push({ supportedId: wingId, supporterId: 'ground', contactKind: 'ground' });
      surfaces.push({
        id: `${wingId}/facade/front`,
        volumeId: wingId,
        floorIndex: 0,
        role: 'facade',
        side: 'front',
        materialSlot: 'wall',
        geometry: {
          kind: 'planar-polygon',
          origin: [roundNumber((minX + maxX) / 2), roundNumber(parameters.foundationHeight + totalWallHeight / 2), roundNumber(maxZ)],
          normal: [0, 0, 1],
          width: roundNumber(maxX - minX),
          height: roundNumber(totalWallHeight),
        },
        openingIds: [],
      });
    };

    if (footprintShape === 'lShape') {
      addWing('volume/wing/right', halfW - wingWidth, halfW, halfD, halfD + wingDepth);
    } else if (footprintShape === 'tShape') {
      addWing('volume/wing/center', -wingWidth / 2, wingWidth / 2, halfD, halfD + wingDepth);
    } else if (footprintShape === 'uShape') {
      addWing('volume/wing/left', -halfW, -halfW + wingWidth * 0.72, halfD, halfD + wingDepth);
      addWing('volume/wing/right', halfW - wingWidth * 0.72, halfW, halfD, halfD + wingDepth);
    }
  }

  // Optional annex volume.
  if (arch.annexSide !== 'none') {
    const annexWidth = roundNumber(Math.min(3.6, parameters.width * 0.45));
    const annexDepth = roundNumber(parameters.depth * 0.72);
    const annexHeight = roundNumber(parameters.foundationHeight + parameters.floorHeight);
    const minX = arch.annexSide === 'left' ? -halfW - annexWidth : halfW;
    const maxX = arch.annexSide === 'left' ? -halfW : halfW + annexWidth;
    const annexId = `volume/annex/${arch.annexSide}`;
    volumes.push({
      id: annexId,
      role: 'annex',
      bounds: makeBounds([minX, 0, -annexDepth / 2], [maxX, annexHeight, annexDepth / 2]),
      footprint: rectLoop(minX, maxX, -annexDepth / 2, annexDepth / 2),
      metadata: { annexUse: arch.annexUse, hasAnnexTerrace: arch.hasAnnexTerrace },
    });
    supports.push({ supportedId: annexId, supporterId: 'ground', contactKind: 'ground' });
    connectors.push({
      id: `connector/annex/${arch.annexSide}`,
      kind: 'annex-junction',
      fromId: 'volume/main',
      toId: annexId,
      anchor: [arch.annexSide === 'left' ? -halfW : halfW, roundNumber(parameters.foundationHeight), 0],
      clearWidth: roundNumber(Math.min(2, annexDepth * 0.4)),
      clearHeight: roundNumber(parameters.doorHeight),
    });
  }

  const facadeDescriptors: Array<{
    side: 'front' | 'back' | 'left' | 'right';
    normal: Vec3;
    span: number;
    originForY: (y: number) => Vec3;
  }> = [
    { side: 'front', normal: [0, 0, 1], span: parameters.width, originForY: (y) => [0, y, halfD] },
    { side: 'back', normal: [0, 0, -1], span: parameters.width, originForY: (y) => [0, y, -halfD] },
    { side: 'left', normal: [-1, 0, 0], span: parameters.depth, originForY: (y) => [-halfW, y, 0] },
    { side: 'right', normal: [1, 0, 0], span: parameters.depth, originForY: (y) => [halfW, y, 0] },
  ];

  // Floors, spaces, facades, and opening reservations.
  let previousSupportId = 'volume/main/foundation';
  for (let floorIndex = 0; floorIndex < parameters.floors; floorIndex++) {
    const floorNumber = floorIndex + 1;
    const elevationY = roundNumber(parameters.foundationHeight + floorIndex * parameters.floorHeight);
    const floorId = `volume/main/floor/${floorIndex}`;
    const wallTexture = resolveFloorWallTexture(parameters, floorNumber);

    floors.push({
      id: floorId,
      volumeId: 'volume/main',
      floorIndex,
      elevationY,
      height: roundNumber(parameters.floorHeight),
      areaSqm: roundNumber(parameters.width * parameters.depth),
      wallTexture,
    });
    supports.push({
      supportedId: floorId,
      supporterId: previousSupportId,
      contactKind: 'slab',
    });
    previousSupportId = floorId;

    const spaceId = `space/main/floor/${floorIndex}`;
    spaces.push({
      id: spaceId,
      floorId,
      usage:
        floorIndex === 0 && (familyId === 'cafe' || arch.hasCommercialGroundFloor)
          ? 'commercial'
          : familyId === 'barn'
            ? 'storage'
            : floorIndex === 0
              ? 'living'
              : 'bedroom',
      bounds: makeBounds(
        [-halfW, elevationY, -halfD],
        [halfW, elevationY + parameters.floorHeight, halfD],
      ),
      interiorMode,
    });

    const centerY = roundNumber(elevationY + parameters.floorHeight / 2);
    for (const facade of facadeDescriptors) {
      const surfaceId = `${floorId}/facade/${facade.side}`;
      const openingIds: string[] = [];

      // Entrance door on ground floor front facade.
      if (floorIndex === 0 && facade.side === 'front') {
        const doorOffsetX =
          parameters.doorPosition === 'left'
            ? -parameters.width * 0.28
            : parameters.doorPosition === 'right'
              ? parameters.width * 0.28
              : 0;
        const doorId = 'opening/door/entrance';
        openingIds.push(doorId);
        openings.push({
          id: doorId,
          surfaceId,
          kind: 'door',
          center: [roundNumber(doorOffsetX), roundNumber(elevationY + parameters.doorHeight / 2), roundNumber(halfD)],
          width: roundNumber(parameters.doorWidth),
          height: roundNumber(parameters.doorHeight),
        });
        components.push({
          id: 'component/door/entrance',
          componentType: `door:${parameters.doorType}`,
          hostSurfaceId: surfaceId,
          anchor: [roundNumber(doorOffsetX), roundNumber(elevationY), roundNumber(halfD)],
          rigidMount: true,
          parameters: {
            doorType: parameters.doorType,
            width: roundNumber(parameters.doorWidth),
            height: roundNumber(parameters.doorHeight),
            openState: arch.entranceOpenState,
          },
        });
        connectors.push({
          id: 'connector/entrance/ground',
          kind: 'entrance',
          fromId: 'exterior/ground',
          toId: spaceId,
          anchor: [roundNumber(doorOffsetX), roundNumber(elevationY), roundNumber(halfD)],
          clearWidth: roundNumber(parameters.doorWidth),
          clearHeight: roundNumber(parameters.doorHeight),
        });
        circulation.push({
          fromSpaceId: 'exterior/ground',
          toSpaceId: spaceId,
          viaConnectorId: 'connector/entrance/ground',
          kind: 'entry',
        });
        reservations.push({
          id: 'reservation/entrance/access-corridor',
          ownerId: doorId,
          purpose: 'access-corridor',
          bounds: makeBounds(
            [doorOffsetX - parameters.doorWidth * 0.65, 0, halfD],
            [doorOffsetX + parameters.doorWidth * 0.65, elevationY + parameters.doorHeight + 0.3, halfD + 1.6],
          ),
        });
      }

      const columnsForFacade = parameters.windowLayout?.counts[facade.side] ?? parameters.windowColumns;
      for (let col = 0; col < columnsForFacade; col++) {
        const ratio = columnsForFacade === 1 ? 0.5 : (col + 0.5) / columnsForFacade;
        const offsetAlong = (ratio - 0.5) * (facade.span - 0.8);
        const openingId = `opening/window/${facade.side}/f${floorIndex}/c${col}`;
        const center: Vec3 =
          facade.side === 'front'
            ? [roundNumber(offsetAlong), centerY, roundNumber(halfD)]
            : facade.side === 'back'
              ? [roundNumber(offsetAlong), centerY, roundNumber(-halfD)]
              : facade.side === 'left'
                ? [roundNumber(-halfW), centerY, roundNumber(offsetAlong)]
                : [roundNumber(halfW), centerY, roundNumber(offsetAlong)];
        openingIds.push(openingId);
        openings.push({
          id: openingId,
          surfaceId,
          kind: 'window',
          center,
          width: roundNumber(parameters.windowWidth),
          height: roundNumber(parameters.windowHeight),
        });
      }

      surfaces.push({
        id: surfaceId,
        volumeId: 'volume/main',
        floorIndex,
        role: 'facade',
        side: facade.side,
        materialSlot: 'wall',
        geometry: {
          kind: 'planar-polygon',
          origin: facade.originForY(centerY),
          normal: facade.normal,
          width: roundNumber(facade.span),
          height: roundNumber(parameters.floorHeight),
        },
        openingIds,
        metadata: {
          wallTexture,
          detailedFacade: arch.hasDetailedFacade,
        },
      });
    }
  }

  // Roof surface & support edge.
  const roofElevationY = roundNumber(parameters.foundationHeight + totalWallHeight);
  surfaces.push({
    id: 'volume/main/roof',
    volumeId: 'volume/main',
    floorIndex: null,
    role: 'roof',
    side: 'top',
    materialSlot: 'roof',
    geometry: {
      kind: parameters.roofType === 'flat' ? 'planar-polygon' : 'pitched-roof-plane',
      origin: [0, roofElevationY, 0],
      normal: [0, 1, 0],
      width: roundNumber(parameters.width + parameters.roofOverhang * 2),
      height: roundNumber(parameters.depth + parameters.roofOverhang * 2),
      outerLoop: rectLoop(
        -halfW - parameters.roofOverhang,
        halfW + parameters.roofOverhang,
        -halfD - parameters.roofOverhang,
        halfD + parameters.roofOverhang,
      ),
    },
    openingIds: [],
    metadata: {
      roofType: parameters.roofType,
      roofHeight: roundNumber(parameters.roofHeight),
      roofOverhang: roundNumber(parameters.roofOverhang),
    },
  });
  supports.push({
    supportedId: 'volume/main/roof',
    supporterId: previousSupportId,
    contactKind: 'slab',
  });

  if (parameters.hasChimney) {
    components.push({
      id: 'component/roof/chimney',
      componentType: 'roof:chimney',
      hostSurfaceId: 'volume/main/roof',
      anchor: [roundNumber(halfW * 0.45), roofElevationY, roundNumber(-halfD * 0.3)],
      rigidMount: true,
      parameters: { roofType: parameters.roofType },
    });
    supports.push({
      supportedId: 'component/roof/chimney',
      supporterId: 'volume/main/roof',
      contactKind: 'roof-mount',
    });
  }

  if (familyId === 'barn' && parameters.barn?.silo) {
    const siloX = roundNumber(halfW + 1.9);
    reservations.push({
      id: 'reservation/barn/silo',
      ownerId: 'component/barn/silo',
      purpose: 'silo-pad',
      bounds: makeBounds([siloX - 1.5, 0, -1.5], [siloX + 1.5, roofTopY, 1.5]),
    });
    components.push({
      id: 'component/barn/silo',
      componentType: 'barn:silo',
      hostSurfaceId: null,
      anchor: [siloX, 0, 0],
      rigidMount: true,
      parameters: { silo: true },
    });
    supports.push({ supportedId: 'component/barn/silo', supporterId: 'ground', contactKind: 'ground' });
  }

  if (familyId === 'cafe' && parameters.cafe?.outdoorSeating) {
    reservations.push({
      id: 'reservation/cafe/outdoor-seating',
      ownerId: 'component/cafe/seating',
      purpose: 'exterior-seating',
      bounds: makeBounds([-halfW, 0, halfD + 0.8], [halfW, 2.4, halfD + 3.4]),
    });
    components.push({
      id: 'component/cafe/seating',
      componentType: 'cafe:outdoor-seating',
      hostSurfaceId: null,
      anchor: [0, 0, roundNumber(halfD + 2.1)],
      rigidMount: true,
      parameters: {
        tables: parameters.cafe.tables,
        umbrellas: parameters.cafe.umbrellas,
      },
    });
  }

  if (familyId === 'tavern' && parameters.tavern) {
    const tavern = parameters.tavern;
    if (tavern.hasTimberFraming) {
      components.push({
        id: 'component/tavern/timber-framing',
        componentType: 'tavern:timber-framing',
        hostSurfaceId: 'volume/main/floor/0/facade/front',
        anchor: [0, roundNumber(parameters.foundationHeight), roundNumber(halfD)],
        rigidMount: true,
        parameters: { variant: tavern.variant, floors: parameters.floors },
      });
    }
    if (tavern.hasLanterns) {
      components.push({
        id: 'component/tavern/lanterns',
        componentType: 'tavern:lanterns',
        hostSurfaceId: 'volume/main/floor/0/facade/front',
        anchor: [0, roundNumber(parameters.foundationHeight + parameters.doorHeight), roundNumber(halfD + 0.35)],
        rigidMount: true,
        parameters: { count: 2 },
      });
    }
    if (tavern.hasOutdoorTables && tavern.tables > 0) {
      reservations.push({
        id: 'reservation/tavern/outdoor-seating',
        ownerId: 'component/tavern/seating',
        purpose: 'exterior-seating',
        bounds: makeBounds([-halfW, 0, halfD + 0.8], [halfW, 2.4, halfD + 3.4]),
      });
      components.push({
        id: 'component/tavern/seating',
        componentType: 'tavern:outdoor-seating',
        hostSurfaceId: null,
        anchor: [0, 0, roundNumber(halfD + 2.1)],
        rigidMount: true,
        parameters: { tables: tavern.tables, variant: tavern.variant },
      });
    }
  }

  return {
    planVersion: 1,
    familyId,
    archetypeId,
    seed: parameters.seed ?? null,
    interiorMode,
    footprintShape,
    volumes,
    floors,
    spaces,
    surfaces,
    openings,
    components,
    connectors,
    reservations,
    supports,
    circulation,
    bounds: unionBounds(volumes.map((volume) => volume.bounds)),
  };
}

function buildMushroomPlan(parameters: BuildingParameters, interiorMode: InteriorMode): BuildingPlan {
  const mushroom = normalizeMushroom({ ...mushroomDefaults, ...parameters.mushroom });
  const widthScale = mushroom.widthScale ?? 1;
  const depthScale = mushroom.depthScale ?? 1;
  const bendX = mushroom.bendX ?? 0;
  const bendZ = mushroom.bendZ ?? 0;
  const twist = mushroom.twist ?? 0;

  const stemRadiusX = roundNumber(mushroom.stemRadius * widthScale);
  const stemRadiusZ = roundNumber(mushroom.stemRadius * depthScale);
  const capRadiusX = roundNumber((mushroom.stemRadius + mushroom.capOverhang) * widthScale);
  const capRadiusZ = roundNumber((mushroom.stemRadius + mushroom.capOverhang) * depthScale);
  const totalHeight = roundNumber(mushroom.stemHeight + mushroom.capHeight);

  const stemBounds = makeBounds(
    [-stemRadiusX + Math.min(0, bendX), 0, -stemRadiusZ + Math.min(0, bendZ)],
    [stemRadiusX + Math.max(0, bendX), mushroom.stemHeight, stemRadiusZ + Math.max(0, bendZ)],
  );
  const capBounds = makeBounds(
    [-capRadiusX + bendX, mushroom.stemHeight * 0.88, -capRadiusZ + bendZ],
    [capRadiusX + bendX, totalHeight, capRadiusZ + bendZ],
  );

  const volumes: MassVolume[] = [
    {
      id: 'volume/mushroom/stem',
      role: 'stem',
      bounds: stemBounds,
      metadata: { stemRadius: mushroom.stemRadius, stemHeight: mushroom.stemHeight, bendX, bendZ, twist },
    },
    {
      id: 'volume/mushroom/cap',
      role: 'cap',
      bounds: capBounds,
      metadata: {
        capProfile: mushroom.capProfile,
        capHeight: mushroom.capHeight,
        capOverhang: mushroom.capOverhang,
        capFinish: mushroom.capFinish ?? 'natural',
      },
    },
  ];

  const floors: FloorPlan[] = [
    {
      id: 'volume/mushroom/floor/0',
      volumeId: 'volume/mushroom/stem',
      floorIndex: 0,
      elevationY: 0,
      height: roundNumber(mushroom.stemHeight),
      areaSqm: roundNumber(Math.PI * stemRadiusX * stemRadiusZ),
      wallTexture: 'stucco',
    },
  ];

  const spaces: SpacePlan[] = [
    {
      id: 'space/mushroom/main',
      floorId: 'volume/mushroom/floor/0',
      usage: 'living',
      bounds: stemBounds,
      interiorMode,
    },
  ];

  const openingIds: string[] = ['opening/mushroom/door/entrance'];
  const openings: OpeningReservation[] = [
    {
      id: 'opening/mushroom/door/entrance',
      surfaceId: 'surface/mushroom/stem/shell',
      kind: 'door',
      center: [0, roundNumber(Math.min(1.1, mushroom.stemHeight * 0.34)), stemRadiusZ],
      width: roundNumber(Math.min(1.45, mushroom.stemRadius * 0.65)),
      height: roundNumber(Math.min(2.0, mushroom.stemHeight * 0.62)),
      rigidMount: true,
    },
  ];

  const components: ComponentInstance[] = [
    {
      id: 'component/mushroom/door/entrance',
      componentType: 'mushroom:organic-door',
      hostSurfaceId: 'surface/mushroom/stem/shell',
      anchor: [0, 0, stemRadiusZ],
      rigidMount: true,
      parameters: { bendX, bendZ, twist },
    },
  ];

  for (let index = 0; index < mushroom.windowCount; index++) {
    const angle = ((index + 1) / (mushroom.windowCount + 1)) * Math.PI * 2;
    const x = roundNumber(Math.sin(angle) * stemRadiusX + bendX * 0.5);
    const z = roundNumber(Math.cos(angle) * stemRadiusZ + bendZ * 0.5);
    const y = roundNumber(mushroom.stemHeight * 0.52);
    const windowId = `opening/mushroom/window/${index}`;
    openingIds.push(windowId);
    openings.push({
      id: windowId,
      surfaceId: 'surface/mushroom/stem/shell',
      kind: 'window',
      center: [x, y, z],
      width: 0.72,
      height: 0.78,
      rigidMount: true,
    });
    components.push({
      id: `component/mushroom/window/${index}`,
      componentType: 'mushroom:radial-window',
      hostSurfaceId: 'surface/mushroom/stem/shell',
      anchor: [x, y, z],
      rigidMount: true,
      parameters: { azimuthDeg: roundNumber((angle * 180) / Math.PI) },
    });
  }

  if (mushroom.chimney) {
    components.push({
      id: 'component/mushroom/chimney',
      componentType: 'mushroom:chimney',
      hostSurfaceId: 'surface/mushroom/cap/exterior',
      anchor: [roundNumber(capRadiusX * 0.38 + bendX), roundNumber(mushroom.stemHeight + mushroom.capHeight * 0.55), roundNumber(-capRadiusZ * 0.2 + bendZ)],
      rigidMount: true,
      parameters: { capProfile: mushroom.capProfile },
    });
  }

  if (mushroom.lanterns) {
    components.push({
      id: 'component/mushroom/lanterns',
      componentType: 'mushroom:entrance-lanterns',
      hostSurfaceId: 'surface/mushroom/stem/shell',
      anchor: [0, roundNumber(mushroom.stemHeight * 0.45), stemRadiusZ],
      rigidMount: true,
      parameters: { count: 2 },
    });
  }

  const surfaces: SurfaceDefinition[] = [
    {
      id: 'surface/mushroom/stem/shell',
      volumeId: 'volume/mushroom/stem',
      floorIndex: 0,
      role: 'organic-stem',
      side: 'radial',
      materialSlot: 'wall',
      geometry: {
        kind: 'curved-loft',
        origin: [0, 0, 0],
        normal: [0, 0, 1],
        curvatureParams: {
          stemRadius: mushroom.stemRadius,
          stemHeight: mushroom.stemHeight,
          widthScale,
          depthScale,
          bendX,
          bendZ,
          twist,
        },
      },
      openingIds,
    },
    {
      id: 'surface/mushroom/cap/exterior',
      volumeId: 'volume/mushroom/cap',
      floorIndex: null,
      role: 'organic-cap',
      side: 'top',
      materialSlot: 'roof',
      geometry: {
        kind: 'curved-loft',
        origin: [roundNumber(bendX), roundNumber(mushroom.stemHeight), roundNumber(bendZ)],
        normal: [0, 1, 0],
        curvatureParams: {
          capHeight: mushroom.capHeight,
          capOverhang: mushroom.capOverhang,
          capAsymmetry: mushroom.capAsymmetry ?? 0.12,
        },
      },
      openingIds: [],
    },
    {
      id: 'surface/mushroom/cap/underside-gills',
      volumeId: 'volume/mushroom/cap',
      floorIndex: null,
      role: 'organic-gills',
      side: 'bottom',
      materialSlot: 'accent',
      geometry: {
        kind: 'curved-loft',
        origin: [roundNumber(bendX), roundNumber(mushroom.stemHeight), roundNumber(bendZ)],
        normal: [0, -1, 0],
        curvatureParams: { gillCount: mushroom.gillCount ?? 32 },
      },
      openingIds: [],
    },
  ];

  const connectors: ConnectorDefinition[] = [
    {
      id: 'connector/mushroom/entrance',
      kind: 'entrance',
      fromId: 'exterior/ground',
      toId: 'space/mushroom/main',
      anchor: [0, 0, stemRadiusZ],
      clearWidth: roundNumber(Math.min(1.45, mushroom.stemRadius * 0.65)),
      clearHeight: roundNumber(Math.min(2.0, mushroom.stemHeight * 0.62)),
    },
  ];

  const supports: SupportEdge[] = [
    { supportedId: 'volume/mushroom/stem', supporterId: 'ground', contactKind: 'ground' },
    { supportedId: 'volume/mushroom/cap', supporterId: 'volume/mushroom/stem', contactKind: 'slab' },
  ];
  if (mushroom.chimney) {
    supports.push({
      supportedId: 'component/mushroom/chimney',
      supporterId: 'surface/mushroom/cap/exterior',
      contactKind: 'roof-mount',
    });
  }

  return {
    planVersion: 1,
    familyId: 'mushroomHouse',
    archetypeId: 'organic-revolution-loft',
    seed: mushroom.seed,
    interiorMode,
    footprintShape: 'radial',
    volumes,
    floors,
    spaces,
    surfaces,
    openings,
    components,
    connectors,
    reservations: [
      {
        id: 'reservation/mushroom/entrance-path',
        ownerId: 'opening/mushroom/door/entrance',
        purpose: 'access-corridor',
        bounds: makeBounds([-0.9, 0, stemRadiusZ], [0.9, 2.2, stemRadiusZ + 1.5]),
      },
    ],
    supports,
    circulation: [
      {
        fromSpaceId: 'exterior/ground',
        toSpaceId: 'space/mushroom/main',
        viaConnectorId: 'connector/mushroom/entrance',
        kind: 'entry',
      },
    ],
    bounds: unionBounds([stemBounds, capBounds]),
  };
}

function buildHivePlan(parameters: BuildingParameters): BuildingPlan {
  const hive = normalizeHive({ ...hiveDefaults, ...parameters.hive });
  const interiorMode: InteriorMode = hive.hasFurniture ? 'furnished' : 'shell';
  const cells = planHiveCells(hive.variant, hive.cellCount, hive.seed);
  const cellMap = hiveCellSet(cells);
  const entryCell = selectHiveEntry(cells, hive.cellRadius);
  const entryKey = cellKey(entryCell);
  const facades = selectHiveFacades(cells, entryCell, hive.glassRatio, hive.gardenRatio, hive.seed);
  const groundOffsetY = hiveGroundOffset(cells, hive.cellRadius);
  const inradius = hiveInradius(hive.cellRadius) * hive.hexSquash;
  const rx = hive.cellRadius * hive.hexStretch;

  const volumes: MassVolume[] = [];
  const floors: FloorPlan[] = [];
  const spaces: SpacePlan[] = [];
  const surfaces: SurfaceDefinition[] = [];
  const openings: OpeningReservation[] = [];
  const components: ComponentInstance[] = [];
  const connectors: ConnectorDefinition[] = [];
  const reservations: SpatialReservation[] = [];
  const supports: SupportEdge[] = [];
  const circulation: CirculationEdge[] = [];

  const seenInterfaces = new Set<string>();

  for (let index = 0; index < cells.length; index++) {
    const cell = cells[index]!;
    const key = cellKey(cell);
    const position = axialToWorld(cell, hive.cellRadius);
    const cx = roundNumber(position.x * hive.hexStretch);
    const cy = roundNumber((position.y + groundOffsetY) * hive.hexSquash);
    const cellId = `cell/${cell.q}/${cell.r}`;
    const cellOverride = hive.cellOverrides?.[key];
    const facadeKind = cellOverride?.facade ?? facades.get(key) ?? 'glass';
    const isEntry = key === entryKey;

    const cellBounds = makeBounds(
      [cx - rx, cy - inradius, 0],
      [cx + rx, cy + inradius, hive.cellDepth],
    );

    volumes.push({
      id: cellId,
      role: 'cell',
      bounds: cellBounds,
      metadata: {
        q: cell.q,
        r: cell.r,
        facadeKind,
        isEntry,
        frontalOrientation: '+Z',
      },
    });

    const floorId = `${cellId}/floor/0`;
    floors.push({
      id: floorId,
      volumeId: cellId,
      floorIndex: 0,
      elevationY: roundNumber(cy - inradius),
      height: roundNumber(inradius * 2),
      areaSqm: roundNumber(rx * 1.5 * hive.cellDepth),
      wallTexture: hive.wallMaterial,
    });

    const spaceId = `space/${cellId}`;
    const defaultUsage = isEntry ? 'living' : index % 3 === 1 ? 'bedroom' : index % 3 === 2 ? 'dining' : 'office';
    spaces.push({
      id: spaceId,
      floorId,
      usage: cellOverride?.room ?? defaultUsage,
      bounds: cellBounds,
      interiorMode,
    });

    const frontSurfaceId = `surface/${cellId}/front`;
    const frontOpeningIds: string[] = [];

    if (isEntry) {
      const portalId = `opening/${cellId}/entrance-sliding-door`;
      frontOpeningIds.push(portalId);
      openings.push({
        id: portalId,
        surfaceId: frontSurfaceId,
        kind: 'hex-portal',
        center: [cx, cy, roundNumber(hive.cellDepth - hive.glassRecess)],
        width: roundNumber(rx * 1.2),
        height: roundNumber(inradius * 1.5),
        rigidMount: true,
      });
      connectors.push({
        id: 'connector/hive/entrance',
        kind: 'entrance',
        fromId: 'exterior/ground',
        toId: spaceId,
        anchor: [cx, roundNumber(cy - inradius), roundNumber(hive.cellDepth)],
        clearWidth: roundNumber(rx * 1.1),
        clearHeight: roundNumber(inradius * 1.4),
      });
      circulation.push({
        fromSpaceId: 'exterior/ground',
        toSpaceId: spaceId,
        viaConnectorId: 'connector/hive/entrance',
        kind: 'entry',
      });
      if (hive.hasMezanino && hive.stairType !== 'none') {
        const mezSpaceId = `space/${cellId}/mezanino`;
        spaces.push({
          id: mezSpaceId,
          floorId,
          usage: 'mezzanine',
          bounds: makeBounds([cx - rx * 0.7, cy, 0.2], [cx + rx * 0.7, cy + inradius, hive.cellDepth - 0.2]),
          interiorMode,
        });
        connectors.push({
          id: `connector/${cellId}/stair`,
          kind: 'vertical-stair',
          fromId: spaceId,
          toId: mezSpaceId,
          anchor: [cx, cy, roundNumber(hive.cellDepth * 0.45)],
          clearWidth: 0.9,
          clearHeight: 2.1,
        });
        circulation.push({
          fromSpaceId: spaceId,
          toSpaceId: mezSpaceId,
          viaConnectorId: `connector/${cellId}/stair`,
          kind: 'vertical',
        });
      }
    }

    // Preserve explicit +Z frontal orientation of the hexagonal prism.
    surfaces.push(
      {
        id: frontSurfaceId,
        volumeId: cellId,
        floorIndex: 0,
        role: 'hex-front',
        side: 'front',
        materialSlot: facadeKind === 'glass' ? 'glass' : 'wall',
        geometry: {
          kind: 'hex-prism-face',
          origin: [cx, cy, roundNumber(hive.cellDepth)],
          normal: [0, 0, 1],
          width: roundNumber(rx * 2),
          height: roundNumber(inradius * 2),
        },
        openingIds: frontOpeningIds,
        metadata: {
          facadeKind,
          glassRecess: hive.glassRecess,
          isEntry,
        },
      },
      {
        id: `surface/${cellId}/back`,
        volumeId: cellId,
        floorIndex: 0,
        role: 'hex-back',
        side: 'back',
        materialSlot: 'wall',
        geometry: {
          kind: 'hex-prism-face',
          origin: [cx, cy, 0],
          normal: [0, 0, -1],
          width: roundNumber(rx * 2),
          height: roundNumber(inradius * 2),
        },
        openingIds: [],
      },
      {
        id: `surface/${cellId}/shell`,
        volumeId: cellId,
        floorIndex: 0,
        role: 'hex-shell',
        side: 'radial',
        materialSlot: 'wall',
        geometry: {
          kind: 'hex-prism-face',
          origin: [cx, cy, roundNumber(hive.cellDepth / 2)],
          normal: [0, 1, 0],
          width: roundNumber(rx * 2),
          height: roundNumber(hive.cellDepth),
        },
        openingIds: [],
        metadata: { sideStyle: hive.sideStyle, wallMaterial: hive.wallMaterial },
      },
    );

    if (cellBounds.min[1] <= 0.15) {
      supports.push({ supportedId: cellId, supporterId: 'ground', contactKind: 'ground' });
    }

    // Shared cell interfaces & connectors.
    for (let face = 0; face < 6; face++) {
      const neighbor = hiveNeighborInSet(cellMap, cell, face);
      if (!neighbor) continue;
      const neighborId = `cell/${neighbor.q}/${neighbor.r}`;
      const pairKey = cellId < neighborId ? `${cellId}__${neighborId}` : `${neighborId}__${cellId}`;
      if (seenInterfaces.has(pairKey)) continue;
      seenInterfaces.add(pairKey);

      const neighborPos = axialToWorld(neighbor, hive.cellRadius);
      const midX = roundNumber(((position.x + neighborPos.x) / 2) * hive.hexStretch);
      const midY = roundNumber((((position.y + neighborPos.y) / 2) + groundOffsetY) * hive.hexSquash);

      supports.push({
        supportedId: cellBounds.min[1] >= (neighborPos.y + groundOffsetY) * hive.hexSquash - inradius ? cellId : neighborId,
        supporterId: cellBounds.min[1] >= (neighborPos.y + groundOffsetY) * hive.hexSquash - inradius ? neighborId : cellId,
        contactKind: 'cell-edge',
      });

      if (hive.hasConnectors) {
        const connectorId = `interface/${pairKey}`;
        connectors.push({
          id: connectorId,
          kind: 'cell-passage',
          fromId: `space/${cellId}`,
          toId: `space/${neighborId}`,
          anchor: [midX, midY, roundNumber(hive.cellDepth * 0.5)],
          clearWidth: 1.0,
          clearHeight: 1.8,
        });
        circulation.push({
          fromSpaceId: `space/${cellId}`,
          toSpaceId: `space/${neighborId}`,
          viaConnectorId: connectorId,
          kind: 'horizontal',
        });
      }
    }
  }

  return {
    planVersion: 1,
    familyId: 'hiveHouse',
    archetypeId: 'hexagonal-cellular',
    seed: hive.seed,
    interiorMode,
    footprintShape: 'hexagonal-grid',
    volumes,
    floors,
    spaces,
    surfaces,
    openings,
    components,
    connectors,
    reservations,
    supports,
    circulation,
    bounds: unionBounds(volumes.map((volume) => volume.bounds)),
  };
}

export function buildBuildingPlan(
  parameters: BuildingParameters,
  options: { readonly familyId?: FamilyId; readonly interiorMode?: InteriorMode } = {},
): BuildingPlan {
  const familyId = resolveFamilyIdForPlan(parameters, options.familyId);
  if (familyId === 'mushroomHouse') {
    return buildMushroomPlan(parameters, options.interiorMode ?? 'shell');
  }
  if (familyId === 'hiveHouse') {
    return buildHivePlan(parameters);
  }
  return buildRectangularPlan(familyId, parameters, options.interiorMode ?? 'shell');
}

export function findSurfaceInPlan(plan: BuildingPlan, surfaceId: string): SurfaceDefinition | undefined {
  return plan.surfaces.find((surface) => surface.id === surfaceId);
}
