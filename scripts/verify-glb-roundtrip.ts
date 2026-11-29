import * as Three from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function verifyRoundtrip(url:string){
  const result=await new GLTFLoader().loadAsync(url);
  const asset=result.scene;
  asset.updateMatrixWorld(true);
  const bounds=new Three.Box3().setFromObject(asset);
  const dimensions=bounds.getSize(new Three.Vector3()),center=bounds.getCenter(new Three.Vector3());
  let triangles=0,meshes=0,mapped=0,normalMapped=0,vertices=0,invalid=0;
  const names:string[]=[];
  asset.traverse(object=>{
    names.push(object.name);
    if(!(object instanceof Three.Mesh))return;
    const geometry=object.geometry;meshes++;
    const positions=geometry.getAttribute('position');
    vertices+=positions.count;triangles+=(geometry.index?.count??positions.count)/3;
    for(let i=0;i<positions.count;i++)if(![positions.getX(i),positions.getY(i),positions.getZ(i)].every(Number.isFinite))invalid++;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(material instanceof Three.MeshStandardMaterial){
        if(material.map?.image)mapped++;
        if(material.normalMap?.image)normalMapped++;
      }
    }
  });
  const scene=new Three.Scene();scene.background=new Three.Color('#dce3e6');scene.add(asset);
  scene.add(new Three.HemisphereLight(0xffffff,0x8a7968,1.55));
  const sun=new Three.DirectionalLight(0xffe5c6,2.1);sun.position.set(5,10,7);scene.add(sun);
  const camera=new Three.PerspectiveCamera(35,960/720,.01,1000);
  const scale=Math.max(dimensions.x,dimensions.y,dimensions.z);
  camera.position.copy(center).add(new Three.Vector3(1.25,.78,1.55).normalize().multiplyScalar(scale*2.25));camera.lookAt(center);
  const renderer=new Three.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(960,720);renderer.outputEncoding=Three.sRGBEncoding;
  renderer.domElement.id='glb-roundtrip-canvas';
  Object.assign(renderer.domElement.style,{position:'fixed',top:'0',left:'0',zIndex:'99999'});
  document.body.append(renderer.domElement);renderer.render(scene,camera);
  return {triangles,meshes,mapped,normalMapped,vertices,invalid,dimensions:dimensions.toArray(),names};
}
