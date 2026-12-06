import { registerAssetFamily } from '../core/asset-family';
import { assembleBarn } from './barn';
import { assembleCafe } from './cafe';
import { assembleChalet } from './chalet';
import { assembleHive } from './hive';
import { assembleMushroom } from './mushroom';
import { assembleRectangular } from './rectangular';
import { assembleTavern } from './tavern';

// Famílias embutidas. A ordem importa: a primeira que reconhece os parâmetros vence.
registerAssetFamily({
  id: 'mushroomHouse',
  name: 'Casa-cogumelo',
  matches: parameters => Boolean(parameters.mushroom),
  assemble: assembleMushroom,
});
registerAssetFamily({
  id: 'hiveHouse',
  name: 'Casa-colmeia',
  matches: parameters => Boolean(parameters.hive),
  assemble: assembleHive,
});
registerAssetFamily({
  id: 'chalet',
  name: 'Chalé de montanha',
  matches: parameters => Boolean(parameters.chalet),
  assemble: assembleChalet,
});
registerAssetFamily({
  id: 'barn',
  name: 'Celeiro',
  matches: parameters => Boolean(parameters.barn),
  assemble: assembleBarn,
});
registerAssetFamily({
  id: 'cafe',
  name: 'Cafeteria e restaurante',
  matches: parameters => Boolean(parameters.cafe),
  assemble: assembleCafe,
});
registerAssetFamily({
  id: 'tavern',
  name: 'Taverna fantástica',
  matches: parameters => Boolean(parameters.tavern),
  assemble: assembleTavern,
});
registerAssetFamily({
  id: 'rectangularBuilding',
  name: 'Edifício retangular',
  matches: () => true,
  assemble: assembleRectangular,
});