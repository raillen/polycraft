import * as Three from 'three';
import { SurfaceBuilder, radialPoint } from './mushroom-geometry';
import type { CreateMaterial } from './materials';
import type { BuildingContext } from './parts';
import type { MushroomDecoration } from '../model/mushroom-decoration';

const glassPalettes = {
  amber:['#e9ae46','#e6d495','#b96d34','#f0c56a'],
  jewel:['#287cba','#b84264','#e6bb47','#5a9b76'],
  forest:['#5c9761','#74c6b0','#d4bf64','#356b78'],
} as const;
export function createStainedMaterials(createMaterial:CreateMaterial,style:MushroomDecoration['stainedGlass'],isNight:boolean){
  if(!style||style==='none')return undefined;
  return {
    panes:glassPalettes[style].map(color=>createMaterial(color,{roughness:.24,metalness:0,emissive:isNight?.22:.035,side:Three.DoubleSide})),
    lead:createMaterial('#4a4540',{roughness:.55,metalness:.65,side:Three.DoubleSide}),
  };
}
type StainedMaterials=NonNullable<ReturnType<typeof createStainedMaterials>>;

/** A diamond tessellation inside the same curved aperture as the wooden frame. */
export function buildStainedGlass(context:BuildingContext,name:string,start:number,end:number,lower:(a:number)=>number,upper:(a:number)=>number,radiusAt:(y:number)=>number,materials:StainedMaterials){
  const panes=materials.panes.map(()=>new SurfaceBuilder());
  const lead=new SurfaceBuilder();
  const columns=4,rows=3;
  function vertex(u:number,v:number,offset=0){
    const angle=Three.MathUtils.lerp(start,end,u),height=Three.MathUtils.lerp(lower(angle),upper(angle),v);
    return {position:radialPoint(angle,radiusAt(height)+offset,height),u,v};
  }
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const x=col/columns,y=row/rows,x2=(col+1)/columns,y2=(row+1)/rows;
    const center=[(x+x2)/2,(y+y2)/2] as const;
    const corners=[[x,y],[x2,y],[x2,y2],[x,y2]] as const;
    for(let side=0;side<4;side++){
      const a=corners[side]!,b=corners[(side+1)%4]!;
      const shrink=(p:readonly [number,number])=>vertex(Three.MathUtils.lerp(p[0],center[0],.035),Three.MathUtils.lerp(p[1],center[1],.035));
      panes[(row+col+side)%panes.length]!.triangle(shrink(a),shrink(b),vertex(...center));
      // Slightly raised metal ribbon follows the tessellated pane edges.
      const c=vertex(center[0],center[1],.012),edge=vertex(a[0],a[1],.012);
      const other=vertex(Three.MathUtils.lerp(a[0],b[0],.055),Three.MathUtils.lerp(a[1],b[1],.055),.012);
      lead.triangle(edge,other,c);
    }
  }
  for(const [index,surface] of panes.entries())context.addPart(context.buildingGroup,surface.finish(),materials.panes[index]!,[0,0,0],[0,0,0],name+'_StainedPane_'+index,false,.45,true);
  context.addPart(context.buildingGroup,lead.finish(),materials.lead,[0,0,0],[0,0,0],name+'_Leadwork',false,.45,true);
}
