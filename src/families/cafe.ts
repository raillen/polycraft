import { createPlacedGroup } from '../building/architectural-parts';
import { createBeveledBox } from '../building/geometry';
import { buildLetterSign } from '../building/sign-font';
import { getArchitectureOptions } from '../model/architecture';
import { buildOutdoorSeating } from '../components/outdoor-seating';
import type { AssemblyResult, FamilyContext } from '../core/asset-family';
import { assembleRectangular } from './rectangular';

// Cafeteria/restaurante: frente comercial, toldo, letreiro e mesas externas.
export function assembleCafe(context: FamilyContext): AssemblyResult {
  const result = assembleRectangular(context);
  buildCafeFacadeSign(context);
  buildOutdoorSeating(context);
  return result;
}

// A vitrine comercial ocupa a fachada inteira; o letreiro ganha uma faixa
// própria acima dela, garantindo leitura da rua sem bloquear o acesso.
function buildCafeFacadeSign(context: FamilyContext) {
  const architecture = getArchitectureOptions(context.parameters.architecture);
  if (!architecture.hasNeonSign) return;
  if (context.buildingGroup.getObjectByName('SignPanel')) return;
  const { parameters, materials, addPart, buildingGroup } = context;
  const bandY = parameters.foundationHeight + parameters.floorHeight - 0.34;
  const panelWidth = Math.min(parameters.width * 0.6, 4.2);
  addPart(buildingGroup, createBeveledBox(panelWidth, 0.56, 0.1, 0.02), materials.frame,
    [0, bandY, parameters.depth / 2 + 0.06], [0, 0, 0], 'SignPanel', false);
  const letters = createPlacedGroup(context, [0, bandY, parameters.depth / 2 + 0.13]);
  buildLetterSign(letters, 'SignLetter', architecture.signText, materials.signLetter ?? materials.white, 0.09);
}