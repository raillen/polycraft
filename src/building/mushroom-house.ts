import * as Three from 'three';
import { createMushroomRandom, normalizeMushroom } from '../model/mushroom-house';
import type { MushroomHouseParameters } from '../model/mushroom-house';
import { createBeveledBox } from './geometry';
import { deformMushroomAssembly } from './mushroom-deformation';
import type { CreateMaterial } from './materials';
import type { BuildingContext } from './parts';
import { createCapSpot, createOpeningReveal, createRadialBand, createRadialProfile, deformMushroomCap, radialPoint, sampleProfileHeight } from './mushroom-geometry';
import type { ProfilePoint, RadialSample } from './mushroom-geometry';

const tau = Math.PI * 2;
const foundationHeight = 0.22;
interface Opening { angle: number; halfAngle: number; bottom: number; shoulder: number; rise: number; door: boolean }
interface HouseShape {
  stemRadius: number; stemHeight: number; roofBase: number; capRadius: number;
  radiusAt: (height: number) => number;
}
type OrganicMaterials = ReturnType<typeof createOrganicMaterials>;

function createOrganicMaterials(context: BuildingContext, createMaterial: CreateMaterial, parameters: MushroomHouseParameters) {
  const { colors } = context.parameters;
  return {
    stem: createMaterial(colors.wall, { textureKey: 'fungalStem', roughness: 0.78, metalness: 0, bumpScale: 0.05 }),
    cap: createMaterial(colors.roof, { textureKey: parameters.capFinish === 'velvet' ? 'fungalVelvet' : parameters.capFinish === 'weathered' ? 'fungalWeathered' : 'fungalCap', roughness: parameters.capFinish === 'natural' ? 0.49 : 0.82, metalness: 0, bumpScale: 0.05 }),
    rim: createMaterial(new Three.Color(colors.roof).lerp(new Three.Color('#e4ae82'), 0.28), { textureKey: 'fungalCap', roughness: 0.72 }),
    gill: createMaterial('#b6926d', { textureKey: 'fungalGill', roughness: 0.88 }),
    underside: createMaterial('#ecd8b6', { textureKey: 'fungalGill', roughness: 0.89 }),
    spot: createMaterial('#f2d9ad', { textureKey: 'fungalSpot', roughness: 0.87, bumpScale: 0.04 }),
    trim: createMaterial(colors.frame, { textureKey: 'wood', roughness: 0.7, bumpScale: 0.025 }),
    reveal: createMaterial(colors.accent, { textureKey: 'stucco', roughness: 0.9, side: Three.DoubleSide }),
    ...{ door: context.materials.door, glass: context.materials.glass, interior: context.materials.interiorBack },
  };
}

function shapeFor(parameters: MushroomHouseParameters): HouseShape {
  const { stemRadius, stemHeight, capOverhang } = parameters;
  const roofBase = foundationHeight + stemHeight;
  return { stemRadius, stemHeight, roofBase, capRadius: stemRadius + capOverhang,
    radiusAt: height => {
      const progress = Three.MathUtils.clamp((height - foundationHeight) / stemHeight, 0, 1);
      // Linear taper keeps adjacent radial bands watertight even where their vertical subdivisions differ.
      return stemRadius * (1.06 - 0.16 * progress);
    },
  };
}

function addSurface(context: BuildingContext, geometry: Three.BufferGeometry, material: Three.Material, name: string) {
  return context.addPart(context.buildingGroup, geometry, material, [0, 0, 0], [0, 0, 0], name, false, 0.45, true);
}

function topOf(opening: Opening, angle: number) {
  const position = Three.MathUtils.clamp((angle - opening.angle) / opening.halfAngle, -1, 1);
  return opening.shoulder + opening.rise * Math.sqrt(Math.max(0, 1 - position * position));
}

function planOpenings(shape: HouseShape, count: number): Opening[] {
  const doorWidth = Math.min(1.4, shape.stemRadius * 0.75);
  const door: Opening = { angle: Math.PI, halfAngle: doorWidth / (shape.stemRadius * 2),
    bottom: foundationHeight, shoulder: foundationHeight + 1.37, rise: 0.5, door: true };
  // The door is positioned at +Z after shifting this ordered angular domain by pi.
  const windows = Array.from({ length: count }, (_, index): Opening => ({
    angle: Math.PI + (index + 1) * tau / (count + 1),
    halfAngle: Math.min(0.30, 0.52 / shape.stemRadius),
    bottom: foundationHeight + shape.stemHeight * 0.37,
    shoulder: foundationHeight + shape.stemHeight * 0.54,
    rise: shape.stemHeight * 0.13, door: false,
  }));
  return [door, ...windows];
}

function buildStem(context: BuildingContext, shape: HouseShape, openings: Opening[], materials: OrganicMaterials) {
  const lower = () => foundationHeight;
  const upper = () => shape.roofBase;
  const rotate = (angle: number) => angle - Math.PI;
  const band = (start: number, end: number, segments: number, bottom: (angle: number) => number,
    top: (angle: number) => number, radius: (height: number) => number, material: Three.Material, name: string, reverse = false) =>
    addSurface(context, createRadialBand(rotate(start), rotate(end), segments,
      angle => bottom(angle + Math.PI), angle => top(angle + Math.PI), radius, reverse), material, name);
  let previousEnd = Math.PI - openings[0]!.halfAngle;
  const domainEnd = previousEnd + tau;
  openings.forEach((opening, index) => {
    const start = opening.angle - opening.halfAngle, end = opening.angle + opening.halfAngle;
    if (start > previousEnd + 1e-7) {
      const segments = Math.max(2, Math.ceil((start - previousEnd) / tau * 48));
      band(previousEnd, start, segments, lower, upper, shape.radiusAt, materials.stem, 'StemWall_' + index);
    }
    const openingTop = (angle: number) => topOf(opening, angle);
    if (opening.bottom > foundationHeight) band(start, end, 12, lower, () => opening.bottom, shape.radiusAt, materials.stem, 'SillWall_' + index);
    band(start, end, 12, openingTop, upper, shape.radiusAt, materials.stem, 'ArchWall_' + index);
    const boundary: RadialSample[] = [];
    const sample = (angle: number, height: number) => ({ angle: rotate(angle), radius: shape.radiusAt(height), height });
    boundary.push(sample(start, opening.bottom));
    for (let step = 0; step <= 12; step++) {
      const angle = start + (end - start) * step / 12;
      boundary.push(sample(angle, openingTop(angle)));
    }
    boundary.push(sample(end, opening.bottom), sample(start, opening.bottom));
    addSurface(context, createOpeningReveal(boundary, 0.16), materials.reveal, 'OpeningReveal_' + index);
    buildOpening(context, shape, opening, materials, index);
    previousEnd = end;
  });
  if (domainEnd > previousEnd) band(previousEnd, domainEnd, Math.max(2, Math.ceil((domainEnd - previousEnd) / tau * 48)),
    lower, upper, shape.radiusAt, materials.stem, 'StemWall_Final');
}

function buildOpening(context: BuildingContext, shape: HouseShape, opening: Opening, materials: OrganicMaterials, index: number) {
  const start = opening.angle - Math.PI - opening.halfAngle;
  const end = opening.angle - Math.PI + opening.halfAngle;
  const top = (angle: number) => topOf(opening, angle + Math.PI);
  const bottom = () => opening.bottom;
  const borderAngle = 0.055;
  const borderHeight = opening.door ? 0.11 : 0.09;
  const outerRadius = (height: number) => shape.radiusAt(height) + 0.045;
  const insetRadius = (height: number) => shape.radiusAt(height) - 0.075;
  const innerStart = start + borderAngle, innerEnd = end - borderAngle;
  const innerBottom = () => opening.bottom + borderHeight;
  const innerTop = (angle: number) => top(angle) - borderHeight;
  const name = opening.door ? 'Door' : 'Window_' + index;
  const add = (from: number, to: number, low: (angle: number) => number, high: (angle: number) => number,
    radius: (height: number) => number, material: Three.Material, label: string) =>
    addSurface(context, createRadialBand(from, to, 12, low, high, radius), material, name + '_' + label);
  add(start, innerStart, bottom, top, outerRadius, materials.trim, 'LeftTrim');
  add(innerEnd, end, bottom, top, outerRadius, materials.trim, 'RightTrim');
  add(innerStart, innerEnd, innerTop, top, outerRadius, materials.trim, 'ArchTrim');
  if (!opening.door) add(innerStart, innerEnd, bottom, innerBottom, outerRadius, materials.trim, 'Sill');
  add(innerStart, innerEnd, opening.door ? bottom : innerBottom, innerTop, insetRadius,
    opening.door ? materials.door : materials.glass, 'Inset');
  if (opening.door) {
    const height = opening.bottom + 0.86;
    const knob = radialPoint(end - 0.15, insetRadius(height) + 0.09, height);
    context.addPart(context.buildingGroup, new Three.SphereGeometry(0.065, 8, 6), context.materials.metal, [knob.x, knob.y, knob.z], [0, 0, 0], 'DoorHandle', false);
  } else {
    add(innerStart, innerEnd, innerBottom, innerTop, height => shape.radiusAt(height) - 0.16, materials.interior, 'Recess');
    const center = (innerStart + innerEnd) * 0.5;
    add(center - 0.018, center + 0.018, innerBottom, innerTop, outerRadius, materials.trim, 'Mullion');
    const rail = opening.bottom + 0.24;
    add(innerStart, innerEnd, () => rail, () => rail + 0.065, outerRadius, materials.trim, 'Crossbar');
  }
}

function capProfiles(shape: HouseShape, parameters: MushroomHouseParameters) {
  const { capRadius: radius, roofBase: base } = shape;
  const height = parameters.capHeight;
  const umbrella = parameters.capProfile === 'umbrella';
  const bell = parameters.capProfile === 'bell';
  const conical = parameters.capProfile === 'conical';
  const rim = base + (umbrella ? 0.08 : 0.16);
  const underside: ProfilePoint[] = [
    { radius: 0, height: base - 0.03 }, { radius: shape.radiusAt(base) * 0.86, height: base - 0.03 },
    { radius: radius * 0.72, height: base - 0.10 }, { radius: radius * 0.92, height: rim - 0.08 },
    { radius, height: rim },
  ];
  const crown: ProfilePoint[] = [
    { radius, height: rim }, { radius: radius * 0.995, height: rim + height * 0.13 },
    { radius: radius * 0.92, height: base + height * (umbrella ? 0.28 : bell ? 0.23 : conical ? 0.29 : 0.46) },
    { radius: radius * 0.77, height: base + height * (umbrella ? 0.48 : bell ? 0.54 : conical ? 0.40 : 0.69) },
    { radius: radius * 0.56, height: base + height * (umbrella ? 0.70 : bell ? 0.81 : conical ? 0.59 : 0.86) },
    { radius: radius * 0.30, height: base + height * (umbrella ? 0.89 : bell ? 0.96 : conical ? 0.79 : 0.96) },
    { radius: radius * 0.12, height: base + height * (conical ? 0.91 : 0.99) },
    { radius: 0, height: base + height },
  ];
  return { underside, crown };
}

function buildCap(context: BuildingContext, shape: HouseShape, parameters: MushroomHouseParameters, materials: OrganicMaterials) {
  const firstCapPart = context.buildingGroup.children.length;
  const { underside, crown } = capProfiles(shape, parameters);
  addSurface(context, createRadialProfile(underside), materials.underside, 'CapUnderside');
  addSurface(context, createRadialProfile(crown), materials.cap, 'MushroomCap');
  addSurface(context, createRadialProfile([
    { radius: shape.capRadius * 0.991, height: crown[0]!.height - 0.018 },
    { radius: shape.capRadius + 0.018, height: crown[0]!.height + 0.025 },
    { radius: shape.capRadius * 0.997, height: crown[0]!.height + 0.095 },
  ]), materials.rim, 'CapRolledRim');
  const gillCount = parameters.gillCount ?? 32;
  for (let index = 0; index < gillCount; index++) {
    const angle = index * tau / gillCount;
    const start = shape.radiusAt(shape.roofBase) + 0.035;
    const end = shape.capRadius * 0.93;
    const points = Array.from({ length: 6 }, (_, step) => {
      const radius = Three.MathUtils.lerp(start, end, step / 5);
      return radialPoint(angle + 0.045 * Math.sin(step / 5 * Math.PI), radius, sampleProfileHeight(underside, radius) - 0.025);
    });
    const curve = new Three.CatmullRomCurve3(points);
    context.addPart(context.buildingGroup, new Three.TubeGeometry(curve, 8, 0.035, 4, false), materials.gill,
      [0, 0, 0], [0, 0, 0], 'CapGill_' + index, false);
  }
  const random = createMushroomRandom(parameters.seed);
  const spotCount = parameters.spotDensity ?? 15;
  for (let index = 0; parameters.capSpots && index < spotCount; index++) {
    const angle = index * 2.399963 + random() * 0.14;
    const distance = shape.capRadius * (0.13 + 0.66 * Math.sqrt((index + 0.5) / spotCount));
    const radius = shape.capRadius * (0.035 + random() * 0.035) * Math.min(1, Math.sqrt(15 / Math.max(1, spotCount)));
    addSurface(context, createCapSpot(Math.sin(angle) * distance, Math.cos(angle) * distance, radius, crown, random() * tau), materials.spot, 'CapSpot_' + index);
  }
  for (const part of context.buildingGroup.children.slice(firstCapPart)) {
    if (part instanceof Three.Mesh) deformMushroomCap(part.geometry, shape.capRadius, parameters.capAsymmetry ?? 0.32, parameters.seed * 0.01);
  }
  if (parameters.chimney) buildChimney(context, shape, crown);
}

function buildGround(context: BuildingContext, shape: HouseShape) {
  const { addPart, buildingGroup: group, materials, parameters } = context;
  addPart(group, new Three.CylinderGeometry(shape.stemRadius * 1.10, shape.stemRadius * 1.14, foundationHeight, 48),
    materials.foundation, [0, foundationHeight / 2, 0], [0, 0, 0], 'MushroomFoundation', false);
  addPart(group, createBeveledBox(1.6, 0.15, 0.70, 0.045), materials.pavement,
    [0, 0.075, shape.radiusAt(foundationHeight) + 0.28], [0, 0, 0], 'EntranceStep');
  if (!parameters.showBase) return;
  const lotRadius = shape.capRadius + Math.max(0.8, parameters.basePadding);
  addPart(group, new Three.CylinderGeometry(lotRadius, lotRadius * 0.98, 0.19, 48), materials.grass, [0, -0.095, 0], [0, 0, 0], 'OrganicLawn', false);
  addPart(group, new Three.CylinderGeometry(lotRadius * 0.98, lotRadius * 0.96, 0.2, 48), materials.soil, [0, -0.29, 0], [0, 0, 0], 'OrganicEarth', false);
  const start = shape.radiusAt(foundationHeight) + 0.85;
  for (let index = 0, z = start; z < lotRadius - 0.28; index++, z += 0.55) {
    addPart(group, createBeveledBox(1.25, 0.06, 0.43, 0.08), materials.pavement,
      [Math.sin(index * 1.7) * 0.09, 0.03, z], [0, Math.sin(index) * 0.08, 0], 'GardenPath_' + index, false);
  }
  if (!parameters.showFoliage) return;
  for (let index = 0; index < 7; index++) {
    const angle = 0.7 + index * 0.77;
    const position = radialPoint(angle, shape.capRadius + 0.38, 0);
    const size = 0.32 + (index % 3) * 0.09;
    addPart(group, new Three.IcosahedronGeometry(size, 1), index % 2 ? materials.lightFoliage : materials.darkFoliage,
      [position.x, size * 0.72, position.z], [0, index, 0], 'GardenShrub_' + index, false);
    for (let flower = 0; flower < 3; flower++) {
      const x = position.x + Math.sin(flower * 2.1) * size * 0.55;
      const z = position.z + Math.cos(flower * 2.1) * size * 0.55;
      addPart(group, new Three.IcosahedronGeometry(0.085, 0), flower % 2 ? materials.yellowFlower : materials.pinkFlower,
        [x, size * 1.45, z], [0, flower, 0], 'GardenFlower_' + index + '_' + flower, false);
    }
  }
}

function buildLanterns(context: BuildingContext, shape: HouseShape) {
  const { addPart, buildingGroup: group, materials } = context;
  for (const side of [-1, 1]) {
    const angle = side * 0.56;
    const height = foundationHeight + 1.42;
    const position = radialPoint(angle, shape.radiusAt(height) + 0.20, height);
    addPart(group, new Three.CylinderGeometry(0.12, 0.15, 0.07, 6), materials.darkMetal, [position.x, height - 0.13, position.z], [0, angle, 0], 'LanternBase', false);
    addPart(group, new Three.CylinderGeometry(0.105, 0.11, 0.20, 6), materials.warmBulb, [position.x, height, position.z], [0, angle, 0], 'LanternGlow', false);
    addPart(group, new Three.ConeGeometry(0.16, 0.12, 6), materials.darkMetal, [position.x, height + 0.15, position.z], [0, angle, 0], 'LanternRoof', false);
    const support = radialPoint(angle, shape.radiusAt(height) + 0.08, height - 0.15);
    addPart(group, createBeveledBox(0.08, 0.08, 0.28, 0.015), materials.darkMetal, [support.x, support.y, support.z], [0, angle, 0], 'LanternBracket', false);
  }
}

export function buildMushroomHouse(context: BuildingContext, input: MushroomHouseParameters, createMaterial: CreateMaterial) {
  const parameters = normalizeMushroom(input);
  const shape = shapeFor(parameters);
  const materials = createOrganicMaterials(context, createMaterial, parameters);
  buildGround(context, shape);
  const groundParts = context.buildingGroup.children.length;
  buildStem(context, shape, planOpenings(shape, parameters.windowCount), materials);
  buildCap(context, shape, parameters, materials);
  if (parameters.lanterns) buildLanterns(context, shape);
  deformMushroomAssembly(context.buildingGroup, parameters, groundParts);
}

function buildChimney(context: BuildingContext, shape: HouseShape, crown: readonly ProfilePoint[]) {
  const { addPart, buildingGroup: group, materials } = context;
  const position = radialPoint(-1.2, shape.capRadius * 0.38, 0);
  const y = sampleProfileHeight(crown, Math.hypot(position.x, position.z));
  // Embed the stack in the crown; the cap deformation is zero this close to the center.
  addPart(group, createBeveledBox(0.46, 0.76, 0.46, 0.045), materials.foundation,
    [position.x, y + 0.20, position.z], [0, 0.2, 0], 'OrganicChimneyStack');
  addPart(group, createBeveledBox(0.58, 0.12, 0.58, 0.025), materials.accent,
    [position.x, y + 0.62, position.z], [0, 0.2, 0], 'OrganicChimneyCoping');
  addPart(group, new Three.CylinderGeometry(0.13, 0.13, 0.015, 12), materials.dark,
    [position.x, y + 0.69, position.z], [0, 0, 0], 'OrganicChimneyOpening', false);
}
