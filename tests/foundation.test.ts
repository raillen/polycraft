import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createFoundationBodyGeometry,
  createFoundationLedgeGeometry,
  createPlanRingGeometry,
  getFoundationPlan,
  getHousePlanOutline,
} from '../src/building/foundation';
import { createAgentStudio } from '../src/core/agent-api';
import { getArchitectureOptions } from '../src/model/architecture';
import type { FoundationShape } from '../src/model/architecture';
import { parseStudioDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

test('getFoundationPlan gera plantas unificadas (fundação, alas e contorno do telhado) para retangular, L, T e U', () => {
  const initial = createInitialState();
  const parameters = { ...initial.parameters, width: 7.2, depth: 5.4, doorPosition: 'center' as const };
  const baseArchitecture = getArchitectureOptions(parameters.architecture);

  const rect = getFoundationPlan(parameters, { ...baseArchitecture, foundationShape: 'rectangle' });
  const lShape = getFoundationPlan(parameters, { ...baseArchitecture, foundationShape: 'lShape' });
  const tShape = getFoundationPlan(parameters, { ...baseArchitecture, foundationShape: 'tShape' });
  const uShape = getFoundationPlan(parameters, { ...baseArchitecture, foundationShape: 'uShape' });

  assert.equal(rect.wings.length, 0);
  assert.equal(lShape.wings.length, 1, 'casa em L possui uma ala lateral avançada');
  assert.equal(tShape.wings.length, 2, 'casa em T possui duas alas laterais recuadas formando a barra');
  assert.equal(uShape.wings.length, 2, 'casa em U possui duas alas laterais avançadas');

  assert.equal(getHousePlanOutline(rect, 0.3).length, 4);
  assert.equal(getHousePlanOutline(lShape, 0.3).length, 6, 'contorno em L tem 6 vértices');
  assert.equal(getHousePlanOutline(tShape, 0.3).length, 8, 'contorno em T tem 8 vértices');
  assert.equal(getHousePlanOutline(uShape, 0.3).length, 8, 'contorno em U tem 8 vértices');

  assert.ok(lShape.bounds.maxZ > rect.bounds.maxZ + 2.0, 'ala em L avança à frente da base retangular');
  assert.ok(lShape.bounds.minX < rect.bounds.minX - 2.0, 'ala em L expande lateralmente em -X');
  assert.ok(tShape.bounds.minX < rect.bounds.minX - 2.0 && tShape.bounds.maxX > rect.bounds.maxX + 2.0, 'alas em T formam barra simétrica');
  assert.ok(uShape.bounds.maxZ > rect.bounds.maxZ + 2.0, 'alas em U avançam à frente da base retangular');

  // Courtyard and front entrance stay clear in L, T, and U plans.
  assert.equal(lShape.overlapsPoint(0, lShape.bounds.maxZ - 0.3, 0), false, 'pátio frontal do L permanece livre');
  assert.equal(uShape.overlapsPoint(0, uShape.bounds.maxZ - 0.3, 0), false, 'pátio central do U permanece livre');
  assert.equal(tShape.overlapsPoint(tShape.bounds.minX + 0.3, parameters.depth / 2 - 0.1, 0), false, 'recuo frontal do T permanece livre');

  for (const shape of ['rectangle', 'lShape', 'tShape', 'uShape'] as const) {
    const plan = getFoundationPlan(parameters, { ...baseArchitecture, foundationShape: shape });
    const body = createFoundationBodyGeometry(plan, 0.5);
    const ledge = createFoundationLedgeGeometry(plan, parameters, false);
    const ring = createPlanRingGeometry(plan, 0.3, 0.24, 0.45, 0.02);
    try {
      assert.ok((body.attributes.position?.count ?? 0) > 0, `corpo ${shape} possui vértices`);
      assert.ok((ledge.attributes.position?.count ?? 0) > 0, `moldura ${shape} possui vértices`);
      assert.ok((ring.attributes.position?.count ?? 0) > 0, `platibanda ${shape} possui vértices`);
    } finally {
      body.dispose();
      ledge.dispose();
      ring.dispose();
    }
  }
});

test('architecture.set sincroniza casa, fundação e telhado em L, T e U com validação de cena e receita', () => {
  const studio = createAgentStudio('modernHouse');

  const rectFoundation = studio.runCommand('scene.part', { name: 'Foundation' }).result as {
    bounds: { min: number[]; max: number[] };
  };
  assert.ok(rectFoundation, 'peça Foundation existe na cena padrão');

  const expectedByShape: Record<Exclude<FoundationShape, 'rectangle'>, { roof: string; wings: string[] }> = {
    lShape: { roof: 'hipL', wings: ['Floor_1_Wing_left', 'Floor_2_Wing_left'] },
    tShape: { roof: 'hipT', wings: ['Floor_1_Wing_left', 'Floor_1_Wing_right', 'Floor_2_Wing_left', 'Floor_2_Wing_right'] },
    uShape: { roof: 'hipU', wings: ['Floor_1_Wing_left', 'Floor_1_Wing_right', 'Floor_2_Wing_left', 'Floor_2_Wing_right'] },
  };

  for (const shape of ['lShape', 'tShape', 'uShape'] as const) {
    const setFoundation = studio.runCommand('architecture.set', { options: { foundationShape: shape } });
    assert.ok(setFoundation.ok, `foundationShape=${shape} aceito`);

    const state = studio.getState();
    assert.equal(state.parameters.roofType, expectedByShape[shape].roof, `telhado sincronizado para ${shape}`);
    assert.ok(state.parameters.roofHeight >= 1.1, `altura do telhado adequada para cobertura inclinada em ${shape}`);

    const foundation = studio.runCommand('scene.part', { name: 'Foundation' }).result as {
      bounds: { min: number[]; max: number[] };
    };
    const roof = studio.runCommand('scene.part', { name: 'ConcaveHipRoof' }).result as {
      bounds: { min: number[]; max: number[] };
    };
    const recessedDeck = studio.runCommand('scene.part', { name: 'RecessedRoofDeck' });

    assert.ok(foundation, `Foundation presente para ${shape}`);
    assert.ok(roof, `ConcaveHipRoof presente para ${shape}`);
    assert.equal(recessedDeck.ok, false, `RecessedRoofDeck retangular não aparece em casa ${shape}`);

    // Roof covers the full L, T, or U foundation envelope including overhang.
    assert.ok(roof.bounds.min[0]! <= foundation.bounds.min[0]!, `telhado ${shape} cobre limite -X da fundação`);
    assert.ok(roof.bounds.max[0]! >= foundation.bounds.max[0]!, `telhado ${shape} cobre limite +X da fundação`);
    assert.ok(roof.bounds.min[2]! <= foundation.bounds.min[2]!, `telhado ${shape} cobre limite -Z da fundação`);
    assert.ok(roof.bounds.max[2]! >= foundation.bounds.max[2]!, `telhado ${shape} cobre limite +Z da fundação`);

    for (const wingName of expectedByShape[shape].wings) {
      const wing = studio.runCommand('scene.part', { name: wingName }).result as {
        bounds: { min: number[]; max: number[] };
      };
      assert.ok(wing, `ala ${wingName} construída para ${shape}`);
      assert.ok(wing.bounds.min[0]! >= foundation.bounds.min[0]! - 0.01, `${wingName} apoiada dentro de -X da fundação`);
      assert.ok(wing.bounds.max[0]! <= foundation.bounds.max[0]! + 0.01, `${wingName} apoiada dentro de +X da fundação`);
      assert.ok(wing.bounds.max[2]! <= foundation.bounds.max[2]! + 0.01, `${wingName} apoiada dentro de +Z da fundação`);
    }

    const validation = studio.runCommand('scene.validate');
    assert.ok(validation.ok, `cena válida para casa ${shape}`);
  }

  // Flat roof on an L-shaped house must also follow the L footprint with a shaped parapet ring.
  assert.ok(studio.runCommand('architecture.set', { options: { foundationShape: 'lShape' } }).ok);
  assert.ok(studio.runCommand('parameters.set', { parameters: { roofType: 'flat' } }).ok);
  const flatLSlab = studio.runCommand('scene.part', { name: 'RoofSlab' }).result as {
    bounds: { min: number[]; max: number[] };
  };
  const flatLParapet = studio.runCommand('scene.part', { name: 'ParapetRing' }).result as {
    bounds: { min: number[]; max: number[] };
  };
  const lFoundation = studio.runCommand('scene.part', { name: 'Foundation' }).result as {
    bounds: { min: number[]; max: number[] };
  };
  assert.ok(flatLSlab && flatLParapet, 'telhado plano em L usa laje e platibanda no formato em L');
  assert.ok(flatLSlab.bounds.max[2]! >= lFoundation.bounds.max[2]!, 'telhado plano em L cobre toda a ala frontal');

  // Returning to rectangle resets concave roof back to a rectangular roof and removes wings.
  assert.ok(studio.runCommand('architecture.set', { options: { foundationShape: 'rectangle' } }).ok);
  assert.equal(studio.runCommand('scene.part', { name: 'Floor_1_Wing_left' }).ok, false, 'retangular remove alas laterais');

  // Reverse sync: selecting hipU roof automatically enables uShape foundation and U house wings.
  assert.ok(studio.runCommand('parameters.set', { parameters: { roofType: 'hipU' } }).ok);
  assert.equal(studio.getState().parameters.architecture?.foundationShape, 'uShape');
  assert.ok(studio.runCommand('scene.part', { name: 'Floor_1_Wing_left' }).ok);
  assert.ok(studio.runCommand('scene.part', { name: 'Floor_1_Wing_right' }).ok);

  const exported = studio.runCommand('export.recipe');
  assert.ok(exported.ok && exported.result);
  const parsed = parseStudioDocument(exported.result);
  assert.ok(parsed.ok, 'receita exportada com casa em U deve ser válida');
  assert.equal(parsed.data.params.architecture?.foundationShape, 'uShape');
  assert.equal(parsed.data.params.roofType, 'hipU');

  const invalid = studio.runCommand('architecture.set', {
    options: { foundationShape: 'hexagonal' as unknown as FoundationShape },
  });
  assert.equal(invalid.ok, false, 'formato de fundação inválido deve retornar erro');
});
