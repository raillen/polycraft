import * as Three from 'three';
import type { BuildingParameters } from '../model/parameters';
import type { ArchitectureOptions } from '../model/architecture';
import { buildRoofDetails, buildRoofPergola } from './roof-details';
import { createRoofSurface, findFlatRoofPlacement, flatRoofParapetThickness, isRoofFootprintAvailable, recordRoofAdjustment, roofFootprint } from './roof-surface';
import type { RoofAdjustment, RoofDimensions, RoofFootprint, RoofPoint, RoofReservation, SampleRoofSurface } from './roof-surface';
import { buildSolarPanels } from './solar-panels';
import { createBeveledBox, createHipRoofGeometry } from './geometry';
import type { BuildingContext } from './parts';
import { createConvexHipRoof, getChamferedRoofOutline } from './polygon-roof';
import { createConcaveHipRoof, createConcaveHipRoofFromOutline } from './concave-roof';
import type { ConcaveRoofType } from './concave-roof';
import { createPlanRingGeometry, createPlanSlabGeometry, getFoundationPlan, getHousePlanOutline } from './foundation';
import type { FoundationPlan } from './foundation';

export function buildRoof(context: BuildingContext, width: number, depth: number, roofBaseY: number, architecture: ArchitectureOptions) {
  const { parameters } = context;
  const roof = { width, depth, roofBaseY, height: parameters.roofHeight, overhang: parameters.roofOverhang };
  const foundationPlan = getFoundationPlan(parameters, architecture);
  const surface = foundationPlan.shape !== 'rectangle'
    ? (parameters.roofType === 'flat'
        ? buildShapedFlatRoof(context, roof, foundationPlan)
        : buildShapedConcaveRoof(context, roof, foundationPlan))
    : roofBuilders[parameters.roofType](context, roof);
  const { accessoryBaseY } = surface;
  const sampleRoof = 'sample' in surface ? surface.sample
    : createRoofSurface(context.buildingGroup, surface.faces, roofBaseY + roof.height + 2);
  const adjustments: RoofAdjustment[] = [];
  const { reserved, garden, ventilation, skylight } = reserveRoofSpace(parameters, roof, adjustments);

  if (skylight) buildSkylight(context, skylight, accessoryBaseY);
  if (parameters.hasChimney) buildChimney(context, roof);
  if (ventilation) buildAirConditioning(context, ventilation, accessoryBaseY);
  buildRoofPergola(context, roof, architecture, sampleRoof, reserved, adjustments);
  const reservationsBeforeEquipment = reserved.length;
  buildRoofDetails(context, roof, architecture, sampleRoof, reserved, adjustments);
  if (parameters.hasSolarPanels) buildSolarPanels(context, roof, sampleRoof, reserved, reserved.length > reservationsBeforeEquipment, adjustments);
  if (garden) buildRoofGarden(context, garden, accessoryBaseY);
  return { footprints: reserved, adjustments, sample: sampleRoof, baseY: accessoryBaseY };
}

const roofBuilders = {
  flat: buildFlatRoof,
  gable: buildGableRoof,
  gambrel: buildGambrelRoof,
  aFrame: buildAFrameRoof,
  hip: buildHipRoof,
  shed: buildShedRoof,
  chamferedHip: buildChamferedRoof,
  hipL: (context: BuildingContext, roof: RoofDimensions) => buildConcaveRoof(context, roof, 'hipL'),
  hipT: (context: BuildingContext, roof: RoofDimensions) => buildConcaveRoof(context, roof, 'hipT'),
  hipU: (context: BuildingContext, roof: RoofDimensions) => buildConcaveRoof(context, roof, 'hipU'),
};

function buildShapedConcaveRoof(
  context: BuildingContext,
  { overhang, height, roofBaseY }: RoofDimensions,
  plan: FoundationPlan,
) {
  const { addPart, buildingGroup, materials } = context;
  const outline = getHousePlanOutline(plan, overhang);
  const { geometry, sample } = createConcaveHipRoofFromOutline(outline, height);
  // Roof fascia apron extends 0.10m downward, seating flush onto top wall height roofBaseY.
  const accessoryBaseY = roofBaseY + 0.1;
  addPart(buildingGroup, geometry, materials.roof, [0, accessoryBaseY, 0], undefined, 'ConcaveHipRoof', true, 0.72);
  const sampleRoof: SampleRoofSurface = (x, z) => {
    const contact = sample(x, z);
    return contact && { ...contact, height: contact.height + accessoryBaseY };
  };
  sampleRoof.coversFootprint = sample.coversFootprint;
  return { accessoryBaseY, sample: sampleRoof };
}

function buildShapedFlatRoof(
  context: BuildingContext,
  { roofBaseY, height: roofHeight, overhang }: RoofDimensions,
  plan: FoundationPlan,
) {
  const { addPart, materials, buildingGroup } = context;
  const parapetHeight = Math.max(0.28, Math.min(0.85, roofHeight));
  const parapetThickness = flatRoofParapetThickness;

  addPart(
    buildingGroup,
    createPlanSlabGeometry(plan, overhang, 0.18, 0.025),
    materials.roof,
    [0, roofBaseY + 0.09, 0],
    [0, 0, 0],
    'RoofSlab',
  );
  addPart(
    buildingGroup,
    createPlanRingGeometry(plan, overhang, parapetThickness, parapetHeight, 0.02),
    materials.roof,
    [0, roofBaseY + parapetHeight / 2 + 0.1, 0],
    [0, 0, 0],
    'ParapetRing',
  );
  addPart(
    buildingGroup,
    createPlanRingGeometry(plan, overhang + 0.02, parapetThickness + 0.04, 0.045, 0.008),
    materials.metal,
    [0, roofBaseY + parapetHeight + 0.11, 0],
    [0, 0, 0],
    'CopingRing',
    false,
  );
  const deck = addPart(
    buildingGroup,
    createPlanSlabGeometry(plan, overhang - parapetThickness, 0.1, 0.01),
    materials.roofDeck,
    [0, roofBaseY + 0.15, 0],
    [0, 0, 0],
    'RoofDeck',
    false,
  );
  const accessoryBaseY = roofBaseY + 0.2;
  return { accessoryBaseY, faces: [deck] };
}

function buildConcaveRoof(
  context: BuildingContext, { width, depth, overhang, height, roofBaseY }: RoofDimensions, type: ConcaveRoofType,
) {
  const { addPart, buildingGroup, materials } = context;
  const { geometry, sample } = createConcaveHipRoof(type, width, depth, height, overhang);
  const deckHeight = 0.14;
  // The generator has a rectangular envelope; the uncovered recess is a lower deck.
  addPart(buildingGroup, createBeveledBox(width, deckHeight, depth, 0.018), materials.roofDeck,
    [0, roofBaseY + deckHeight / 2, 0], undefined, 'RecessedRoofDeck');
  const accessoryBaseY = roofBaseY + deckHeight + 0.1;
  addPart(buildingGroup, geometry, materials.roof, [0, accessoryBaseY, 0], undefined, 'ConcaveHipRoof', true, 0.72);
  const sampleRoof: SampleRoofSurface = (x, z) => {
    const contact = sample(x, z);
    return contact && { ...contact, height: contact.height + accessoryBaseY };
  };
  sampleRoof.coversFootprint = sample.coversFootprint;
  return { accessoryBaseY, sample: sampleRoof };
}

function buildChamferedRoof(context: BuildingContext, { width, depth, overhang, height, roofBaseY }: RoofDimensions) {
  const footprint = getChamferedRoofOutline(width, depth, overhang);
  const { geometry, sample } = createConvexHipRoof(footprint, height);
  const accessoryBaseY = roofBaseY + 0.11;
  context.addPart(context.buildingGroup, geometry, context.materials.roof,
    [0, accessoryBaseY, 0], [0, 0, 0], 'ChamferedHipRoof', true, 0.72);
  const sampleRoof: SampleRoofSurface = (x, z) => {
    const contact = sample(x, z);
    return contact && { ...contact, height: contact.height + accessoryBaseY };
  };
  return { accessoryBaseY, sample: sampleRoof };
}

function buildFlatRoof(context: BuildingContext, { width, depth, roofBaseY, height: roofHeight, overhang }: RoofDimensions) {
  const { addPart, materials, buildingGroup } = context;
  const parapetHeight = Math.max(0.28, Math.min(0.85, roofHeight));
  const parapetThickness = flatRoofParapetThickness;
  const outerWidth = width + overhang * 2;
  const outerDepth = depth + overhang * 2;

  addPart(buildingGroup, createBeveledBox(outerWidth, 0.18, outerDepth, 0.025), materials.roof, [0, roofBaseY + 0.09, 0], [0, 0, 0], 'RoofSlab');

  buildParapet(context, { outerWidth, outerDepth, parapetHeight, parapetThickness, roofBaseY });

  const deck = addPart(buildingGroup, new Three.BoxGeometry(outerWidth - parapetThickness * 2, 0.1, outerDepth - parapetThickness * 2), materials.roofDeck, [0, roofBaseY + 0.15, 0], [0, 0, 0], 'RoofDeck', false);
  const accessoryBaseY = roofBaseY + 0.2;

  return { accessoryBaseY, faces: [deck] };
}

interface ParapetDimensions {
  outerWidth: number;
  outerDepth: number;
  parapetHeight: number;
  parapetThickness: number;
  roofBaseY: number;
}

function buildParapet(context: BuildingContext, dimensions: ParapetDimensions) {
  const { addPart, materials, buildingGroup } = context;
  const { outerWidth, outerDepth, parapetHeight, parapetThickness, roofBaseY } = dimensions;
  const wallCenterY = roofBaseY + parapetHeight / 2 + 0.1;
  const capY = roofBaseY + parapetHeight + 0.11;
  const longWallZ = outerDepth / 2 - parapetThickness / 2;
  const shortWallX = outerWidth / 2 - parapetThickness / 2;
  const shortWallDepth = outerDepth - parapetThickness * 2;
  const walls = [
    { suffix: 'F', centerX: 0, centerZ: longWallZ, width: outerWidth, depth: parapetThickness, capDepth: parapetThickness + 0.04 },
    { suffix: 'B', centerX: 0, centerZ: -longWallZ, width: outerWidth, depth: parapetThickness, capDepth: parapetThickness + 0.04 },
    { suffix: 'R', centerX: shortWallX, centerZ: 0, width: parapetThickness, depth: shortWallDepth, capDepth: shortWallDepth },
    { suffix: 'L', centerX: -shortWallX, centerZ: 0, width: parapetThickness, depth: shortWallDepth, capDepth: shortWallDepth },
  ];

  for (const wall of walls) {
    const geometry = createBeveledBox(wall.width, parapetHeight, wall.depth, 0.02);
    addPart(buildingGroup, geometry, materials.roof, [wall.centerX, wallCenterY, wall.centerZ], [0, 0, 0], `Parapet${wall.suffix}`);
  }
  for (const wall of walls) {
    const geometry = new Three.BoxGeometry(wall.width + 0.04, 0.045, wall.capDepth);
    addPart(buildingGroup, geometry, materials.metal, [wall.centerX, capY, wall.centerZ], [0, 0, 0], `Coping${wall.suffix}`, false);
  }
}

function buildSkylight(context: BuildingContext, { positionX, positionZ }: RoofPoint, accessoryBaseY: number) {
  const { addPart, materials, buildingGroup } = context;
  const width = 1.15;
  const depth = 0.85;
  addPart(buildingGroup, createBeveledBox(width, 0.22, depth, 0.02), materials.frame, [positionX, accessoryBaseY + 0.11, positionZ], [0, 0, 0], 'SkylightCurb', false);
  addPart(buildingGroup, new Three.BoxGeometry(width - 0.14, 0.04, depth - 0.14), materials.interiorBack, [positionX, accessoryBaseY + 0.13, positionZ], [0, 0, 0], 'SkylightInner', false);
  addPart(buildingGroup, new Three.BoxGeometry(width - 0.08, 0.035, depth - 0.08), materials.glass, [positionX, accessoryBaseY + 0.23, positionZ], [0, 0, 0], 'SkylightGlass', false);
}

function buildGableRoof(context: BuildingContext, roof: RoofDimensions) {
  const shell = buildGableShell(context, roof, roof.roofBaseY, roof.height);
  addGableGutters(context, roof, shell.eaveEdgeX, shell.eaveEdgeY);
  addChaletRoofDetails(context, roof, roof.roofBaseY, roof.height);
  return { accessoryBaseY: roof.roofBaseY + roof.height * 0.55, faces: [shell.leftSlope, shell.rightSlope] };
}

// O A-frame desce a cumeeira até perto da fundação, mantendo o pavimento térreo útil.
function buildAFrameRoof(context: BuildingContext, roof: RoofDimensions) {
  const { parameters } = context;
  const baseY = Math.max(parameters.foundationHeight, roof.roofBaseY - parameters.floorHeight);
  const height = roof.roofBaseY + roof.height - baseY;
  const shell = buildGableShell(context, roof, baseY, height);
  addGableGutters(context, roof, shell.eaveEdgeX, shell.eaveEdgeY);
  addChaletRoofDetails(context, roof, baseY, height);
  return { accessoryBaseY: baseY + height * 0.55, faces: [shell.leftSlope, shell.rightSlope] };
}

function buildGableShell(context: BuildingContext, { width, depth, overhang }: RoofDimensions, baseY: number, height: number) {
  const { addPart, materials, buildingGroup } = context;
  const gableShape = new Three.Shape();
  gableShape.moveTo(-width / 2, 0);
  gableShape.lineTo(width / 2, 0);
  gableShape.lineTo(0, height);
  gableShape.closePath();

  const gableGeometry = new Three.ExtrudeGeometry(gableShape, { depth, bevelEnabled: false });
  gableGeometry.translate(0, 0, -depth / 2);
  addPart(buildingGroup, gableGeometry, materials.wall, [0, baseY, 0], [0, 0, 0], 'GableWall', true, 0.48);

  const slopeLength = Math.hypot(width / 2, height) + overhang * 1.15;
  const angle = Math.atan2(height, width / 2);
  const plateThickness = 0.2;

  const plateGeometry = createBeveledBox(slopeLength, plateThickness, depth + overhang * 2, 0.025);
  const plateX = (width / 4) + overhang * 0.25;
  const plateY = baseY + height / 2 + plateThickness * 0.45 - Math.sin(angle) * overhang * 0.2;

  const leftSlope = addPart(buildingGroup, plateGeometry, materials.roof, [-plateX, plateY, 0], [0, 0, angle], 'GableSlopeL', true, 0.72);
  const rightSlope = addPart(buildingGroup, plateGeometry, materials.roof, [plateX, plateY, 0], [0, 0, -angle], 'GableSlopeR', true, 0.72);

  // Extremidade real do beiral da água inclinada para ancorar calhas sem folga horizontal.
  const eaveEdgeX = plateX + (slopeLength / 2) * Math.cos(angle);
  const eaveEdgeY = plateY - (slopeLength / 2) * Math.sin(angle);

  addPart(buildingGroup, createBeveledBox(0.26, 0.24, depth + overhang * 2 + 0.08, 0.03), materials.frame, [0, baseY + height + 0.11, 0], [0, 0, 0], 'RoofRidge');
  return { leftSlope, rightSlope, angle, eaveEdgeX, eaveEdgeY };
}

function addGableGutters(context: BuildingContext, { depth, overhang }: RoofDimensions, eaveEdgeX: number, eaveEdgeY: number) {
  const { addPart, materials, buildingGroup, parameters } = context;
  if (!parameters.hasArchitecturalDetails) return;
  const eaveX = eaveEdgeX + 0.03;
  const eaveY = eaveEdgeY - 0.02;
  addPart(buildingGroup, createBeveledBox(0.11, 0.09, depth + overhang * 2 + 0.04, 0.015), materials.darkMetal, [-eaveX, eaveY, 0], [0, 0, 0], 'GutterL', false);
  addPart(buildingGroup, createBeveledBox(0.11, 0.09, depth + overhang * 2 + 0.04, 0.015), materials.darkMetal, [eaveX, eaveY, 0], [0, 0, 0], 'GutterR', false);
}

function addChaletRoofDetails(context: BuildingContext, { width, depth, overhang }: RoofDimensions, baseY: number, height: number) {
  const chalet = context.parameters.chalet;
  if (!chalet) return;
  const { addPart, materials, buildingGroup } = context;
  if (chalet.hasEaveBrackets) {
    const bracketCount = Math.max(3, Math.round(depth / 1.15));
    const angle = Math.atan2(height, width / 2);
    const eaveY = baseY - Math.sin(angle) * overhang * 0.55;
    for (const side of [-1, 1] as const) {
      const bracketX = side * (width / 2 + overhang * 0.55);
      for (let bracketIndex = 0; bracketIndex < bracketCount; bracketIndex++) {
        const bracketZ = -depth / 2 + ((bracketIndex + 0.5) / bracketCount) * depth;
        const suffix = side < 0 ? 'L' : 'R';
        addPart(buildingGroup, createBeveledBox(0.1, 0.24, 0.12, 0.015), materials.woodAccent,
          [bracketX, eaveY - 0.12, bracketZ], [0, 0, side * 0.18], `EaveBracket${suffix}_${bracketIndex}`, false);
        addPart(buildingGroup, createBeveledBox(0.16, 0.06, 0.16, 0.012), materials.woodAccent,
          [bracketX, eaveY - 0.26, bracketZ], [0, 0, 0], `EaveBracketCap${suffix}_${bracketIndex}`, false);
      }
    }
  }
  if (chalet.hasGableWindow) {
    const centerY = baseY + height * 0.52;
    const halfWidthAtCenter = (width / 2) * (1 - (centerY - baseY) / height);
    const radius = Math.min(0.52, halfWidthAtCenter * 0.58);
    for (const side of [-1, 1] as const) {
      const suffix = side > 0 ? 'F' : 'B';
      const windowZ = side * (depth / 2 + 0.035);
      addPart(buildingGroup, new Three.TorusGeometry(radius, 0.065, 8, 24), materials.windowFrame,
        [0, centerY, windowZ], [0, 0, 0], `GableWindowFrame_${suffix}`, false);
      addPart(buildingGroup, new Three.CircleGeometry(radius - 0.04, 24), materials.glass,
        [0, centerY, windowZ + side * 0.012], [0, side > 0 ? 0 : Math.PI, 0], `GableWindowGlass_${suffix}`, false);
      addPart(buildingGroup, createBeveledBox(radius * 1.7, 0.05, 0.05, 0.008), materials.windowFrame,
        [0, centerY, windowZ + side * 0.02], [0, 0, 0], `GableWindowMuntinH_${suffix}`, false);
      addPart(buildingGroup, createBeveledBox(0.05, radius * 1.7, 0.05, 0.008), materials.windowFrame,
        [0, centerY, windowZ + side * 0.02], [0, 0, 0], `GableWindowMuntinV_${suffix}`, false);
    }
  }
}

// Cobertura gambrel de celeiro: duas inclinações por água, fechada na cumeeira.
function buildGambrelRoof(context: BuildingContext, { width, depth, roofBaseY, height, overhang }: RoofDimensions) {
  const { addPart, materials, buildingGroup } = context;
  const outerWidth = width + overhang * 2;
  const outerDepth = depth + overhang * 2;
  const shape = new Three.Shape();
  shape.moveTo(-outerWidth / 2, 0);
  shape.lineTo(-outerWidth / 2, height * 0.35);
  shape.lineTo(-outerWidth * 0.22, height * 0.8);
  shape.lineTo(0, height);
  shape.lineTo(outerWidth * 0.22, height * 0.8);
  shape.lineTo(outerWidth / 2, height * 0.35);
  shape.lineTo(outerWidth / 2, 0);
  shape.closePath();
  const geometry = new Three.ExtrudeGeometry(shape, { depth: outerDepth, bevelEnabled: false });
  geometry.translate(0, 0, -outerDepth / 2);
  const shell = addPart(buildingGroup, geometry, materials.roof, [0, roofBaseY, 0], [0, 0, 0], 'GambrelRoof', true, 0.72);
  addPart(buildingGroup, createBeveledBox(0.26, 0.24, outerDepth + 0.08, 0.03), materials.frame,
    [0, roofBaseY + height + 0.11, 0], [0, 0, 0], 'RoofRidge');
  return { accessoryBaseY: roofBaseY + height * 0.5, faces: [shell] };
}

function buildHipRoof(context: BuildingContext, { width, depth, roofBaseY, height: roofHeight, overhang }: RoofDimensions) {
  const { addPart, materials, buildingGroup } = context;
  const hipGeometry = createHipRoofGeometry(width + overhang * 2, depth + overhang * 2, roofHeight);
  const slopes = addPart(buildingGroup, hipGeometry, materials.roof, [0, roofBaseY, 0], [0, 0, 0], 'HipRoof', true, 0.72);
  addPart(buildingGroup, createBeveledBox(width + overhang * 2 + 0.04, 0.14, depth + overhang * 2 + 0.04, 0.02), materials.frame, [0, roofBaseY - 0.02, 0], [0, 0, 0], 'HipFascia', false);
  return { accessoryBaseY: roofBaseY + roofHeight * 0.45, faces: [slopes] };
}

function buildShedRoof(context: BuildingContext, { width, depth, roofBaseY, height: roofHeight, overhang }: RoofDimensions) {
  const { addPart, materials, buildingGroup } = context;
  const shedShape = new Three.Shape();
  shedShape.moveTo(-depth / 2, 0);
  shedShape.lineTo(depth / 2, 0);
  shedShape.lineTo(depth / 2, roofHeight);
  shedShape.closePath();

  const shedGeometry = new Three.ExtrudeGeometry(shedShape, { depth: width, bevelEnabled: false });
  shedGeometry.translate(0, 0, -width / 2);
  addPart(buildingGroup, shedGeometry, materials.wall, [0, roofBaseY, 0], [0, -Math.PI / 2, 0], 'ShedInfill', true, 0.48);

  const slopeLength = Math.hypot(depth, roofHeight) + overhang * 2;
  const angle = Math.atan2(roofHeight, depth);
  const slabGeometry = createBeveledBox(width + overhang * 2, 0.2, slopeLength, 0.025);
  const slope = addPart(buildingGroup, slabGeometry, materials.roof, [0, roofBaseY + roofHeight / 2 + 0.1, 0], [-angle, 0, 0], 'ShedSlab', true, 0.72);
  return { accessoryBaseY: roofBaseY + roofHeight * 0.65, faces: [slope] };
}

function buildChimney(context: BuildingContext, { width, depth, roofBaseY, height: roofHeight }: RoofDimensions) {
  const { addPart, materials, buildingGroup, parameters, smokeGroup, smokePuffs } = context;
  const { positionX: chimneyX, positionZ: chimneyZ } = getChimneyPosition(width, depth);
  const chimneyHeight = parameters.roofType === 'flat' ? 1.15 : roofHeight + 0.6;
  const chimneyCenterY = roofBaseY + chimneyHeight / 2;
  addPart(buildingGroup, createBeveledBox(0.64, chimneyHeight, 0.64, 0.025), materials.foundation, [chimneyX, chimneyCenterY, chimneyZ], [0, 0, 0], 'Chimney', true, 0.75);
  addPart(buildingGroup, createBeveledBox(0.78, 0.14, 0.78, 0.02), materials.frame, [chimneyX, roofBaseY + chimneyHeight + 0.06, chimneyZ], [0, 0, 0], 'ChimneyCap');
  addPart(buildingGroup, new Three.CylinderGeometry(0.16, 0.18, 0.22, 8), materials.darkMetal, [chimneyX, roofBaseY + chimneyHeight + 0.2, chimneyZ], [0, 0, 0], 'ChimneyFlue', false);

  for (let puffIndex = 0; puffIndex < 4; puffIndex++) {
    const puff = addPart(
      smokeGroup,
      new Three.IcosahedronGeometry(0.18 + puffIndex * 0.04, 1),
      materials.white,
      [chimneyX, roofBaseY + chimneyHeight + 0.42 + puffIndex * 0.42, chimneyZ],
      [0, 0, 0],
      `Smoke_${puffIndex}`,
      false
    );
    smokePuffs.push({
      mesh: puff,
      originX: chimneyX,
      originY: roofBaseY + chimneyHeight + 0.38,
      originZ: chimneyZ,
      phase: puffIndex * 0.25
    });
  }
}

function buildAirConditioning(context: BuildingContext, center: RoofPoint, accessoryBaseY: number) {
  const { addPart, materials, buildingGroup } = context;
  const unitX = center.positionX - 0.39;
  const unitZ = center.positionZ;
  addPart(buildingGroup, createBeveledBox(1.18, 0.88, 1.08, 0.025), materials.equipmentMetal, [unitX, accessoryBaseY + 0.44, unitZ], [0, 0, 0], 'TechBox');
  addPart(buildingGroup, createBeveledBox(1.28, 0.1, 1.18, 0.02), materials.equipmentMetal, [unitX, accessoryBaseY + 0.91, unitZ], [0, 0, 0], 'TechCap', false);

  addPart(buildingGroup, createBeveledBox(0.45, 0.65, 0.05, 0.01), materials.equipmentMetal, [unitX, accessoryBaseY + 0.34, unitZ + 0.55], [0, 0, 0], 'TechDoor', false);

  addPart(buildingGroup, createBeveledBox(0.68, 0.46, 0.56, 0.02), materials.white, [unitX + 1.05, accessoryBaseY + 0.23, unitZ], [0, 0, 0], 'HVAC_1');
  addPart(buildingGroup, new Three.CylinderGeometry(0.18, 0.18, 0.06, 12), materials.darkMetal, [unitX + 1.05, accessoryBaseY + 0.47, unitZ], [0, 0, 0], 'HVAC_Fan', false);
  addPart(buildingGroup, new Three.TorusGeometry(0.18, 0.025, 6, 12), materials.metal, [unitX + 1.05, accessoryBaseY + 0.49, unitZ], [Math.PI / 2, 0, 0], 'HVAC_Ring', false);
}

function getChimneyPosition(width: number, depth: number): RoofPoint {
  return { positionX: width * 0.26, positionZ: -depth * 0.18 };
}

function reserveRoofSpace(parameters: BuildingParameters, roof: RoofDimensions, adjustments: RoofAdjustment[]) {
  const { width, depth, overhang } = roof;
  const reserved: RoofReservation[] = [];
  const chimney = getChimneyPosition(width, depth);
  if (parameters.hasChimney) reserved.push({ ...roofFootprint(chimney, 0.78, 0.78), source: 'chimney' });
  if (parameters.roofType !== 'flat') return { reserved, garden: null };

  let skylight: RoofPoint | undefined;
  if (parameters.hasArchitecturalDetails && width + overhang * 2 > 3.8 && depth + overhang * 2 > 3.2) {
    const preferred = { positionX: 0.1, positionZ: 0.1 };
    const installation = findFlatRoofPlacement(roof, preferred, 1.15, 0.85, reserved);
    recordRoofAdjustment(adjustments, roofFootprint(preferred, 1.15, 0.85), 'skylight', reserved, installation?.footprint);
    skylight = installation?.point;
    if (installation) reserved.push({ ...installation.footprint, source: 'skylight' });
  }
  let ventilation: RoofPoint | undefined;
  if (parameters.hasAirConditioningUnits) {
    const preferred = { positionX: -width * 0.24 + 0.39, positionZ: -depth * 0.18 };
    const installation = findFlatRoofPlacement(roof, preferred, 2.06, 1.18, reserved);
    recordRoofAdjustment(adjustments, roofFootprint(preferred, 2.06, 1.18), 'ventilation', reserved, installation?.footprint);
    ventilation = installation?.point;
    if (installation) reserved.push({ ...installation.footprint, source: 'ventilation' });
  }
  const garden = parameters.hasRoofGarden ? getGardenPosition(roof, chimney, reserved, parameters.hasChimney) : null;
  if (parameters.hasRoofGarden) recordRoofAdjustment(adjustments, roofFootprint(chimney, 1.36, 0.9), 'garden',
    reserved, garden ? roofFootprint(garden, 1.36, 0.9) : undefined);
  if (garden) reserved.push({ ...roofFootprint(garden, 1.36, 0.9), source: 'garden' });
  return { reserved, garden, ventilation, skylight };
}

function getGardenPosition(roof: RoofDimensions, preferred: RoofPoint, reserved: RoofFootprint[], hasChimney: boolean) {
  const limitX = roof.width / 2 + roof.overhang - 0.24 - 0.68 - 0.03;
  const limitZ = roof.depth / 2 + roof.overhang - 0.24 - 0.45 - 0.03;
  if (limitX < 0 || limitZ < 0) return null;

  const preferredX = Three.MathUtils.clamp(preferred.positionX, -limitX, limitX);
  const preferredZ = Three.MathUtils.clamp(preferred.positionZ, -limitZ, limitZ);
  const preferredCenter = { positionX: preferredX, positionZ: preferredZ };
  if (!hasChimney && isRoofFootprintAvailable(reserved, roofFootprint(preferredCenter, 1.36, 0.9))) return preferredCenter;

  const columns = [preferredX, limitX, 0, -limitX];
  const rows = [-limitZ, preferredZ, limitZ, 0];
  for (const positionZ of rows) {
    for (const positionX of columns) {
      const center = { positionX, positionZ };
      const footprint = roofFootprint(center, 1.36, 0.9);
      if (isRoofFootprintAvailable(reserved, footprint)) return center;
    }
  }
  return findFlatRoofPlacement(roof, preferred, 1.36, 0.9, reserved)?.point ?? null;
}

function buildRoofGarden(context: BuildingContext, { positionX: gardenX, positionZ: gardenZ }: RoofPoint, accessoryBaseY: number) {
  const { addPart, materials, buildingGroup } = context;
  addPart(buildingGroup, createBeveledBox(1.36, 0.34, 0.9, 0.02), materials.woodAccent, [gardenX, accessoryBaseY + 0.17, gardenZ], [0, 0, 0], 'RoofPlanter', true, 1.0);
  addPart(buildingGroup, new Three.BoxGeometry(1.22, 0.06, 0.76), materials.soil, [gardenX, accessoryBaseY + 0.32, gardenZ], [0, 0, 0], 'RoofSoil', false);
  addPart(buildingGroup, new Three.IcosahedronGeometry(0.32, 0), materials.lightFoliage, [gardenX - 0.32, accessoryBaseY + 0.5, gardenZ], [0.2, 0.3, 0], 'RoofBush1');
  addPart(buildingGroup, new Three.IcosahedronGeometry(0.28, 0), materials.darkFoliage, [gardenX + 0.26, accessoryBaseY + 0.46, gardenZ + 0.06], [0.2, 0.7, 0], 'RoofBush2');
  addPart(buildingGroup, new Three.IcosahedronGeometry(0.22, 0), materials.brightFoliage, [gardenX - 0.02, accessoryBaseY + 0.45, gardenZ - 0.12], [0.4, 0.1, 0], 'RoofBush3');
}
