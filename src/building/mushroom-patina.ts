import * as Three from 'three';
import type { MushroomDecoration } from '../model/mushroom-decoration';
import { periodicNoise } from '../rendering/organic-surface-data';

export function samplePatina(x:number,y:number,z:number,capRadius:number,stemHeight:number,decoration:MushroomDecoration){
  const angle=Math.atan2(x,z)/(Math.PI*2);
  const noise=periodicNoise(angle,y*.32,13,9,31);
  const broad=periodicNoise(angle,y*.18,7,5,99);
  const ground=Math.exp(-Math.max(0,y-.22)*3.5);
  const rim=Three.MathUtils.smoothstep(Math.hypot(x,z)/capRadius,.66,1);
  const cap=y>stemHeight+.12;
  const moss=decoration.moss*(cap?rim*.7:ground*.85)*Three.MathUtils.smoothstep(noise,.36,.8);
  const rain=decoration.wear*(cap?.2:ground*.4+.35*Three.MathUtils.smoothstep(broad,.58,.86));
  return {moss:Three.MathUtils.clamp(moss,0,.75),rain:Three.MathUtils.clamp(rain,0,.65)};
}

/** Portable vertex tint layered on existing PBR maps; no custom shader required. */
export function applyMushroomPatina(group:Three.Group,stem:Three.Material,cap:Three.Material,capRadius:number,stemHeight:number,decoration:MushroomDecoration){
  if(decoration.moss===0&&decoration.wear===0)return;
  const materials=new Set([stem,cap]);
  for(const material of materials)if(material instanceof Three.MeshStandardMaterial){material.vertexColors=true;material.needsUpdate=true;}
  const point=new Three.Vector3(),color=new Three.Color(),wet=new Three.Color('#9a8d75'),green=new Three.Color('#71915c');
  group.updateMatrixWorld(true);
  group.traverse(object=>{
    if(!(object instanceof Three.Mesh)||Array.isArray(object.material)||!materials.has(object.material)||!(object.material instanceof Three.MeshStandardMaterial))return;
    const positions=object.geometry.getAttribute('position'),values=new Float32Array(positions.count*3);
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);
      const {moss,rain}=samplePatina(point.x,point.y,point.z,capRadius,stemHeight,decoration);
      color.setRGB(1,1,1).lerp(wet,rain).lerp(green,moss);
      values.set([color.r,color.g,color.b],i*3);
    }
    object.geometry.setAttribute('color',new Three.BufferAttribute(values,3));
  });
}
