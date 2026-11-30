import { registerAssetFamily } from '../core/asset-family';
import { assembleChalet } from './chalet';
import { assembleMushroom } from './mushroom';
import { assembleRectangular } from './rectangular';

// Famílias embutidas. A ordem importa: a primeira que reconhece os parâmetros vence.
registerAssetFamily({
  id: 'mushroomHouse',
  name: 'Casa-cogumelo',
  matches: parameters => Boolean(parameters.mushroom),
  assemble: assembleMushroom,
});
registerAssetFamily({
  id: 'chalet',
  name: 'Chalé de montanha',
  matches: parameters => Boolean(parameters.chalet),
  assemble: assembleChalet,
});
registerAssetFamily({
  id: 'rectangularBuilding',
  name: 'Edifício retangular',
  matches: () => true,
  assemble: assembleRectangular,
});