import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Three from 'three';
import { generateBuilding, disposeBuildingGeometry, getBuildingStatistics } from '../src/building/generate';
import { serializeRecipe, serializeWavefrontObject } from '../src/export/serialize';
import { copyPreset } from '../src/model/presets';
import { createInitialState } from '../src/model/studio';
import { mushroomDefaults, mushroomRanges, normalizeMushroom } from '../src/model/mushroom-house';
import { randomizeBuilding } from '../src/model/randomize';
import { isAssetMesh } from '../src/building/parts';

function inspect(profile: 'rounded' | 'umbrella' | 'bell' | 'conical', extreme: 'min' | 'max' | 'default') {
  const parameters = copyPreset('mushroomHouse');
  assert.ok(parameters.mushroom);
  const input = { ...parameters.mushroom, capProfile: profile };
  if (extreme !== 'default') {
    for (const key of Object.keys(mushroomRanges) as (keyof typeof mushroomRanges)[]) input[key] = mushroomRanges[key][extreme];
  }
  parameters.mushroom = input;
  const material = new Three.MeshBasicMaterial();
  const groups = generateBuilding(parameters, false, () => material);
  try {
    const names: string[] = [];
    groups.buildingGroup.traverse(object => {
      if (!isAssetMesh(object)) return;
      names.push(object.name);
      const geometry = object.geometry;
      const positions = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      const uv = geometry.getAttribute('uv');
      assert.equal(positions.count, normal.count);
      assert.equal(positions.count, uv.count);
      for (const value of Array.from(positions.array)) assert.ok(Number.isFinite(value), object.name);
      for (const value of Array.from(normal.array)) assert.ok(Number.isFinite(value), object.name);
      for (const value of Array.from(uv.array)) assert.ok(Number.isFinite(value), object.name);
      if (object.name === 'MushroomCap' || object.name.startsWith('StemWall') || object.name.startsWith('ArchWall')) {
        for (let i = 0; i < positions.count; i += 3) {
          const a = new Three.Vector3().fromBufferAttribute(positions, i);
          const b = new Three.Vector3().fromBufferAttribute(positions, i + 1);
          const c = new Three.Vector3().fromBufferAttribute(positions, i + 2);
          assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-12, object.name);
        }
      }
    });
    assert.ok(names.includes('MushroomCap'));
    assert.ok(names.includes('CapUnderside'));
    assert.equal(names.includes('OrganicChimneyStack'), input.chimney === true);
    assert.ok(names.includes('Door_Inset'));
    assert.equal(names.filter(name => /^Window_\d+_Inset$/.test(name)).length, input.windowCount);
    assert.equal(names.filter(name => name.startsWith('OpeningReveal_')).length, input.windowCount + 1);
    const stats = getBuildingStatistics(groups.buildingGroup);
    assert.ok(stats.triangles > 1000 && stats.triangles < 120000, String(stats.triangles));
    const bounds = new Three.Box3().setFromObject(groups.buildingGroup);
    assert.ok(bounds.max.y > input.stemHeight);
    const recipe = JSON.parse(serializeRecipe(parameters, createInitialState().shader));
    assert.equal(recipe.generatorId, 'mushroomHouse');
    assert.equal(recipe.generatorVersion, 9);
    assert.deepEqual(recipe.params.mushroom, input);
    const obj = serializeWavefrontObject(groups.buildingGroup, 'mushroomHouse', new Date(0));
    assert.ok(obj.includes('o MushroomCap'));
    assert.ok(!obj.includes('NaN'));
    return obj;
  } finally {
    disposeBuildingGeometry(groups.buildingGroup, groups.smokeGroup);
    material.dispose();
  }
}

test('casa-cogumelo: perfis, extremos, vãos, UV e exportação', () => {
  for (const profile of ['rounded', 'umbrella', 'bell', 'conical'] as const) {
    for (const extreme of ['min', 'default', 'max'] as const) inspect(profile, extreme);
  }
});

test('casa-cogumelo: geração determinística e cópias independentes', () => {
  assert.equal(inspect('rounded', 'default'), inspect('rounded', 'default'));
  const first = copyPreset('mushroomHouse');
  const second = copyPreset('mushroomHouse');
  assert.ok(first.mushroom && second.mushroom);
  first.mushroom.stemHeight = 4.5;
  assert.equal(second.mushroom.stemHeight, mushroomDefaults.stemHeight);
  assert.equal(copyPreset('modernHouse').mushroom, undefined);
  for (const random of [() => 0, () => 0.999999]) {
    const result = randomizeBuilding(second, random);
    assert.ok(result.mushroom);
    assert.deepEqual(result.mushroom, normalizeMushroom(result.mushroom));
    assert.equal(result.floors, 1);
    assert.notEqual(result.mushroom, second.mushroom);
  }
});

test('preview initial state can select the organic preset without changing the default', () => {
  assert.equal(createInitialState().activePreset, 'modernHouse');
  assert.equal(createInitialState('mushroomHouse').activePreset, 'mushroomHouse');
  assert.ok(createInitialState('mushroomHouse').parameters.mushroom);
});

import { deformOrganicPoint } from '../src/building/mushroom-deformation';

test('bend, escala e torção preservam a base e deslocam o topo', () => {
  const parameters = { ...mushroomDefaults, bendX: 0.25, bendZ: -0.2, widthScale: 2, depthScale: 1.5, twist: 6 };
  assert.deepEqual(deformOrganicPoint(new Three.Vector3(1, 0.22, 2), parameters, false).toArray(), [2, 0.22, 3]);
  assert.deepEqual(deformOrganicPoint(new Three.Vector3(0, 10, 0), parameters, false).toArray(), [0.25, 10, -0.2]);
  assert.deepEqual(deformOrganicPoint(new Three.Vector3(0, 10, 0), parameters, true).toArray(), [0, 10, 0]);
});

import { decorationOptions, normalizeDecoration, mushroomThemes } from '../src/model/mushroom-decoration';
import { planGardenSockets } from '../src/building/mushroom-sockets';
test('decoração: temas e sockets determinísticos com entrada reservada',()=>{
  const a=planGardenSockets(42,3,2.4,1),b=planGardenSockets(42,3,2.4,1);
  assert.deepEqual(a,b);assert.ok(a.length>0);
  for(const [i,s] of a.entries()){assert.ok(!(s.position.z>0&&Math.abs(s.position.x)<.95));for(const other of a.slice(i+1))assert.ok(s.position.distanceTo(other.position)>=s.clearance+other.clearance);}
  assert.equal(planGardenSockets(42,3,2,0).length,0);
  for(const theme of decorationOptions.theme){const preset=mushroomThemes[theme];assert.equal(normalizeDecoration({...preset.decoration,theme}).theme,theme);}
});
test('decoração: todas as variantes de vãos e acessórios produzem malha exportável',()=>{
  const material=new Three.MeshBasicMaterial();
  try{
    for(let i=0;i<9;i++){
      const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);
      p.mushroom.decoration=normalizeDecoration({door:decorationOptions.door[i%9],window:decorationOptions.window[i%9],lantern:decorationOptions.lantern[i%6],chimney:decorationOptions.chimney[i%6],density:.5,moss:.4,magic:.8,balcony:true,awning:true,annex:true,smoke:true});
      const result=generateBuilding(p,true,()=>material);
      try{assert.ok(result.smokePuffs.length===5);assert.ok(result.buildingGroup.getObjectByName('OrganicBalconyDeck'));assert.ok(result.buildingGroup.getObjectByName('SecondaryCap'));const obj=serializeWavefrontObject(result.buildingGroup,'mushroomHouse',new Date(0));assert.ok(!obj.includes('NaN'));assert.ok(!obj.includes('OrganicSmoke'));}
      finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);}
    }
  }finally{material.dispose();}
});

import { createMushroomRandom, randomizeMushroom } from '../src/model/mushroom-house';
import { deformMushroomCap } from '../src/building/mushroom-geometry';

test('contorções suaves: receitas antigas são limitadas e sorteio é conservador', () => {
  const normalized = normalizeMushroom({ ...mushroomDefaults, bendX: 1.5, bendZ: -1.5, twist: 25, capAsymmetry: .7 });
  assert.equal(normalized.bendX, .25); assert.equal(normalized.bendZ, -.25);
  assert.equal(normalized.twist, 6); assert.equal(normalized.capAsymmetry, .22);
  for (let seed = 0; seed < 100; seed++) {
    const result = randomizeMushroom(mushroomDefaults, createMushroomRandom(seed));
    assert.ok(Math.abs(result.bendX ?? 0) <= .1);
    assert.ok(Math.abs(result.bendZ ?? 0) <= .1);
    assert.ok(Math.abs(result.twist ?? 0) <= 3);
    assert.ok((result.capAsymmetry ?? 0) <= .12);
    assert.ok(Math.abs((result.widthScale ?? 1) - (result.depthScale ?? 1)) <= .151);
  }
  const geometry = new Three.SphereGeometry(8.5, 16, 8);
  try {
    const before = geometry.getAttribute('position').clone();
    deformMushroomCap(geometry, 8.5, .22, 1);
    const after = geometry.getAttribute('position');
    for(let index=0;index<after.count;index++) assert.ok(Math.abs(after.getY(index)-before.getY(index)) <= .122);
  } finally { geometry.dispose(); }
});

test('casa isolada: janelas individuais, claraboia e ornamentos anexados',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);assert.equal(p.showBase,false);
  p.mushroom.decoration=normalizeDecoration({skylight:true,windows:[{style:'rose',size:1.2,offset:.1,curtains:true,flowerBox:true}]});
  const material=new Three.MeshBasicMaterial();const result=generateBuilding(p,false,()=>material);
  try{assert.ok(result.buildingGroup.getObjectByName('SkylightGlass'));assert.ok(result.buildingGroup.getObjectByName('WindowOrnament_1_FlowerBox'));assert.ok(result.buildingGroup.getObjectByName('WindowOrnament_1_Curtain'));assert.ok(!result.buildingGroup.getObjectByName('OrganicLawn'));}
  finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

test('janela de cobertura e acessos anexados',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.decoration=normalizeDecoration({roofWindow:true,balcony:true,spiralStairs:true,annex:true,bridge:true,smoke:true,smokeDensity:.8});
  const material=new Three.MeshBasicMaterial();const result=generateBuilding(p,false,()=>material);
  try{for(const name of ['RoofWindowGlass','RoofWindowFrame','OrganicBalconyDeck','StairSupport','AnnexBridgePlank'])assert.ok(result.buildingGroup.getObjectByName(name),name);assert.equal(result.smokePuffs.length,8);}
  finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

test('segundo pavimento e porta articulada preservam aberturas',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.stemHeight=5.2;p.mushroom.decoration=normalizeDecoration({upperStorey:true,doorOpening:55});
  const material=new Three.MeshBasicMaterial();const result=generateBuilding(p,false,()=>material);
  try{assert.ok(result.buildingGroup.getObjectByName('OrganicSecondFloor'));assert.ok(result.buildingGroup.getObjectByName('Window_10_Inset'));assert.ok(result.buildingGroup.getObjectByName('InnerWall_10')||result.buildingGroup.getObjectByName('InnerArch_10'));const door=result.buildingGroup.getObjectByName('Door_Inset');assert.ok(door);assert.ok(Math.abs(door.rotation.y)>.5);}
  finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

test('mansarda volumétrica e escada interna com abertura na laje',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.stemHeight=5.5;
  p.mushroom.decoration=normalizeDecoration({dormer:true,upperStorey:true,interiorStairs:true});
  const material=new Three.MeshBasicMaterial();const result=generateBuilding(p,false,()=>material);
  try{
    for(const name of ['DormerRoof','DormerWalls','RoofWindowGlass','InteriorStairColumn','InteriorStairTread_0','UpperFloorGuard','OrganicSecondFloor'])assert.ok(result.buildingGroup.getObjectByName(name),name);
    const floor=result.buildingGroup.getObjectByName('OrganicSecondFloor');assert.ok(floor instanceof Three.Mesh);
    const positions=floor.geometry.getAttribute('position');for(let i=0;i<positions.count;i++)assert.ok(Math.hypot(positions.getX(i),positions.getZ(i))>.6);
  }finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

import {samplePatina} from '../src/building/mushroom-patina';
test('pátina localizada e determinística preserva materiais e UVs',()=>{
  const decoration=normalizeDecoration({moss:1,wear:1});
  assert.deepEqual(samplePatina(1,.22,1,3,3,decoration),samplePatina(1,.22,1,3,3,decoration));
  assert.deepEqual(samplePatina(1,.22,1,3,3,normalizeDecoration({moss:0,wear:0})),{moss:0,rain:0});
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.decoration=decoration;
  const materials:Three.Material[]=[];const result=generateBuilding(p,false,()=>{const m=new Three.MeshStandardMaterial();materials.push(m);return m;});
  try{const cap=result.buildingGroup.getObjectByName('MushroomCap');assert.ok(cap instanceof Three.Mesh);assert.ok((Array.isArray(cap.material)?cap.material:[cap.material]).every(material=>material.vertexColors));assert.equal(cap.geometry.getAttribute('color').count,cap.geometry.getAttribute('position').count);assert.ok(Array.from(cap.geometry.getAttribute('color').array).some(value=>typeof value==='number'&&value<.99));}
  finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);materials.forEach(material=>material.dispose());}
});

test('vitral geométrico e ferragens acompanham a porta articulada',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.decoration=normalizeDecoration({stainedGlass:'jewel',doorHardware:'brass',doorOpening:45});
  const material=new Three.MeshBasicMaterial();const result=generateBuilding(p,false,()=>material);
  try{for(const name of ['Window_1_StainedPane_0','Window_1_Leadwork','DoorHardware_Strap','DoorHardware_LockPlate'])assert.ok(result.buildingGroup.getObjectByName(name),name);
    const strap=result.buildingGroup.getObjectByName('DoorHardware_Strap');assert.ok(strap);assert.ok(Math.abs(strap.rotation.y)>.5);
  }finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

test('pátina regional agrupa triângulos sem alterar posições nem UVs',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.decoration=normalizeDecoration({moss:1,wear:1});
  const materials:Three.Material[]=[];const result=generateBuilding(p,false,()=>{const m=new Three.MeshStandardMaterial();materials.push(m);return m;});
  try{
    let grouped=0;
    result.buildingGroup.traverse(object=>{
      if(!isAssetMesh(object)||!Array.isArray(object.material))return;
      grouped++;
      const g=object.geometry;assert.ok(g.index);
      assert.equal(g.groups.reduce((total,group)=>total+group.count,0),g.index.count);
      assert.equal(g.index.count,g.getAttribute('position').count);
      assert.equal(g.getAttribute('uv').count,g.getAttribute('position').count);
      assert.equal(new Set(Array.from(g.index.array)).size,g.index.count);
    });
    assert.ok(grouped>0);
  }finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);materials.forEach(material=>material.dispose());}
});

test('anexo com paredes ocas, vãos reais, piso e passagem em ambos os volumes',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);p.mushroom.stemRadius=2.5;
  p.mushroom.decoration=normalizeDecoration({annex:true,bridge:true,roomDivider:true});
  const material=new Three.MeshBasicMaterial();const result=generateBuilding(p,false,()=>material);
  try{
    for(const name of ['AnnexPassage_ArchTrim','SecondaryAnnexPassage_ArchTrim','SecondaryFloor','SecondaryCap','SecondaryInnerWall_1','AnnexBridgePlank','BridgeSupport','InteriorRoomDivider'])assert.ok(result.buildingGroup.getObjectByName(name),name);
    assert.ok(!result.buildingGroup.getObjectByName('AnnexPassage_Inset'));
    assert.ok(!result.buildingGroup.getObjectByName('SecondaryAnnexPassage_Inset'));
    assert.equal(result.buildingGroup.children.filter(o=>/^Window_\d+_Inset$/.test(o.name)).length,p.mushroom.windowCount-1);
    const obj=serializeWavefrontObject(result.buildingGroup,'mushroomHouse',new Date(0));assert.ok(!obj.includes('NaN'));
  }finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

test('os portais do anexo deixam uma linha de passagem livre na altura do tronco',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);
  p.mushroom.decoration=normalizeDecoration({annex:true,bridge:true,roomDivider:false});
  const material=new Three.MeshBasicMaterial({side:Three.DoubleSide});const result=generateBuilding(p,false,()=>material);
  try{
    result.buildingGroup.updateMatrixWorld(true);
    const floor=result.buildingGroup.getObjectByName('SecondaryFloor');assert.ok(floor);
    const center=floor.getWorldPosition(new Three.Vector3());
    const distance=Math.hypot(center.x,center.z);
    const direction=new Three.Vector3(center.x,0,center.z).normalize();
    const ray=new Three.Raycaster(new Three.Vector3(0,1.1,0),direction,.1,distance-.05);
    const walls=result.buildingGroup.children.filter(o=>/^(Secondary)?(StemWall|InnerWall|SillWall|InnerSill|ArchWall|InnerArch|OpeningReveal)/.test(o.name));
    assert.equal(ray.intersectObjects(walls,false).length,0,'a passagem central deve estar livre de paredes');
  }finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);material.dispose();}
});

import { compactGeometry } from '../src/export/compact-geometry';
test('níveis de detalhe reduzem triângulos mantendo elementos arquitetônicos',()=>{
  const p=copyPreset('mushroomHouse');assert.ok(p.mushroom);
  p.mushroom.decoration=normalizeDecoration({annex:true,bridge:true,dormer:true});
  const material=new Three.MeshBasicMaterial(),counts:number[]=[];
  try{for(const detail of ['compact','standard','high'] as const){
    p.mushroom.detail=detail;const result=generateBuilding(p,false,()=>material);
    try{counts.push(getBuildingStatistics(result.buildingGroup).triangles);for(const name of ['MushroomCap','Door_Inset','DormerRoof','SecondaryCap','AnnexBridgePlank'])assert.ok(result.buildingGroup.getObjectByName(name),name);}
    finally{disposeBuildingGeometry(result.buildingGroup,result.smokeGroup);}
  }assert.ok(counts[0]!<counts[1]!&&counts[1]!<counts[2]!,JSON.stringify(counts));}
  finally{material.dispose();}
});
test('compactação preserva atributos, grupos, faces e costuras UV',()=>{
  const source=new Three.PlaneGeometry(1,1).toNonIndexed();
  source.addGroup(0,3,0);source.addGroup(3,3,1);
  const compact=compactGeometry(source);
  try{assert.ok(compact.getAttribute('position').count<source.getAttribute('position').count);assert.equal(compact.index?.count,6);assert.deepEqual(compact.groups,source.groups);
    for(const name of Object.keys(source.attributes)){
      const expected=source.getAttribute(name),actual=compact.getAttribute(name);
      for(let i=0;i<expected.count;i++)for(let c=0;c<expected.itemSize;c++)assert.equal(actual.array[compact.index!.getX(i)*actual.itemSize+c],expected.array[i*expected.itemSize+c]);
    }
  }finally{source.dispose();compact.dispose();}
});
