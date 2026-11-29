import * as Three from 'three';
import { capAsymmetryRange, createMushroomRandom, normalizeMushroom, mushroomDetailSettings } from '../model/mushroom-house';
import type { MushroomHouseParameters } from '../model/mushroom-house';
import { createBeveledBox } from './geometry';
import { buildOrganicUpperFloor, buildRoomDivider } from './mushroom-interior';
import { createStainedMaterials, buildStainedGlass } from './mushroom-stained-glass';
import { applyMushroomPatina, applyRegionalPatina } from './mushroom-patina';
import { normalizeDecoration } from '../model/mushroom-decoration';
import type { MushroomDecoration } from '../model/mushroom-decoration';
import { fixtureWriter, buildOpeningOrnaments, buildStyledLantern, buildStyledChimney } from './mushroom-fixtures';
import { buildGardenDecor, buildWallNature, buildCapNature, buildOrganicExtensions } from './mushroom-garden';
import { deformMushroomAssembly } from './mushroom-deformation';
import type { CreateMaterial } from './materials';
import type { BuildingContext } from './parts';
import { createCapSpot, createOpeningReveal, createRadialBand, createRadialProfile, createRoofWindow, createDormer, deformMushroomCap, radialPoint, sampleProfileHeight } from './mushroom-geometry';
import type { ProfilePoint, RadialSample } from './mushroom-geometry';

const tau = Math.PI * 2;
const foundationHeight = 0.22;
interface Opening { angle: number; halfAngle: number; bottom: number; shoulder: number; rise: number; door: boolean; style: string; passage?: boolean; curtains?: boolean; flowerBox?: boolean }
interface HouseShape {
  stemRadius: number; stemHeight: number; roofBase: number; capRadius: number;
  radiusAt: (height: number) => number;
}
type OrganicMaterials = ReturnType<typeof createOrganicMaterials>;
type DetailSettings = typeof mushroomDetailSettings[keyof typeof mushroomDetailSettings];

function createOrganicMaterials(context: BuildingContext, createMaterial: CreateMaterial, parameters: MushroomHouseParameters, isNight: boolean) {
  const { colors } = context.parameters;
  const decor=normalizeDecoration(parameters.decoration);
  const glow=isNight ? decor.magic*.85 : decor.magic*.12;
  const finishes = {natural:'fungalCap',velvet:'fungalVelvet',weathered:'fungalWeathered',veined:'fungalVeined',scaled:'fungalScaled',fibrous:'fungalFibrous',moss:'fungalMoss'} as const;
  const finish = decor.wear>.6 ? 'weathered' : parameters.capFinish ?? 'natural';
  return {
    stained: createStainedMaterials(createMaterial,decor.stainedGlass,isNight),
    hardware: createMaterial(decor.doorHardware==='brass'?'#b08b49':'#403b37',{roughness:.42,metalness:.72}),
    hardwareStyle: decor.doorHardware,
    stem: createMaterial(colors.wall, { textureKey: 'fungalStem', roughness: 0.78, metalness: 0, bumpScale: 0.05 }),
    cap: createMaterial(colors.roof, { textureKey: finishes[finish], roughness: finish === 'natural' || finish === 'veined' ? 0.49 : 0.82, metalness: 0, bumpScale: 0.05 }),
    rim: createMaterial(new Three.Color(colors.roof).lerp(new Three.Color('#e4ae82'), 0.28), { textureKey: 'fungalCap', roughness: 0.72 }),
    gill: createMaterial(decor.magic>.5 ? '#76cfc8' : '#b6926d', { textureKey: 'fungalGill', roughness: 0.88, emissive:glow }),
    underside: createMaterial('#ecd8b6', { textureKey: 'fungalGill', roughness: 0.89 }),
    spot: createMaterial(decor.magic>.5 ? '#b5f6e6' : '#f2d9ad', { textureKey: 'fungalSpot', roughness: 0.87, bumpScale: 0.04, emissive:glow*.7 }),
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
  const x = Three.MathUtils.clamp((angle - opening.angle) / opening.halfAngle, -1, 1);
  const arc = Math.sqrt(Math.max(0,1-x*x));
  const style = opening.style;
  if (style === 'pointed' || style === 'gothic' || style === 'leaf') return opening.shoulder + opening.rise * (1-Math.abs(x));
  if (style === 'diamond') return opening.shoulder + opening.rise * (1-Math.abs(x));
  if (style === 'crooked') return opening.shoulder + opening.rise * arc + opening.rise * .24 * x;
  return opening.shoulder + opening.rise * arc;
}
function bottomOf(opening: Opening, angle: number) {
  const x = Three.MathUtils.clamp((angle-opening.angle)/opening.halfAngle,-1,1);
  const round = ['round','oval','rose','leaf','diamond'].includes(opening.style);
  if (!round) return opening.bottom;
  const arc = opening.style === 'diamond' || opening.style === 'leaf' ? 1-Math.abs(x) : Math.sqrt(Math.max(0,1-x*x));
  return opening.bottom + Math.max(0, opening.shoulder-opening.bottom-.22)*(1-arc);
}

function planOpenings(shape: HouseShape, count: number, decor: MushroomDecoration, baseY=foundationHeight, includeDoor=true): Opening[] {
  const doorWidth = Math.min(1.4 * decor.doorWidth, shape.stemRadius * 0.75);
  const doorHeight = Math.min(1.87 * decor.doorHeight, shape.stemHeight * .84);
  const door: Opening = { angle: Math.PI, halfAngle: doorWidth / (shape.stemRadius * 2),
    bottom: baseY, shoulder: baseY + doorHeight * .70, rise: doorHeight * .30, door: true, style: decor.door };
  // The door is positioned at +Z after shifting this ordered angular domain by pi.
  const spacing=tau/(count+1);
  const windows = Array.from({length:count},(_,index)=>{
    const override=decor.windows?.[index], size=override?.size??decor.windowSize;
    return {
      angle:Math.PI+(index+1)*spacing+(override?.offset??0),
      halfAngle:Math.min(.30,.52*size/shape.stemRadius,spacing*.30),
      bottom:baseY+shape.stemHeight*(.50-.13*size),
      shoulder:baseY+shape.stemHeight*.54,
      rise:shape.stemHeight*.13*size,door:false,style:override?.style??decor.window,
      curtains:override?.curtains,flowerBox:override?.flowerBox,
    };
  });
  return includeDoor?[door,...windows]:windows;
}

function buildStem(context: BuildingContext, shape: HouseShape, openings: Opening[], materials: OrganicMaterials, baseY=foundationHeight, indexOffset=0, detail:DetailSettings=mushroomDetailSettings.standard) {
  const lower = () => baseY;
  const upper = () => shape.roofBase;
  const interiorRadius = (height:number) => shape.radiusAt(height)-.16;
  const rotate = (angle: number) => angle - Math.PI;
  const band = (start: number, end: number, segments: number, bottom: (angle: number) => number,
    top: (angle: number) => number, radius: (height: number) => number, material: Three.Material, name: string, reverse = false) =>
    addSurface(context, createRadialBand(rotate(start), rotate(end), segments,
      angle => bottom(angle + Math.PI), angle => top(angle + Math.PI), radius, reverse, detail.rows), material, name);
  let previousEnd = openings[0]!.angle - openings[0]!.halfAngle;
  const domainEnd = previousEnd + tau;
  openings.forEach((opening, localIndex) => {
    const index=localIndex+indexOffset;
    const start = opening.angle - opening.halfAngle, end = opening.angle + opening.halfAngle;
    if (start > previousEnd + 1e-7) {
      const segments = Math.max(2, Math.ceil((start - previousEnd) / tau * detail.radial));
      band(previousEnd, start, segments, lower, upper, shape.radiusAt, materials.stem, 'StemWall_' + index);
      band(previousEnd,start,segments,lower,upper,interiorRadius,materials.reveal,'InnerWall_'+index,true);
    }
    const openingTop = (angle: number) => topOf(opening, angle);
    if (opening.bottom > baseY || ['round','leaf'].includes(opening.style)) {
      band(start, end, detail.opening, lower, angle => bottomOf(opening,angle), shape.radiusAt, materials.stem, 'SillWall_' + index);
      band(start,end,detail.opening,lower,angle=>bottomOf(opening,angle),interiorRadius,materials.reveal,'InnerSill_'+index,true);
    }
    band(start, end, detail.opening, openingTop, upper, shape.radiusAt, materials.stem, 'ArchWall_' + index);
    band(start,end,detail.opening,openingTop,upper,interiorRadius,materials.reveal,'InnerArch_'+index,true);
    const boundary: RadialSample[] = [];
    const sample = (angle: number, height: number) => ({ angle: rotate(angle), radius: shape.radiusAt(height), height });
    boundary.push(sample(start, bottomOf(opening,start)));
    for (let step = 0; step <= detail.opening; step++) {
      const angle = start + (end - start) * step / detail.opening;
      boundary.push(sample(angle, openingTop(angle)));
    }
    for (let step = detail.opening; step >= 0; step--) {
      const angle = start + (end-start)*step/detail.opening;
      boundary.push(sample(angle,bottomOf(opening,angle)));
    }
    addSurface(context, createOpeningReveal(boundary, 0.16), materials.reveal, 'OpeningReveal_' + index);
    buildOpening(context, shape, opening, materials, index,detail);
    if(!opening.passage)buildOpeningOrnaments(context, opening.style, opening.door, rotate(opening.angle), opening.halfAngle, opening.bottom, opening.shoulder+opening.rise, shape.radiusAt, index, opening.curtains, opening.flowerBox);
    previousEnd = end;
  });
  if (domainEnd > previousEnd) {
    const segments=Math.max(2,Math.ceil((domainEnd-previousEnd)/tau*detail.radial));
    band(previousEnd,domainEnd,segments,lower,upper,shape.radiusAt,materials.stem,'StemWall_Final_'+indexOffset);
    band(previousEnd,domainEnd,segments,lower,upper,interiorRadius,materials.reveal,'InnerWall_Final_'+indexOffset,true);
  }
}

function buildOpening(context: BuildingContext, shape: HouseShape, opening: Opening, materials: OrganicMaterials, index: number, detail:DetailSettings) {
  const start = opening.angle - Math.PI - opening.halfAngle;
  const end = opening.angle - Math.PI + opening.halfAngle;
  const top = (angle: number) => topOf(opening, angle + Math.PI);
  const bottom = (angle: number) => bottomOf(opening,angle+Math.PI);
  const borderAngle = Math.min(0.055, opening.halfAngle * .28);
  const borderHeight = opening.door ? 0.11 : 0.09;
  const outerRadius = (height: number) => shape.radiusAt(height) + 0.045;
  const insetRadius = (height: number) => shape.radiusAt(height) - 0.075;
  const innerStart = start + borderAngle, innerEnd = end - borderAngle;
  const innerBottom = (angle: number) => bottom(angle) + borderHeight;
  const innerTop = (angle: number) => top(angle) - borderHeight;
  const name = opening.passage ? 'AnnexPassage' : opening.door ? 'Door' : 'Window_' + index;
  const add = (from: number, to: number, low: (angle: number) => number, high: (angle: number) => number,
    radius: (height: number) => number, material: Three.Material, label: string) =>
    addSurface(context, createRadialBand(from, to, detail.opening, low, high, radius, false, detail.trimRows), material, name + '_' + label);
  add(start, innerStart, bottom, top, outerRadius, materials.trim, 'LeftTrim');
  add(innerEnd, end, bottom, top, outerRadius, materials.trim, 'RightTrim');
  add(innerStart, innerEnd, innerTop, top, outerRadius, materials.trim, 'ArchTrim');
  if(opening.passage)return;
  if (!opening.door || opening.style === 'round' || opening.style === 'leaf') add(innerStart, innerEnd, bottom, innerBottom, outerRadius, materials.trim, 'Sill');
  if(!opening.door&&materials.stained){
    buildStainedGlass(context,name,innerStart,innerEnd,innerBottom,innerTop,insetRadius,materials.stained);
  }else{
    add(innerStart, innerEnd, opening.door && opening.style !== 'round' && opening.style !== 'leaf' ? bottom : innerBottom, innerTop, insetRadius,
      opening.door ? materials.door : materials.glass, 'Inset');
  }
  if (opening.door) {
    const height = opening.bottom + Math.min(.86,(opening.shoulder+opening.rise-opening.bottom)*.48);
    const knob = radialPoint(innerEnd-(innerEnd-innerStart)*.20, insetRadius(height) + 0.09, height);
    context.addPart(context.buildingGroup, new Three.SphereGeometry(0.065, 12, 8), materials.hardware, [knob.x, knob.y, knob.z], [0, 0, 0], 'DoorHandle', false);
    if(materials.hardwareStyle!=='simple')buildDoorHardware(context,opening,shape,materials,innerStart,innerEnd);
  } else {
    add(innerStart, innerEnd, innerBottom, innerTop, height => shape.radiusAt(height) - 0.16, materials.interior, 'Recess');
    if(materials.stained)return;
    const center = (innerStart + innerEnd) * 0.5;
    const mullionHalf=Math.min(.018,(innerEnd-innerStart)*.15);
    add(center - mullionHalf, center + mullionHalf, innerBottom, innerTop, outerRadius, materials.trim, 'Mullion');
    const rail = (angle: number) => (innerBottom(angle)+innerTop(angle))*.5;
    add(innerStart, innerEnd, angle => rail(angle)-.025, angle => rail(angle)+.025, outerRadius, materials.trim, 'Crossbar');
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

function buildCap(context: BuildingContext, shape: HouseShape, parameters: MushroomHouseParameters, materials: OrganicMaterials, createMaterial: CreateMaterial) {
  const firstCapPart = context.buildingGroup.children.length;
  const { underside, crown } = capProfiles(shape, parameters);
  const detail=mushroomDetailSettings[parameters.detail??'standard'];
  const decor=normalizeDecoration(parameters.decoration);
  const skylight=decor.skylight;
  const dormer=decor.dormer?createDormer(crown,detail.radial):undefined;
  const roofWindow=dormer??(decor.roofWindow?createRoofWindow(crown,detail.radial):undefined);
  const skylightRadius=shape.capRadius*.12;
  if(skylight){
    const crownEdge=crown[crown.length-2]!;
    addSurface(context,createRadialProfile(underside.slice(1).length>0?[{radius:skylightRadius,height:shape.roofBase-.03},...underside.slice(1)]:underside,detail.radial),materials.underside,'CapUnderside');
    addSurface(context,createRadialProfile(crown.slice(0,-1),detail.radial,roofWindow?.omitCell),materials.cap,'MushroomCap');
    addSurface(context,createRadialProfile([{radius:skylightRadius,height:crownEdge.height},{radius:skylightRadius*.94,height:crownEdge.height+.035},{radius:skylightRadius*.82,height:crownEdge.height+.035}],detail.radial),materials.trim,'SkylightFrame');
    addSurface(context,createRadialProfile([{radius:skylightRadius*.84,height:crownEdge.height+.02},{radius:skylightRadius*.55,height:crownEdge.height+.10},{radius:0,height:crownEdge.height+.15}],detail.radial),materials.glass,'SkylightGlass');
  }else{
    addSurface(context, createRadialProfile(underside,detail.radial), materials.underside, 'CapUnderside');
    addSurface(context, createRadialProfile(crown,detail.radial,roofWindow?.omitCell), materials.cap, 'MushroomCap');
  }
  if(roofWindow){addSurface(context,roofWindow.frame,materials.trim,'RoofWindowFrame');addSurface(context,roofWindow.glass,materials.glass,'RoofWindowGlass');}
  if(dormer){addSurface(context,dormer.roof,materials.cap,'DormerRoof');addSurface(context,dormer.walls,materials.stem,'DormerWalls');}
  addSurface(context, createRadialProfile([
    { radius: shape.capRadius * 0.991, height: crown[0]!.height - 0.018 },
    { radius: shape.capRadius + 0.018, height: crown[0]!.height + 0.025 },
    { radius: shape.capRadius * 0.997, height: crown[0]!.height + 0.095 },
  ],detail.radial), materials.rim, 'CapRolledRim');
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
    context.addPart(context.buildingGroup, new Three.TubeGeometry(curve, detail.gillSteps, 0.035, detail.gillSides, false), materials.gill,
      [0, 0, 0], [0, 0, 0], 'CapGill_' + index, false);
  }
  const random = createMushroomRandom(parameters.seed);
  const spotCount = parameters.spotDensity ?? 15;
  for (let index = 0; parameters.capSpots && index < spotCount; index++) {
    const angle = index * 2.399963 + random() * 0.14;
    const distance = shape.capRadius * (0.13 + 0.66 * Math.sqrt((index + 0.5) / spotCount));
    const radius = shape.capRadius * (0.035 + random() * 0.035) * Math.min(1, Math.sqrt(15 / Math.max(1, spotCount)));
    if(roofWindow && Math.cos(angle)<-.80 && distance+radius>shape.capRadius*.50 && distance-radius<shape.capRadius*.83)continue;
    if(parameters.chimney){const chimney=radialPoint(decor.chimneyAngle??-1.2,shape.capRadius*.38,0);const spot=radialPoint(angle,distance,0);if(spot.distanceTo(chimney)<radius+.36)continue;}
    addSurface(context, createCapSpot(Math.sin(angle) * distance, Math.cos(angle) * distance, radius, crown, random() * tau), materials.spot, 'CapSpot_' + index);
  }
  buildCapNature(context,shape,parameters,normalizeDecoration(parameters.decoration),crown);
  for (const part of context.buildingGroup.children.slice(firstCapPart)) {
    if (part instanceof Three.Mesh) deformMushroomCap(part.geometry, shape.capRadius, parameters.capAsymmetry ?? capAsymmetryRange.defaultValue, parameters.seed * 0.01);
  }
  if (parameters.chimney) {
    const position = radialPoint(decor.chimneyAngle??-1.2, shape.capRadius*.38,0);
    position.y = sampleProfileHeight(crown,Math.hypot(position.x,position.z));
    buildStyledChimney(context, position, normalizeDecoration(parameters.decoration), parameters, createMaterial);
  }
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

function buildLanterns(context: BuildingContext, shape: HouseShape, decor: MushroomDecoration, createMaterial: CreateMaterial, isNight: boolean) {
  for (const side of [-1,1]) {
    const angle = side*(decor.lanternAngle??.56), height = foundationHeight+1.42;
    buildStyledLantern(context,radialPoint(angle,shape.radiusAt(height)+.20,height),angle,decor,createMaterial,isNight);
  }
}

export function buildMushroomHouse(context: BuildingContext, input: MushroomHouseParameters, createMaterial: CreateMaterial, isNight: boolean) {
  const parameters = normalizeMushroom(input);
  const shape = shapeFor(parameters);
  const detail=mushroomDetailSettings[parameters.detail??'standard'];
  const materials = createOrganicMaterials(context, createMaterial, parameters, isNight);
  const decor = normalizeDecoration(parameters.decoration);
  buildGround(context, shape);
  buildGardenDecor(context,shape,parameters,decor);
  const groundParts = context.buildingGroup.children.length;
  const secondFloor=decor.upperStorey===true&&shape.stemHeight>=4.8;
  const floorHeight=secondFloor?shape.stemHeight*.52:shape.stemHeight;
  const lowerShape={...shape,stemHeight:floorHeight,roofBase:foundationHeight+floorHeight};
  const openings=planOpenings(lowerShape,parameters.windowCount,decor);
  // Reserve an existing rear window slot for a full-height opening instead of intersecting two apertures.
  let annexAngle=Math.PI;
  if(decor.annex&&decor.bridge){
    const slot=openings.slice(1).reduce((best,item)=>Math.abs(item.angle-Math.PI*2)<Math.abs(best.angle-Math.PI*2)?item:best);
    annexAngle=slot.angle-Math.PI;
    slot.passage=true;slot.style='arched';slot.bottom=foundationHeight;
    const passageHeight=Math.min(1.95,lowerShape.stemHeight*.84);
    slot.shoulder=foundationHeight+passageHeight*.82;slot.rise=passageHeight*.18;
    slot.halfAngle=Math.min(tau/(parameters.windowCount+1)*.29,.56/shape.stemRadius);
  }
  buildStem(context,lowerShape,openings,materials,foundationHeight,0,detail);
  if(secondFloor){
    const upperShape={...shape,stemHeight:shape.stemHeight-floorHeight};
    const upperOpenings=planOpenings(upperShape,parameters.windowCount,decor,lowerShape.roofBase,false);
    buildStem(context,upperShape,upperOpenings,materials,lowerShape.roofBase,10,detail);
    openings.push(...upperOpenings);
    buildOrganicUpperFloor(context,shape.radiusAt(lowerShape.roofBase)-.17,lowerShape.roofBase,decor.interiorStairs===true&&shape.stemRadius>=1.9);
  }
  articulateDoor(context,lowerShape,openings[0]!,decor.doorOpening??0);
  buildCap(context, shape, parameters, materials, createMaterial);
  if (parameters.lanterns) buildLanterns(context, shape, decor, createMaterial, isNight);
  buildWallNature(context,shape,parameters,decor,openings.map(opening=>({angle:opening.angle-Math.PI,halfAngle:opening.halfAngle,bottom:opening.bottom,top:opening.shoulder+opening.rise})));
  buildOrganicExtensions(context,shape,decor,createMaterial);
  if(decor.roomDivider&&shape.stemRadius>=2.2)buildRoomDivider(context,lowerShape.radiusAt(lowerShape.roofBase)-.20,floorHeight,secondFloor&&decor.interiorStairs===true);
  if(decor.annex)buildHabitableAnnex(context,shape,decor,materials,annexAngle,detail);
  applyMushroomPatina(context.buildingGroup,materials.stem,materials.cap,shape.capRadius,shape.stemHeight,decor);
  applyRegionalPatina(context.buildingGroup,materials.stem,materials.cap,shape.capRadius,shape.stemHeight,decor,createMaterial);
  deformMushroomAssembly(context.buildingGroup, parameters, groundParts);
}


// Door panels are authored on the curved facade. Transform around the hinge in
// building coordinates before applying the common organic deformation.
function articulateDoor(context:BuildingContext,shape:HouseShape,opening:Opening,degrees:number){
  if(degrees<=0)return;
  const angle=opening.angle-Math.PI-opening.halfAngle;
  const pivot=radialPoint(angle,shape.radiusAt(opening.bottom)-.075,opening.bottom);
  const transform=new Three.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z)
    .multiply(new Three.Matrix4().makeRotationY(-degrees*Math.PI/180))
    .multiply(new Three.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
  for(const part of context.buildingGroup.children){
    if(part.name==='Door_Inset'||part.name==='DoorHandle'||part.name.startsWith('DoorHardware_')||/^DoorOrnament_(Glass|Rune|CenterSeam)$/.test(part.name)){
      part.updateMatrix();part.matrix.premultiply(transform);part.matrix.decompose(part.position,part.quaternion,part.scale);
    }
  }
}

function buildDoorHardware(context:BuildingContext,opening:Opening,shape:HouseShape,materials:OrganicMaterials,start:number,end:number){
  const {mesh,box,tube}=fixtureWriter(context);
  const height=opening.shoulder+opening.rise-opening.bottom;
  const at=(fraction:number,y:number,offset=.025)=>radialPoint(Three.MathUtils.lerp(start,end,fraction),shape.radiusAt(y)-.075+offset,y);
  for(const level of [.24,.61]){
    const y=opening.bottom+height*level;
    tube('DoorHardware_Strap',[at(.04,y),at(.18,y+.015),at(.36,y),at(.49,y-.025)],.028,materials.hardware);
    for(const fraction of [.08,.29,.45])mesh('DoorHardware_Rivet',new Three.SphereGeometry(.025,8,5),materials.hardware,at(fraction,y,.052));
  }
  const y=opening.bottom+height*.44,angle=Three.MathUtils.lerp(start,end,.78);
  box('DoorHardware_LockPlate',.11,.18,.025,materials.hardware,at(.78,y,.035),angle);
  mesh('DoorHardware_Keyhole',new Three.SphereGeometry(.022,8,6),context.materials.dark,at(.78,y-.025,.055)).scale.set(.6,1.25,.35);
}

/** Build a hollow single-room annex with the same aperture generator as the main house. */
function buildHabitableAnnex(context:BuildingContext,shape:HouseShape,decor:MushroomDecoration,materials:OrganicMaterials,angle:number,detail:DetailSettings){
  const radius=decor.annexRadius??1.3,height=decor.annexHeight??2.5;
  const roofRadius=radius+.50;
  // Conservative horizontal separation between roof envelopes, including bends.
  const distance=shape.capRadius+roofRadius+.65;
  const center=radialPoint(angle,distance,0);
  const annexShape:HouseShape={stemRadius:radius,stemHeight:height,roofBase:foundationHeight+height,capRadius:roofRadius,
    radiusAt:y=>radius*(1.03-.10*Three.MathUtils.clamp((y-foundationHeight)/height,0,1))};
  const first=context.buildingGroup.children.length;
  const {mesh,box,tube}=fixtureWriter(context),m=context.materials;
  mesh('Foundation',new Three.CylinderGeometry(radius*1.07,radius*1.10,foundationHeight-.06,40),m.foundation,new Three.Vector3(0,(foundationHeight-.06)/2,0));
  mesh('Floor',new Three.CylinderGeometry(radius-.09,radius-.09,.06,40),m.woodAccent,new Three.Vector3(0,foundationHeight-.03,0));
  const openings=planOpenings(annexShape,2,{...decor,door:'arched',window:'round',doorWidth:1.15,doorHeight:1,windowSize:.85,windows:[]});
  openings[0]!.passage=decor.bridge===true;
  // The portal faces the main house, and its threshold shares the bridge level.
  buildStem(context,annexShape,openings,materials,foundationHeight,0,detail);
  const base=annexShape.roofBase;
  addSurface(context,createRadialProfile([{radius:roofRadius,height:base},{radius:roofRadius*.93,height:base+.35},{radius:roofRadius*.62,height:base+.78},{radius:roofRadius*.27,height:base+.98},{radius:0,height:base+1.03}],detail.radial),materials.cap,'Cap');
  addSurface(context,createRadialProfile([{radius:0,height:base-.04},{radius:radius*.90,height:base-.04},{radius:roofRadius,height:base}],detail.radial),materials.underside,'Underside');
  if(!decor.bridge)box('EntranceStep',.86,.14,.40,m.pavement,new Three.Vector3(0,.07,annexShape.radiusAt(foundationHeight)+.16));
  const transform=new Three.Matrix4().makeTranslation(center.x,0,center.z).multiply(new Three.Matrix4().makeRotationY(angle+Math.PI));
  for(const part of context.buildingGroup.children.slice(first)){
    part.name='Secondary'+part.name;
    part.updateMatrix();part.matrix.premultiply(transform);part.matrix.decompose(part.position,part.quaternion,part.scale);
  }
  if(!decor.bridge)return;
  const start=shape.radiusAt(foundationHeight)-.12;
  const end=distance-annexShape.radiusAt(foundationHeight)+.12;
  const length=end-start,steps=Math.max(4,Math.ceil(length/.25));
  const width=Math.min(.74,radius*.58);
  // Continuous deck is flush with both foundations. The supports reach the ground.
  for(let n=0;n<steps;n++)box('AnnexBridgePlank',width,.10,length/steps+.012,m.woodAccent,radialPoint(angle,start+(n+.5)*length/steps,foundationHeight-.05),angle);
  for(const sign of [-1,1]){
    const lateral=new Three.Vector3(Math.cos(angle)*sign*(width/2-.045),0,-Math.sin(angle)*sign*(width/2-.045));
    const points=Array.from({length:9},(_,n)=>radialPoint(angle,start+.23+(length-.46)*n/8,foundationHeight+.69).add(lateral));
    tube('AnnexBridgeRope',points,.035,m.trunk);
    const posts=Math.max(2,Math.ceil(length/.85));
    for(let n=0;n<=posts;n++){
      const p=radialPoint(angle,start+.23+(length-.46)*n/posts,foundationHeight+.30).add(lateral);
      box('BridgePost',.065,.70,.065,m.trunk,p,angle);
      box('BridgeSupport',.11,foundationHeight,.11,m.foundation,p.clone().setY(foundationHeight/2),angle);
    }
  }
}
