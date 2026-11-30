import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';

interface Part {
  name: string;
  triangles: number;
  bounds: { min: number[]; max: number[] };
}

// Varredura exaustiva: várias seeds da cafeteria não podem gerar letreiro
// atravessado, cadeiras cruzando mesas ou mesas bloqueando o acesso.
test('variações aleatórias da cafeteria permanecem geometricamente válidas', () => {
  const studio = createAgentStudio('cafeRestaurant');
  for (let seed = 1; seed <= 24; seed++) {
    const applied = studio.runCommand('seed.apply', { seed: seed * 7919 });
    assert.ok(applied.ok, `seed ${seed}`);
    const validation = studio.runCommand('scene.validate').result as { valid: boolean };
    assert.ok(validation.valid, `geometria inválida na seed ${seed}`);

    const parts = studio.runCommand('scene.graph').result as Part[];
    for (const part of parts) {
      for (const value of [...part.bounds.min, ...part.bounds.max]) {
        assert.ok(Number.isFinite(value), `${part.name} com bounds não finitos`);
      }
    }

    const letters = parts.filter(part => part.name.startsWith('SignLetter'));
    assert.ok(letters.length > 0, `letreiro ausente na seed ${seed}`);
    assert.ok(!parts.some(part => part.name === 'SignPanel'), `placa genérica duplicada na seed ${seed}`);
    const letterTop = Math.max(...letters.map(part => part.bounds.max[1] ?? 0));
    const letterBottom = Math.min(...letters.map(part => part.bounds.min[1] ?? 0));
    assert.ok(letterTop - letterBottom < 0.45, `letreiros sobrepostos na seed ${seed}`);
    for (const obstacle of ['ShopFascia', 'Floor_1_Trim', 'ParapetF']) {
      if (!parts.some(part => part.name === obstacle)) continue;
      for (const letter of letters) {
        const hit = studio.runCommand('scene.intersections', { a: letter.name, b: obstacle }).result;
        assert.equal(hit, false, `${letter.name} atravessa ${obstacle} na seed ${seed}`);
      }
    }
    for (const part of parts) {
      if (!part.name.startsWith('ShopAwning')) continue;
      for (const letter of letters) {
        const hit = studio.runCommand('scene.intersections', { a: letter.name, b: part.name }).result;
        assert.equal(hit, false, `${letter.name} atravessa toldo na seed ${seed}`);
      }
    }

    const state = studio.getState();
    const corridorHalf = state.parameters.doorWidth / 2 + 0.9;
    for (const part of parts) {
      if (!part.name.startsWith('OutdoorTable_')) continue;
      const centerX = ((part.bounds.min[0] ?? 0) + (part.bounds.max[0] ?? 0)) / 2;
      assert.ok(Math.abs(centerX) > corridorHalf, `${part.name} bloqueia o acesso na seed ${seed}`);
      const suffix = part.name.replace('OutdoorTable_', '');
      for (const companion of [
        `OutdoorChair_${suffix}_A`, `OutdoorChair_${suffix}_B`,
        `OutdoorChairBack_${suffix}_A`, `OutdoorChairBack_${suffix}_B`,
        `OutdoorUmbrellaPoleLower_${suffix}`, `OutdoorUmbrellaPoleUpper_${suffix}`,
      ]) {
        if (!parts.some(candidate => candidate.name === companion)) continue;
        const hit = studio.runCommand('scene.intersections', { a: part.name, b: companion }).result;
        assert.equal(hit, false, `${companion} cruza a mesa na seed ${seed}`);
      }
    }
  }
});