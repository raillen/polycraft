import * as Three from 'three';
import { createBeveledBox } from './geometry';
import { radialPoint } from './mushroom-geometry';
import { deformOrganicPoint } from './mushroom-deformation';
import type { BuildingContext } from './parts';
import type { CreateMaterial } from './materials';
import type { MushroomDecoration } from '../model/mushroom-decoration';
import type { MushroomHouseParameters } from '../model/mushroom-house';

export function fixtureWriter(context: BuildingContext) {
  const {addPart,buildingGroup} = context;
  function mesh(name:string, geometry:Three.BufferGeometry, material:Three.Material, p:Three.Vector3, yaw=0) {
    return addPart(buildingGroup,geometry,material,[p.x,p.y,p.z],[0,yaw,0],name,false);
  }
  function box(name:string,w:number,h:number,d:number,mat:Three.Material,p:Three.Vector3,yaw=0) {
    return mesh(name,createBeveledBox(w,h,d,Math.min(.025,w*.1,h*.1,d*.1)),mat,p,yaw);
  }
  function tube(name:string,points:Three.Vector3[],radius:number,mat:Three.Material) {
    return mesh(name,new Three.TubeGeometry(new Three.CatmullRomCurve3(points),Math.max(8,points.length*3),radius,6,false),mat,new Three.Vector3());
  }
  return {mesh,box,tube};
}
export function buildOpeningOrnaments(context:BuildingContext,style:string,door:boolean,angle:number,half:number,bottom:number,top:number,radiusAt:(y:number)=>number,index:number,curtains=false,flowerBox=false) {
  const {mesh,box,tube}=fixtureWriter(context),m=context.materials;
  const at=(a:number,y:number,offset=.10)=>radialPoint(a,radiusAt(y)+offset,y);
  const name=door?'DoorOrnament':'WindowOrnament_'+index;
  const height=top-bottom, center=bottom+height*.48;
  if(door) {
    if(style==='double') box(name+'_CenterSeam',.06,height*.76,.05,m.darkMetal,at(angle,center),angle);
    if(style==='stained') mesh(name+'_Glass',new Three.SphereGeometry(.20,12,8),m.glass,at(angle,top-height*.31,.06),angle).scale.set(1,1.2,.14);
    if(style==='roots') for(const sign of [-1,1]) tube(name+'_Root',[at(angle+sign*half*1.1,bottom),at(angle+sign*half*1.2,center),at(angle+sign*half*.7,top),at(angle,top+.15)],.075,m.trunk);
    if(style==='runic') for(let i=0;i<5;i++) mesh(name+'_Rune',new Three.OctahedronGeometry(.065),m.warmBulb,at(angle+(i-2)*half*.30,center+.28),angle);
    for(const y of [bottom+height*.23,bottom+height*.64]) mesh(name+'_HingePin',new Three.CylinderGeometry(.032,.032,.15,8),m.darkMetal,at(angle-half*.85,y,.035),angle);
  } else {
    if(curtains) for(const sign of [-1,1])for(let fold=0;fold<4;fold++){
      const a=angle+sign*half*(.22+fold*.16);
      box(name+'_Curtain',.055,height*.58,.025,m.curtain,at(a,center,-.115),a);
    }
    if(flowerBox){
      const width=Math.min(.95,half*radiusAt(bottom)*1.9);
      box(name+'_FlowerBox',width,.18,.24,m.woodAccent,at(angle,bottom-.12,.16),angle);
      for(let j=0;j<5;j++){
        const a=angle+(j-2)*half*.30;
        mesh(name+'_Flower',new Three.IcosahedronGeometry(.055,0),j%2?m.pinkFlower:m.yellowFlower,at(a,bottom+.015,.20));
      }
    }
    if(style==='shutters') for(const sign of [-1,1]) {
      const a=angle+sign*(half+.07);
      box(name+'_Shutter',.25,height*.86,.075,m.woodAccent,at(a,center),a);
      for(let i=0;i<4;i++) box(name+'_Slat',.25,.045,.085,m.frame,at(a,center+(i-1.5)*height*.17,.14),a);
    }
    if(style==='rose') for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      mesh(name+'_Petal',new Three.OctahedronGeometry(.08),m.warmBulb,at(angle+Math.cos(a)*half*.45,center+Math.sin(a)*height*.22),angle);
    }
    if(style==='bay') box(name+'_Sill',.85,.12,.35,m.woodAccent,at(angle,bottom-.04,.18),angle);
    if(style==='leaf' || style==='gothic') tube(name+'_Crest',[at(angle-half*.65,top-.2),at(angle,top+.09),at(angle+half*.65,top-.2)],.035,m.woodAccent);
  }
}
export function buildStyledLantern(context:BuildingContext,p:Three.Vector3,angle:number,decor:MushroomDecoration,createMaterial:CreateMaterial,isNight:boolean){
  const {mesh,box,tube}=fixtureWriter(context),m=context.materials,s=decor.lanternSize;
  const glow=createMaterial(decor.lanternColor,{emissive:decor.lanternIntensity*(isNight?1.2:.16),roughness:.28,metalness:0});
  const at=(y:number)=>p.clone().add(new Three.Vector3(0,y*s,0));
  const kind=decor.lantern;
  if(kind==='post') mesh('LanternPost',new Three.CylinderGeometry(.055*s,.085*s,p.y,8),m.trunk,new Three.Vector3(p.x,p.y*.5,p.z));
  else tube('LanternBracket',[p.clone().add(new Three.Vector3(-Math.sin(angle)*.23,.22*s,-Math.cos(angle)*.23)),at(.30),at(.15)],.035*s,kind==='branch'?m.trunk:m.darkMetal);
  if(kind==='crystal') mesh('LanternCrystal',new Three.OctahedronGeometry(.19*s),glow,p).scale.set(.7,1.4,.7);
  else if(kind==='mushroom'){
    mesh('LanternStem',new Three.CylinderGeometry(.04*s,.065*s,.24*s,8),m.trunk,at(-.10));
    mesh('LanternMushroomCap',new Three.SphereGeometry(.17*s,12,6,0,Math.PI*2,0,Math.PI/2),glow,at(.03));
  } else {
    mesh('LanternGlow',new Three.CylinderGeometry(.105*s,.11*s,.22*s,kind==='firefly'?12:6),glow,p);
    mesh('LanternRoof',new Three.ConeGeometry(.16*s,.12*s,8),m.darkMetal,at(.17));
    mesh('LanternBase',new Three.CylinderGeometry(.13*s,.13*s,.07*s,8),m.darkMetal,at(-.14));
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      box('LanternCage',.025*s,.25*s,.025*s,m.darkMetal,p.clone().add(new Three.Vector3(Math.sin(a)*.11*s,0,Math.cos(a)*.11*s)));
    }
  }
}
export function buildStyledChimney(context:BuildingContext,p:Three.Vector3,decor:MushroomDecoration,parameters:MushroomHouseParameters,createMaterial:CreateMaterial){
  const {mesh,box,tube}=fixtureWriter(context),m=context.materials;
  const h=.78*decor.chimneyHeight, kind=decor.chimney;
  const top=p.clone().add(new Three.Vector3(0,h*.65,0));
  if(kind==='curved'||kind==='spiral'||kind==='copper'){
    const points=Array.from({length:7},(_,i)=>{const t=i/6;return p.clone().add(new Three.Vector3(kind==='spiral'?Math.sin(t*Math.PI*2)*.12:t*t*.35,-.16+t*h,kind==='spiral'?Math.sin(t*Math.PI)*.18:0));});
    tube('OrganicChimneyStack',points,.19,kind==='copper'?createMaterial('#b87342',{roughness:.38,metalness:.78}):m.foundation);
    top.copy(points[points.length-1]!);
  }else {
    box('OrganicChimneyStack',.46,h,.46,m.foundation,p.clone().add(new Three.Vector3(0,h*.24,0)));
    if(kind==='organic') mesh('ChimneyOrganicCap',new Three.ConeGeometry(.33,.20,12),m.roof,top.clone().add(new Three.Vector3(0,.08,0)));
    if(kind==='ornate') for(const dx of [-.18,.18])for(const dz of [-.18,.18])mesh('ChimneyFinial',new Three.ConeGeometry(.055,.2,6),m.accent,top.clone().add(new Three.Vector3(dx,.12,dz)));
  }
  mesh('OrganicChimneyCoping',new Three.CylinderGeometry(.29,.26,.09,12),m.accent,top);
  mesh('OrganicChimneyOpening',new Three.CylinderGeometry(.135,.135,.018,12),m.dark,top.clone().add(new Three.Vector3(0,.053,0)));
  if(decor.smoke){
    const origin=deformOrganicPoint(top.clone().add(new Three.Vector3(0,.12,0)),parameters,false);
    const count=Math.round((decor.smokeDensity??.5)*10);
    for(let i=0;i<count;i++){
      const puff=context.addPart(context.smokeGroup,new Three.IcosahedronGeometry(.15,0),m.white,[origin.x,origin.y,origin.z],[0,0,0],'OrganicSmoke',false);
      puff.castShadow=false; puff.receiveShadow=false;
      context.smokePuffs.push({mesh:puff,originX:origin.x,originY:origin.y,originZ:origin.z,phase:i/count});
    }
  }
}
