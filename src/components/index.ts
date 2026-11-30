import { buildBalcony } from '../building/balconies';
import { buildDoor } from '../building/doors';
import { buildRoof } from '../building/roof';
import { buildTerrain } from '../building/terrain';
import { buildChaletVerandaPosts } from '../building/veranda-posts';
import { buildFloorWindows } from '../building/windows';

// Biblioteca de componentes compartilhados. Famílias compõem estes blocos;
// a geometria e os metadados de encaixe permanecem nos builders existentes.
export const components = {
  terrain: buildTerrain,
  roof: buildRoof,
  verandaPosts: buildChaletVerandaPosts,
  balcony: buildBalcony,
  door: buildDoor,
  windows: buildFloorWindows,
} as const;