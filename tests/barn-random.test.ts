import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';

interface Part {
  name: string;
  bounds: { min: number[]; max: number[] };
}

// Varredura exaustiva do celeiro: silo apoiado, porta do feno fora do volume
// da cobertura e geometria válida em todas as seeds.
test('variações aleatórias do celeiro permanecem geometricamente válidas', () => {
  const studio = createAgentStudio('barn');
  for (let seed = 1; seed <= 16; seed++) {
    const applied = studio.runCommand('seed.apply', { seed: seed * 104729 });
    assert.ok(applied.ok, `seed ${seed}`);
    const validation = studio.runCommand('scene.validate').result as { valid: boolean };
    assert.ok(validation.valid, `geometria inválida na seed ${seed}`);

    const parts = studio.runCommand('scene.graph').result as Part[];
    for (const part of parts) {
      for (const value of [...part.bounds.min, ...part.bounds.max]) {
        assert.ok(Number.isFinite(value), `${part.name} com bounds não finitos`);
      }
    }

    if (parts.some(part => part.name === 'BarnSilo')) {
      const support = studio.runCommand('scene.supports', { name: 'BarnSilo' }).result as { gap: number } | null;
      assert.ok(support && support.gap <= 0.15, `silo sem apoio na seed ${seed}`);
      for (const obstacle of ['GambrelRoof', 'GableWall', 'BarnLoftDoor']) {
        if (!parts.some(part => part.name === obstacle)) continue;
        const hit = studio.runCommand('scene.intersections', { a: 'BarnSilo', b: obstacle }).result;
        assert.equal(hit, false, `silo cruza ${obstacle} na seed ${seed}`);
      }
    }
    if (parts.some(part => part.name === 'BarnLoftDoor') && parts.some(part => part.name === 'GambrelRoof')) {
      const hit = studio.runCommand('scene.intersections', { a: 'BarnLoftDoor', b: 'GambrelRoof' }).result;
      assert.equal(hit, false, `porta do feno dentro da cobertura na seed ${seed}`);
    }
  }
});