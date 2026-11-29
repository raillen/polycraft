import * as Three from 'three';
import type { BuildingContext } from './parts';
import { fixtureWriter } from './mushroom-fixtures';
import { createRadialProfile, radialPoint } from './mushroom-geometry';

export function buildOrganicUpperFloor(context:BuildingContext,radius:number,height:number,stairs:boolean){
  const {mesh,box,tube}=fixtureWriter(context),materials=context.materials;
  const aperture=Math.min(1.1,radius*.68);
  if(!stairs){
    mesh('OrganicSecondFloor',new Three.CylinderGeometry(radius,radius,.14,48),materials.woodAccent,new Three.Vector3(0,height-.07,0));
    return;
  }
  const profile=[{radius:aperture,height:height-.14},{radius,height:height-.14},{radius,height},{radius:aperture,height},{radius:aperture,height:height-.14}];
  mesh('OrganicSecondFloor',createRadialProfile(profile,48),materials.woodAccent,new Three.Vector3());
  const rise=height-.22,steps=Math.ceil(rise/.17),stepRadius=aperture*.65,turn=Math.PI*2*1.25;
  const stepDepth=.52,stepWidth=Math.min(.34,stepRadius*turn/steps+.04);
  mesh('InteriorStairColumn',new Three.CylinderGeometry(.085,.10,rise,12),materials.trunk,new Three.Vector3(0,.22+rise/2,0));
  for(let i=0;i<steps;i++){
    const y=.22+rise*(i+1)/steps;
    const angle=turn*(i+1)/steps;
    box('InteriorStairTread_'+i,stepWidth,.09,stepDepth,materials.woodAccent,radialPoint(angle,stepRadius,y-.045),angle);
    if(i%3===0)box('InteriorStairPost',.04,.62,.04,materials.darkMetal,radialPoint(angle,aperture-.075,y+.31),angle);
  }
  tube('InteriorStairHandrail',Array.from({length:steps+1},(_,i)=>radialPoint(turn*i/steps,aperture-.075,.22+rise*i/steps+.65)),.035,materials.woodAccent);
  box('InteriorStairLanding',.48,.10,.55,materials.woodAccent,radialPoint(turn,aperture-.04,height-.05),turn);
  const exitAngle=turn%(Math.PI*2);
  const guard=Array.from({length:41},(_,i)=>radialPoint(exitAngle+.36+(Math.PI*2-.72)*i/40,aperture+.035,height+.72));
  tube('UpperFloorGuard',guard,.035,materials.woodAccent);
  for(let i=0;i<guard.length;i+=5)box('UpperFloorGuardPost',.045,.72,.045,materials.darkMetal,guard[i]!.clone().add(new Three.Vector3(0,-.36,0)));
}

/** Two partition segments and a clear central opening, with a stairwell reserve. */
export function buildRoomDivider(context:BuildingContext,radius:number,height:number,stairs:boolean){
  const {box}=fixtureWriter(context),m=context.materials;
  const gap=stairs?1.25:.48;
  const length=radius-gap-.06;
  if(length<.22)return;
  const wallHeight=Math.max(1.8,height-.14);
  for(const sign of [-1,1]){
    const x=sign*(gap+length/2);
    box('InteriorRoomDivider',length,wallHeight,.12,m.woodAccent,new Three.Vector3(x,.22+wallHeight/2,0));
    box('InteriorDividerSkirting',length,.10,.15,m.frame,new Three.Vector3(x,.27,0));
  }
  if(!stairs&&wallHeight>2.0)box('InteriorDividerLintel',gap*2,wallHeight-1.9,.12,m.woodAccent,new Three.Vector3(0,.22+1.9+(wallHeight-1.9)/2,0));
}
