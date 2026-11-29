import * as Three from 'three';

/** Index identical attribute tuples, never welding across UV/normal/color seams. */
export function compactGeometry(source:Three.BufferGeometry){
  const names=Object.keys(source.attributes).sort();
  const attributes=names.map(name=>source.getAttribute(name));
  if(attributes.some(attribute=>!(attribute instanceof Three.BufferAttribute)||!(attribute.array instanceof Float32Array)))return source;
  const position=source.getAttribute('position');
  if(!position||position.count===0||attributes.some(attribute=>attribute.count!==position.count))return source;
  if(Object.keys(source.morphAttributes).length)return source;
  const unique=new Map<string,number>(), remap:number[]=[], representatives:number[]=[];
  for(let i=0;i<position.count;i++){
    const tuple:string[]=[];
    for(const attribute of attributes)for(let c=0;c<attribute.itemSize;c++)tuple.push(String(attribute.array[i*attribute.itemSize+c]));
    const key=tuple.join('|');
    let index=unique.get(key);
    if(index===undefined){index=representatives.length;representatives.push(i);unique.set(key,index);}
    remap.push(index);
  }
  if(representatives.length===position.count)return source;
  const result=source.clone();
  for(const [n,attribute] of attributes.entries()){
    const array=new Float32Array(representatives.length*attribute.itemSize);
    for(const [newIndex,oldIndex] of representatives.entries())for(let c=0;c<attribute.itemSize;c++)array[newIndex*attribute.itemSize+c]=attribute.array[oldIndex*attribute.itemSize+c]!;
    result.setAttribute(names[n]!,new Three.BufferAttribute(array,attribute.itemSize,attribute.normalized));
  }
  const sourceIndex=source.index;
  const indices=Array.from({length:sourceIndex?.count??position.count},(_,i)=>remap[sourceIndex?.getX(i)??i]!);
  result.setIndex(indices);result.computeBoundingBox();result.computeBoundingSphere();
  return result;
}
export function compactExportAsset(group:Three.Group){
  const replacements=new Map<Three.BufferGeometry,Three.BufferGeometry>();
  let before=0,after=0;
  group.traverse(object=>{
    if(!(object instanceof Three.Mesh))return;
    const source=object.geometry;
    let compact=replacements.get(source);
    if(!compact){compact=compactGeometry(source);replacements.set(source,compact);}
    before+=source.getAttribute('position').count;
    after+=compact.getAttribute('position').count;
    object.geometry=compact;
  });
  for(const [source,target] of replacements)if(source!==target)source.dispose();
  return {before,after};
}
