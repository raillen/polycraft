import * as Three from 'three';
import { createPlacedGroup } from '../building/architectural-parts';
import { buildLetterSign } from '../building/sign-font';
import { getArchitectureOptions } from '../model/architecture';
import { normalizeSignText } from '../model/signs';
import { buildOutdoorSeating } from '../components/outdoor-seating';
import type { AssemblyResult, FamilyContext } from '../core/asset-family';
import { assembleRectangular } from './rectangular';

// Cafeteria/restaurante: frente comercial, toldo, letreiro e mesas externas.
export function assembleCafe(context: FamilyContext): AssemblyResult {
  // O letreiro genérico de fachada competiria com o letreiro comercial da
  // cafeteria; a família desliga o genérico e assume a placa sozinha.
  const suppressed: FamilyContext = {
    ...context,
    parameters: {
      ...context.parameters,
      architecture: { ...context.parameters.architecture, hasNeonSign: false },
    },
  };
  const result = assembleRectangular(suppressed);
  buildCafeFacadeSign(context);
  buildOutdoorSeating(context);
  return result;
}

// O letreiro vive na faixa comercial (ShopFascia), a única banda livre da
// fachada entre a vitrine e a cornija. As letras ficam à frente dela, sem
// atravessar toldo, trim ou parapeito.
function buildCafeFacadeSign(context: FamilyContext) {
  const architecture = getArchitectureOptions(context.parameters.architecture);
  if (!architecture.hasNeonSign || !normalizeSignText(architecture.signText)) return;
  const { parameters, materials, buildingGroup } = context;
  buildingGroup.updateMatrixWorld(true);
  const fascia = buildingGroup.getObjectByName('ShopFascia');
  let bandY = parameters.foundationHeight + parameters.floorHeight - 0.535;
  let bandHeight = 0.32;
  let frontZ = parameters.depth / 2 + 0.14;
  if (fascia) {
    const box = new Three.Box3().setFromObject(fascia);
    bandHeight = box.max.y - box.min.y;
    frontZ = box.max.z + 0.03;
    // A faixa útil é o que sobra entre o toldo (à frente) e a cornija/parapeito
    // (acima). As letras são dimensionadas para caber nela sem atravessar nada.
    let safeTop = box.max.y;
    let safeBottom = box.min.y;
    const trim = buildingGroup.getObjectByName('Floor_1_Trim');
    const awning = buildingGroup.getObjectByName('ShopAwningStripe');
    if (trim) safeTop = Math.min(safeTop, new Three.Box3().setFromObject(trim).min.y - 0.03);
    if (awning) safeBottom = Math.max(safeBottom, new Three.Box3().setFromObject(awning).max.y + 0.03);
    const safeHeight = Math.max(0.12, safeTop - safeBottom);
    bandY = (safeTop + safeBottom) / 2;
    bandHeight = safeHeight;
  }
  const letters = createPlacedGroup(context, [0, bandY, frontZ]);
  buildLetterSign(letters, 'SignLetter', architecture.signText, materials.signLetter ?? materials.white,
    Math.min(0.09, bandHeight / 5.2));
}