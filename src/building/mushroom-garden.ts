import * as Three from 'three';
import { createMushroomRandom } from '../model/mushroom-house';
import type { MushroomHouseParameters } from '../model/mushroom-house';
import type { MushroomDecoration } from '../model/mushroom-decoration';
import type { BuildingContext } from './parts';
import { fixtureWriter } from './mushroom-fixtures';
import { isWallSocketClear, planGardenSockets } from './mushroom-sockets';
import { radialPoint,createRadialProfile,createCapSpot } from './mushroom-geometry';
import type { WallReservation } from './mushroom-sockets';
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
    const kind=(i+Math.floor(random()*18))%18;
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
    }else if(kind===7){
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        tube('PropFern',[at(v,0,0,0),at(v,Math.sin(a)*.12,.24,Math.cos(a)*.12),at(v,Math.sin(a)*.26,.16,Math.cos(a)*.26)],.035,m.darkFoliage);
      }
    }else if(kind===8){
      mesh('PropBucket',new Three.CylinderGeometry(.19,.14,.27,12),m.woodAccent,at(v,0,.135,0));
      const points=Array.from({length:9},(_,j)=>at(v,Math.cos(j*Math.PI/8)*.18,.27+Math.sin(j*Math.PI/8)*.20,0));
      tube('BucketHandle',points,.018,m.darkMetal);
    }else if(kind===9){
      mesh('PropBasket',new Three.CylinderGeometry(.24,.18,.18,12),m.woodAccent,at(v,0,.09,0));
      for(let j=0;j<5;j++)mesh('BasketFruit',new Three.IcosahedronGeometry(.067,0),m.pinkFlower,at(v,Math.sin(j*1.3)*.12,.19,Math.cos(j*1.3)*.12));
    }else if(kind===10){
      for(let j=0;j<5;j++){
        const x=(j%3-1)*.14,y=.075+Math.floor(j/3)*.12;
        const log=mesh('PropFirewood',new Three.CylinderGeometry(.065,.075,.42,7),m.trunk,at(v,x,y,0));
        log.rotation.x=Math.PI/2;
      }
    }else if(kind===11){
      mesh('PropCauldron',new Three.SphereGeometry(.24,12,8),m.darkMetal,at(v,0,.25,0)).scale.set(1,.8,1);
      mesh('CauldronRim',new Three.TorusGeometry(.19,.035,6,16),m.darkMetal,at(v,0,.39,0)).rotation.x=Math.PI/2;
      mesh('PotionSurface',new Three.CylinderGeometry(.17,.17,.012,16),m.warmBulb,at(v,0,.395,0));
    }else if(kind===12){
      for(let j=0;j<3;j++){
        const q=at(v,(j-1)*.13,.11,0);
        mesh('PropPotion',new Three.SphereGeometry(.09,10,6),j%2?m.glass:m.warmBulb,q);
        mesh('PotionNeck',new Three.CylinderGeometry(.035,.045,.10,8),m.glass,at(q,0,.10,0));
        mesh('PotionCork',new Three.CylinderGeometry(.042,.042,.04,8),m.trunk,at(q,0,.16,0));
      }
    }else if(kind===13){
      mesh('PropMailboxPost',new Three.CylinderGeometry(.035,.055,.65,8),m.trunk,at(v,0,.325,0));
      box('PropMailbox',.28,.22,.34,m.woodAccent,at(v,0,.73,0),s.angle);
      box('MailboxFlag',.05,.12,.08,m.pinkFlower,at(v,.14,.85,0));
    }else if(kind===14){
      mesh('PropWell',new Three.CylinderGeometry(.28,.30,.35,14,1,true),m.foundation,at(v,0,.175,0));
      mesh('WellRim',new Three.TorusGeometry(.25,.045,6,16),m.accent,at(v,0,.35,0)).rotation.x=Math.PI/2;
      mesh('WellWater',new Three.CylinderGeometry(.23,.23,.015,16),m.glass,at(v,0,.15,0));
    }else if(kind===15){
      box('PropTableTop',.54,.08,.40,m.woodAccent,at(v,0,.42,0));
      for(const x of [-.19,.19])for(const z of [-.14,.14])box('TableLeg',.055,.38,.055,m.trunk,at(v,x,.19,z));
      box('PropBook',.19,.055,.14,m.roof,at(v,0,.49,0));
    }else if(kind===16){
      mesh('PropWateringCan',new Three.CylinderGeometry(.15,.17,.23,10),m.darkMetal,at(v,0,.115,0));
      tube('WateringSpout',[at(v,.12,.12,0),at(v,.24,.20,0),at(v,.32,.32,0)],.034,m.darkMetal);
      tube('WateringHandle',[at(v,-.12,.07,0),at(v,-.23,.16,0),at(v,-.12,.23,0)],.023,m.darkMetal);
    }else{
      mesh('PropRuneStone',new Three.IcosahedronGeometry(.25,0),m.foundation,at(v,0,.22,0)).scale.set(.65,1.3,.65);
      mesh('RuneInset',new Three.OctahedronGeometry(.065),m.warmBulb,at(v,0,.31,.15));
    }
  }
}
export function buildWallNature(context:BuildingContext,shape:OrganicShape,p:MushroomHouseParameters,d:MushroomDecoration,reservations:readonly WallReservation[]=[]){
  const {mesh,tube}=fixtureWriter(context),m=context.materials;
  const random=createMushroomRandom(p.seed^0x391);
  const count=Math.round(d.moss*12);
  for(let i=0;i<count;i++){
    const angle=.7+(i*2.399963)%(Math.PI*2-1.4), y=.24+random()*.25;
    if(!isWallSocketClear(angle,y,.15,reservations))continue;
    const point=radialPoint(angle,shape.radiusAt(y)+.035,y);
    mesh('BaseMoss',new Three.IcosahedronGeometry(.15+random()*.10,0),m.darkFoliage,point).scale.set(1,.38,.6);
    if(i%3===0){
      const root=[radialPoint(angle,shape.radiusAt(.25)+.38,.04),radialPoint(angle+.08,shape.radiusAt(.3)+.13,.28),radialPoint(angle+.15,shape.radiusAt(.65)+.04,.66)];
      tube('OrganicRoot',root,.085,m.trunk);
    }
    if(i%4===0){
      const points=Array.from({length:5},(_,j)=>{const height=.34+j*.15;return radialPoint(angle+Math.sin(j)*.07,shape.radiusAt(height)+.06,height)});
      if(points.some(point=>!isWallSocketClear(Math.atan2(point.x,point.z),point.y,.12,reservations)))continue;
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
    if((d.roofWindow||d.dormer)&&Math.cos(angle)<-.86&&r>shape.capRadius*.47&&r<shape.capRadius*.86)continue;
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
    const radius=shape.radiusAt(height)+.30;
    const half=.55/shape.stemRadius;
    for(let i=0;i<7;i++){
      const a=angle-half+(i+.5)*2*half/7;
      const position=radialPoint(a,radius,height);
      box(i===0?'OrganicBalconyDeck':'OrganicBalconyPlank',.20,.13,.76,m.woodAccent,position,a);
      if(i%2===0)box('BalconyRailPost',.065,.65,.065,m.trunk,radialPoint(a,radius+.32,height+.33),a);
    }
    tube('BalconyRail',Array.from({length:9},(_,i)=>radialPoint(angle-half+i*half/4,radius+.32,height+.65)),.045,m.woodAccent);
    const count=Math.ceil(height/.16);
    for(let i=0;i<count;i++){
      const y=height*(i+1)/count;
      const a=angle-half-(count-i)*(.28/radius);
      const position=d.spiralStairs?radialPoint(a,radius,y-.065):new Three.Vector3(-radius,y-.065,1.40-i*.21);
      box('OrganicAccessStep',.29,.13,.70,m.woodAccent,position,d.spiralStairs?a:Math.PI/2);
      if(d.spiralStairs){
        const support=radialPoint(a,radius+.23,y*.5);
        box('StairSupport',.055,Math.max(.05,y),.055,m.trunk,support,a);
      }
    }
    for(const side of [-1,1]){
      const a=angle+side*half*.8;
      tube('BalconyBrace',[radialPoint(a,shape.radiusAt(height-.5)+.02,height-.5),radialPoint(a,radius+.28,height-.08)],.055,m.trunk);
    }
  }
  if(d.annex){
    // A decorative satellite volume on a stem, with no false claim of an interior.
    const angle=Math.PI*.7,r=shape.stemRadius+1.05;
    const bridgeHeight=.60;
    const center=radialPoint(angle,r,.68);
    mesh('SecondaryStem',new Three.CylinderGeometry(.45,.58,1.36,16),m.wall,center);
    const profile=[{radius:0,height:0},{radius:.90,height:.02},{radius:.83,height:.30},{radius:.51,height:.65},{radius:0,height:.78}];
    mesh('SecondaryCap',createRadialProfile(profile,24),m.roof,center.clone().add(new Three.Vector3(0,.63,0)));
    mesh('SecondaryWindow',new Three.SphereGeometry(.16,10,6),m.glass,center.clone().add(new Three.Vector3(0,.11,.45))).scale.set(1,1,.25);
    if(d.bridge){
      const start=shape.radiusAt(bridgeHeight)+.10,end=r-.35;
      if(end>start){
        for(let i=0;i<6;i++)box('AnnexBridgePlank',.52,.09,(end-start)/6+.015,m.woodAccent,radialPoint(angle,Three.MathUtils.lerp(start,end,(i+.5)/6),bridgeHeight),angle);
        for(const sign of [-1,1]){
          const lateral=new Three.Vector3(Math.cos(angle)*sign*.25,0,-Math.sin(angle)*sign*.25);
          tube('AnnexBridgeRope',[radialPoint(angle,start,bridgeHeight+.48).add(lateral),radialPoint(angle,(start+end)/2,bridgeHeight+.40).add(lateral),radialPoint(angle,end,bridgeHeight+.48).add(lateral)],.025,m.trunk);
          for(const distance of [start,end])box('BridgePost',.065,.50,.065,m.trunk,radialPoint(angle,distance,bridgeHeight+.25).add(lateral),angle);
        }
      }
    }
  }
}
