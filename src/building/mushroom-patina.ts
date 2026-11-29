import * as Three from 'three';
import type { CreateMaterial } from './materials';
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

/**
 * Keep the original tiled UVs and triangle positions. Sort existing triangle
 * indices by surface classification so each mesh needs at most three draws.
 * The same material groups are exported to GLB without a shader-specific mask.
 */
export function applyRegionalPatina(group:Three.Group,stem:Three.Material,cap:Three.Material,capRadius:number,stemHeight:number,decoration:MushroomDecoration,createMaterial:CreateMaterial){
  if(decoration.moss<.35&&decoration.wear<.35)return;
  if(!(stem instanceof Three.MeshStandardMaterial)||!(cap instanceof Three.MeshStandardMaterial))return;
  const moss=createMaterial('#78915d',{textureKey:'fungalMoss',roughness:.95,metalness:0,bumpScale:.065});
  const wet=createMaterial('#a79b87',{textureKey:'fungalWeathered',roughness:.82,metalness:0,bumpScale:.055});
  if(!(moss instanceof Three.MeshStandardMaterial)||!(wet instanceof Three.MeshStandardMaterial))return;
  moss.vertexColors=true;wet.vertexColors=true;
  const center=new Three.Vector3(),vertex=new Three.Vector3();
  group.updateMatrixWorld(true);
  group.traverse(object=>{
    if(!(object instanceof Three.Mesh)||Array.isArray(object.material)||(object.material!==stem&&object.material!==cap))return;
    const geometry=object.geometry,positions=geometry.getAttribute('position');
    if(!geometry.getAttribute('color'))return;
    const source=geometry.index, count=source?.count??positions.count;
    const buckets:[number[],number[],number[]]=[[],[],[]];
    for(let i=0;i<count;i+=3){
      const indices=[source?.getX(i)??i,source?.getX(i+1)??i+1,source?.getX(i+2)??i+2];
      center.set(0,0,0);
      for(const index of indices)center.add(vertex.fromBufferAttribute(positions,index).applyMatrix4(object.matrixWorld));
      center.multiplyScalar(1/3);
      const mask=samplePatina(center.x,center.y,center.z,capRadius,stemHeight,decoration);
      const materialIndex=mask.moss>.22?1:mask.rain>.28?2:0;
      buckets[materialIndex].push(...indices);
    }
    if(!buckets[1].length&&!buckets[2].length)return;
    geometry.setIndex(buckets.flat());geometry.clearGroups();
    let offset=0;
    for(const [index,bucket] of buckets.entries()){
      if(bucket.length)geometry.addGroup(offset,bucket.length,index);
      offset+=bucket.length;
    }
    object.material=[object.material,moss,wet];
  });
}
