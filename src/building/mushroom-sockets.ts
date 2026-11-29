import * as Three from 'three';
import { createMushroomRandom } from '../model/mushroom-house';
export interface DecorationSocket { id:string; surface:'ground'|'wall'|'cap'; position:Three.Vector3; angle:number; clearance:number }
export function planGardenSockets(seed:number, radius:number, padding:number, density:number):DecorationSocket[]{
  const random=createMushroomRandom(seed^0x735a), sockets:DecorationSocket[]=[];
  const limit=Math.min(18,Math.round(density*18));
  const outer=radius+Math.max(.8,padding)-.42;
  for(let attempt=0;attempt<120&&sockets.length<limit;attempt++){
    const angle=.48+random()*(Math.PI*2-.96);
    const distance=radius+.20+random()*Math.max(0,outer-radius-.20);
    const position=new Three.Vector3(Math.sin(angle)*distance,0,Math.cos(angle)*distance);
    const clearance=.32;
    if(position.z>0&&Math.abs(position.x)<.95)continue;
    if(sockets.some(s=>s.position.distanceTo(position)<s.clearance+clearance+.12))continue;
    sockets.push({id:'garden-'+sockets.length,surface:'ground',position,angle,clearance});
  }
  return sockets;
}

export interface WallReservation {angle:number;halfAngle:number;bottom:number;top:number}
export function isWallSocketClear(angle:number,height:number,radius:number,reservations:readonly WallReservation[]){
  return reservations.every(item=>{
    const difference=Math.atan2(Math.sin(angle-item.angle),Math.cos(angle-item.angle));
    return Math.abs(difference)>item.halfAngle+radius || height<item.bottom-.15 || height>item.top+.15;
  });
}
