import * as Three from 'three';
import { createBeveledBox } from './geometry';
import { createAxisAlignedOrientedBox, createMeshOrientedBox, orientedBoxesIntersect } from './obb';
import type { OrientedBox } from './obb';
import type { BuildingContext, FloorPlacement } from './parts';
import { getBalconyWings } from './placement';

const decorativeHit = /Rail|Handrail|BotRail|Glass|Window|Door|Shutter|Flower|Plant|Pot|Smoke|EaveBracket|GableWindow|Muntin|Curtain|Bollard|StepStone/;
const overheadHit = /Roof|Porch|Awning|Canopy|Parapet|Gutter|Dormer|Chimney|Skylight|Pergola|Slab|Deck/;
const supportSurface = /BalconySlab|BalconyDeck|GroundDeck/;
const wallHit = /Wall|Facade|Foundation|Ledge|Pillar|Post|Trim|Frieze|Corner/;

// Postes da varanda do chalé: cada poste nasce na primeira superfície de apoio
// abaixo da laje e nunca atravessa telhados, pisos ou guarda-corpos.
export function buildChaletVerandaPosts(context: BuildingContext, floors: readonly FloorPlacement[]) {
  const { parameters, materials, addPart, buildingGroup } = context;
  if (!parameters.chalet || parameters.railingType !== 'bars') return;
  const raycaster = new Three.Raycaster();
  const down = new Three.Vector3(0, -1, 0);
  let postSerial = 0;

  // O raycast central pode escapar da borda de um telhado mesmo quando o
  // volume do poste o toca; por isso conferimos a caixa completa do poste.
  // Caixas orientadas evitam descartar postes que apenas passam perto de
  // uma água rotacionada sem tocá-la.
  buildingGroup.updateMatrixWorld(true);
  const obstacles: OrientedBox[] = [];
  buildingGroup.traverse(object => {
    if (!(object instanceof Three.Mesh)) return;
    if (!overheadHit.test(object.name) || supportSurface.test(object.name)) return;
    const box = createMeshOrientedBox(object);
    if (box) obstacles.push(box);
  });

  for (const floor of floors) {
    const wings = getBalconyWings(floor, parameters);
    for (const wing of wings) {
      const wingDepth = parameters.balconyDepth;
      const postCount = Math.max(2, Math.round(wing.width / 1.55));
      const cos = Math.cos(wing.rotationY);
      const sin = Math.sin(wing.rotationY);
      for (let postIndex = 0; postIndex < postCount; postIndex++) {
        const localX = -wing.width / 2 + ((postIndex + 0.5) / postCount) * wing.width;
        const localZ = wingDepth - 0.18;
        const worldX = wing.centerX + localX * cos + localZ * sin;
        const worldZ = wing.centerZ - localX * sin + localZ * cos;
        const slabUnderside = floor.baseY;
        raycaster.set(new Three.Vector3(worldX, slabUnderside - 0.02, worldZ), down);
        raycaster.far = slabUnderside + 2;
        const hits = raycaster.intersectObject(buildingGroup, true);
        let supportTop = 0.02;
        let supported = false;
        let blocked = false;
        for (const hit of hits) {
          if (hit.point.y >= slabUnderside - 0.05) continue;
          const name = hit.object.name;
          if (decorativeHit.test(name)) continue;
          if (overheadHit.test(name) && !supportSurface.test(name)) {
            blocked = true;
            break;
          }
          if (wallHit.test(name) && !/Foundation|Ledge/.test(name)) continue;
          supportTop = hit.point.y;
          supported = true;
          break;
        }
        if (blocked) continue;
        const height = slabUnderside - supportTop;
        if (height < 0.3) continue;
        const postBox = createAxisAlignedOrientedBox(
          new Three.Vector3(worldX - 0.12, supportTop - 0.12, worldZ - 0.12),
          new Three.Vector3(worldX + 0.12, slabUnderside, worldZ + 0.12),
        );
        if (obstacles.some(obstacle => orientedBoxesIntersect(postBox, obstacle))) continue;
        const name = `VerandaPost_${postSerial++}`;
        addPart(buildingGroup, createBeveledBox(0.15, height, 0.15, 0.02), materials.woodAccent,
          [worldX, supportTop + height / 2, worldZ], [0, 0, 0], name, false);
        addPart(buildingGroup, createBeveledBox(0.24, 0.07, 0.24, 0.015), materials.woodAccent,
          [worldX, supportTop + 0.035, worldZ], [0, 0, 0], `${name}_Base`, false);
        if (!supported || supportTop <= 0.05) {
          addPart(buildingGroup, createBeveledBox(0.42, 0.12, 0.42, 0.02), materials.foundation,
            [worldX, 0.06, worldZ], [0, 0, 0], `${name}_Footing`, false);
        }
      }
    }
  }
}
