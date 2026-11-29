import * as Three from 'three';
import { createMushroomRandom } from '../model/mushroom-house';
import type { MushroomHouseParameters } from '../model/mushroom-house';
import type { MushroomDecoration } from '../model/mushroom-decoration';
import type { BuildingContext } from './parts';
import { fixtureWriter } from './mushroom-fixtures';
import { planGardenSockets } from './mushroom-sockets';
import { radialPoint,createRadialProfile,sampleProfileHeight,createCapSpot } from './mushroom-geometry';
import type { ProfilePoint } from './mushroom-geometry';
import type { CreateMaterial } from './materials';

export interface OrganicShape { stemRadius:number; stemHeight:number; capRadius:number; roofBase:number; radiusAt:(height:number)=>number }
export function buildGardenDecor(context:BuildingContext, shape:OrganicShape, p:MushroomHouseParameters,d:MushroomDecoration){
  if(!context.parameters.showBase || !d.gardenProps)return;
  const {mesh,box,tube}=fixtureWriter(context),m=context.materials;
  const sockets=planGardenSockets(p.seed,shape.capRadius,context.parameters.basePadding,d.density);
  const random=createMushroomRandom(p.seed^0x129);
  const at=(v:Three.Vector3,x:number,y:number,z:number)=>v.clone().add(new Three.Vector3(x,y,z));
  for(const [i,s] of sockets.entries()){
    const v=s.position;
    const kind=i%8;
    if(kind===0){
      mesh('PropBarrel',new Three.CylinderGeometry(.22,.24,.48,12),m.woodAccent,at(v,0,.24,0));
      for(const y of [.10,.38])mesh('BarrelHoop',new Three.CylinderGeometry(.245,.245,.05,12),m.darkMetal,at(v,0,y,0));
    }else if(kind===1){
      box('PropCrate',.48,.42,.46,m.woodAccent,at(v,0,.21,0),s.angle);
      for(const y of [.06,.37])box('CrateRail',.49,.06,.48,m.frame,at(v,0,y,0),s.angle);
    }else if(kind===2){
      box('PropBenchSeat',.65,.09,.28,m.woodAccent,at(v,0,.37,0),s.angle);
      for(const x of [-.22,.22])box('BenchLeg',.09,.34,.23,m.trunk,at(v,x,.17,0));
    }else if(kind===3){
      mesh('PropPlanter',new Three.CylinderGeometry(.25,.17,.30,10),m.foundation,at(v,0,.15,0));
      for(let j=0;j<4;j++)mesh('PlanterFlower',new Three.IcosahedronGeometry(.08,0),j%2?m.pinkFlower:m.yellowFlower,at(v,Math.sin(j*1.6)*.12,.36+random()*.10,Math.cos(j*1.6)*.12));
    }else if(kind===4){
      mesh('PropSignPost',new Three.CylinderGeometry(.035,.055,.85,7),m.trunk,at(v,0,.425,0));
      box('PropSign',.45,.22,.055,m.woodAccent,at(v,0,.72,0),s.angle);
    }else if(kind===5){
      for(let j=0;j<3;j++){
        const x=(j-1)*.17, height=.22+random()*.23;
        mesh('GardenMushroomStem',new Three.CylinderGeometry(.045,.065,height,8),m.wall,at(v,x,height/2,0));
        mesh('GardenMushroomCap',new Three.SphereGeometry(.14,12,6,0,Math.PI*2,0,Math.PI/2),m.roof,at(v,x,height,0));
      }
    }else if(kind===6){
      mesh('PropCrystal',new Three.OctahedronGeometry(.23),d.magic>.4?m.warmBulb:m.glass,at(v,0,.29,0)).scale.set(.65,1.35,.65);
      mesh('CrystalFoot',new Three.CylinderGeometry(.23,.28,.10,7),m.foundation,at(v,0,.05,0));
    }else {
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        tube('PropFern',[at(v,0,0,0),at(v,Math.sin(a)*.12,.24,Math.cos(a)*.12),at(v,Math.sin(a)*.26,.16,Math.cos(a)*.26)],.035,m.darkFoliage);
      }
    }
  }
}
export function buildWallNature(context:BuildingContext,shape:OrganicShape,p:MushroomHouseParameters,d:MushroomDecoration){
  const {mesh,tube}=fixtureWriter(context),m=context.materials;
  const random=createMushroomRandom(p.seed^0x391);
  const count=Math.round(d.moss*12);
  for(let i=0;i<count;i++){
    const angle=.7+i*2.399963, y=.24+random()*.25;
    const point=radialPoint(angle,shape.radiusAt(y)+.035,y);
    mesh('BaseMoss',new Three.IcosahedronGeometry(.15+random()*.10,0),m.darkFoliage,point).scale.set(1,.38,.6);
    if(i%3===0){
      const root=[radialPoint(angle,shape.radiusAt(.25)+.38,.04),radialPoint(angle+.08,shape.radiusAt(.3)+.13,.28),radialPoint(angle+.15,shape.radiusAt(.65)+.04,.66)];
      tube('OrganicRoot',root,.085,m.trunk);
    }
    if(i%4===0){
      const points=Array.from({length:5},(_,j)=>{const height=.34+j*.15;return radialPoint(angle+Math.sin(j)*.07,shape.radiusAt(height)+.06,height)});
      tube('IvyVine',points,.022,m.darkFoliage);
      for(const [j,v] of points.entries())mesh('IvyLeaf',new Three.IcosahedronGeometry(.09,0),m.lightFoliage,v.clone().add(new Three.Vector3(.03*(j%2?1:-1),.02,0))).scale.set(1,.62,.35);
    }
  }
}
export function buildCapNature(context:BuildingContext,shape:OrganicShape,p:MushroomHouseParameters,d:MushroomDecoration,crown:readonly ProfilePoint[]){
  const {addPart,buildingGroup:group,materials:m}=context;
  const random=createMushroomRandom(p.seed^0x7a5);
  const count=Math.round(d.moss*20);
  for(let i=0;i<count;i++){
    const angle=i*2.399963, r=shape.capRadius*(.52+random()*.32);
    const radius=.10+random()*.16;
    addPart(group,createCapSpot(Math.sin(angle)*r,Math.cos(angle)*r,radius,crown,random()*6),m.darkFoliage,[0,0,0],[0,0,0],'CapMoss_'+i,false,.45,true);
  }
}
export function buildOrganicExtensions(context:BuildingContext,shape:OrganicShape,d:MushroomDecoration,createMaterial:CreateMaterial){
  const {mesh,box,tube}=fixtureWriter(context),m=context.materials;
  if(d.awning){
    const y=.22+Math.min(2.15,shape.stemHeight*.84),r=shape.radiusAt(y);
    const leaf=createMaterial('#63854a',{textureKey:'fungalStem',roughness:.83,side:Three.DoubleSide});
    const geometry=new Three.SphereGeometry(.78,16,8,0,Math.PI*2,0,Math.PI/2);
    mesh('LeafAwning',geometry,leaf,new Three.Vector3(0,y,r+.23)).scale.set(1,.23,.65);
    for(const x of [-.49,.49])tube('AwningSupport',[new Three.Vector3(x,y-.30,r-.10),new Three.Vector3(x,y-.02,r+.45)],.035,m.trunk);
  }
  if(d.balcony){
    const height=Math.min(1.12,shape.stemHeight*.32), angle=-Math.PI/2;
    const r=shape.radiusAt(height)+.36;
    // A raised exterior viewing deck and access stairs, not an interior connection.
    const center=radialPoint(angle,r,height);
    box('OrganicBalconyDeck',.76,.14,1.25,m.woodAccent,center,angle+Math.PI/2);
    for(const z of [-.52,.52]){
      box('BalconyRailPost',.08,.65,.08,m.trunk,center.clone().add(new Three.Vector3(-.35,.33,z)));
    }
    box('BalconyRail',.08,.09,1.25,m.woodAccent,center.clone().add(new Three.Vector3(-.35,.67,0)));
    const steps=6;
    for(let i=0;i<steps;i++){
      const y=height*(i+1)/steps;
      box('OrganicAccessStep',.58,.12,.28,m.woodAccent,new Three.Vector3(center.x,y-.07,center.z+1.45-i*.25));
    }
    for(const z of [-.44,.44])tube('BalconyBrace',[center.clone().add(new Three.Vector3(.30,-.5,z)),center.clone().add(new Three.Vector3(-.29,-.08,z))],.055,m.trunk);
  }
  if(d.annex){
    // A decorative satellite volume on a stem, with no false claim of an interior.
    const angle=Math.PI*.7,r=shape.stemRadius+1.05;
    const center=radialPoint(angle,r,.68);
    mesh('SecondaryStem',new Three.CylinderGeometry(.45,.58,1.36,16),m.wall,center);
    const profile=[{radius:0,height:0},{radius:.90,height:.02},{radius:.83,height:.30},{radius:.51,height:.65},{radius:0,height:.78}];
    mesh('SecondaryCap',createRadialProfile(profile,24),m.roof,center.clone().add(new Three.Vector3(0,.63,0)));
    mesh('SecondaryWindow',new Three.SphereGeometry(.16,10,6),m.glass,center.clone().add(new Three.Vector3(0,.11,.45))).scale.set(1,1,.25);
  }
}
