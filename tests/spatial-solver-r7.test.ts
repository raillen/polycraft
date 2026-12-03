import assert from 'node:assert/strict';
import test from 'node:test';
import * as Three from 'three';
import type { OrientedBox } from '../src/building/obb';
import { createAgentStudio } from '../src/core/agent-api';
import {
  classifyOrientedBoxRelation,
  resolveSpatialConflictsTransactional,
  validateSupportGraph,
} from '../src/core/spatial-solver';
import type { SpatialConflictReport, SpatialResolutionOutcome, SupportGraphReport } from '../src/core/spatial-solver';
import type { PresetName } from '../src/model/presets';

function makeObb(
  center: [number, number, number],
  half: [number, number, number],
  rotationZ = 0,
): OrientedBox {
  const cos = Math.cos(rotationZ);
  const sin = Math.sin(rotationZ);
  return {
    center: new Three.Vector3(...center),
    half: new Three.Vector3(...half),
    axes: [
      new Three.Vector3(cos, sin, 0),
      new Three.Vector3(-sin, cos, 0),
      new Three.Vector3(0, 0, 1),
    ],
  };
}

test('R7 synthetic SAT OBB: distinguishes disjoint, touch, authorized-overlap, conflict, and rotated AABB-false-positives', () => {
  // 1. Tangent boxes (touch) vs penetrating boxes (conflict)
  const boxA = makeObb([0, 0, 0], [1, 1, 1]);
  const tangentB = makeObb([2, 0, 0], [1, 1, 1]);
  const tangentResult = classifyOrientedBoxRelation(boxA, tangentB);
  assert.equal(tangentResult.relation, 'touch');

  const penetratingB = makeObb([1.7, 0, 0], [1, 1, 1]);
  const conflictResult = classifyOrientedBoxRelation(boxA, penetratingB);
  assert.equal(conflictResult.relation, 'conflict');
  assert.ok(Math.abs(conflictResult.penetrationMeters - 0.3) < 1e-3);

  // 2. Authorized overlap (e.g., trim/ornament embedded <= 0.12m into wall)
  const ornamentB = makeObb([1.92, 0, 0], [1, 1, 1]);
  const authorized = classifyOrientedBoxRelation(boxA, ornamentB, { authorizedOverlapMeters: 0.1 });
  assert.equal(authorized.relation, 'authorized-overlap');

  // 3. Rotated slender beams whose AABBs overlap strongly, while true OBBs are disjoint
  const angle = Math.PI / 4;
  const beamA = makeObb([0, 0, 0], [2, 0.15, 0.2], angle);
  const beamB = makeObb([0, 0.8, 0], [2, 0.15, 0.2], angle);
  const obbCheck = classifyOrientedBoxRelation(beamA, beamB);
  assert.equal(obbCheck.relation, 'disjoint', 'Rotated beams with overlapping AABBs must be disjoint in OBB SAT');
});

test('R7 synthetic support graph: rejects isolated cycles A->B->A, flags orphans near Y=0, and accepts authorized fictitious suspension', () => {
  // Valid grounded chain: ground -> wall -> roof
  const validGraph = validateSupportGraph(
    [
      { id: 'foundation', minY: 0, supportMode: 'grounded' },
      { id: 'wall', minY: 0.45, supportMode: 'supported' },
      { id: 'roof', minY: 3.0, supportMode: 'supported' },
    ],
    [
      { supportedId: 'wall', supporterId: 'foundation', contactKind: 'slab' },
      { supportedId: 'roof', supporterId: 'wall', contactKind: 'wall-mount' },
    ],
  );
  assert.equal(validGraph.valid, true);
  assert.equal(validGraph.unsupportedIds.length, 0);

  // Isolated floating cycle A -> B -> A must fail with support.isolatedCycle
  const cycleGraph = validateSupportGraph(
    [
      { id: 'foundation', minY: 0, supportMode: 'grounded' },
      { id: 'partA', minY: 4.0, supportMode: 'supported' },
      { id: 'partB', minY: 4.2, supportMode: 'supported' },
    ],
    [
      { supportedId: 'partA', supporterId: 'partB', contactKind: 'wall-mount' },
      { supportedId: 'partB', supporterId: 'partA', contactKind: 'wall-mount' },
    ],
  );
  assert.equal(cycleGraph.valid, false);
  assert.deepEqual(cycleGraph.cycleNodeIds, ['partA', 'partB']);
  assert.ok(cycleGraph.diagnostics.some((d) => d.code === 'support.isolatedCycle'));

  // Orphan near Y=0 without declared support edge must be flagged
  const orphanGraph = validateSupportGraph(
    [
      { id: 'foundation', minY: 0, supportMode: 'grounded' },
      { id: 'loosePost', minY: 0.15, supportMode: 'supported' },
    ],
    [],
  );
  assert.equal(orphanGraph.valid, false);
  assert.deepEqual(orphanGraph.orphanNearGroundIds, ['loosePost']);
  assert.ok(orphanGraph.diagnostics.some((d) => d.code === 'support.orphanNearGround'));

  // Authorized fictitious suspension (e.g., floating fantasy crystal/lantern) passes with info diagnostic
  const fictitiousGraph = validateSupportGraph(
    [
      { id: 'foundation', minY: 0, supportMode: 'grounded' },
      { id: 'arcaneLantern', minY: 5.5, supportMode: 'fictitious' },
    ],
    [],
  );
  assert.equal(fictitiousGraph.valid, true);
  assert.equal(fictitiousGraph.fictitiousCount, 1);
  assert.ok(fictitiousGraph.diagnostics.some((d) => d.code === 'support.fictitious' && d.severity === 'info'));
});

test('R7 real scene bug fix: mountainChalet gutters are anchored with 0 floating parts', () => {
  const chaletStudio = createAgentStudio('mountainChalet');
  const diag = chaletStudio.runCommand('export.diagnose', { includeObj: false });
  assert.equal(diag.ok, true);
  const report = diag.result as {
    status: string;
    findings: Array<{ code: string; parts?: string[] }>;
  };
  assert.equal(report.status, 'ok', 'mountainChalet should now diagnose as ok with anchored gutters');
  assert.equal(
    report.findings.some((entry) => entry.code === 'layout.floating-parts'),
    false,
    'GutterL and GutterR must no longer float on mountainChalet',
  );

  // Verify OBB intersection between GutterL/GableSlopeL and GutterR/GableSlopeR
  const leftContact = chaletStudio.runCommand('scene.intersections', { a: 'GutterL', b: 'GableSlopeL' });
  const rightContact = chaletStudio.runCommand('scene.intersections', { a: 'GutterR', b: 'GableSlopeR' });
  assert.equal(leftContact.ok, true);
  assert.equal(rightContact.ok, true);
  assert.equal(leftContact.result, true, 'GutterL must make solid OBB contact with GableSlopeL');
  assert.equal(rightContact.result, true, 'GutterR must make solid OBB contact with GableSlopeR');
});

test('R7 pilot seeds: 5 deterministic seeds per pilot pass geometry validation and spatial inspection commands', () => {
  const pilots: readonly PresetName[] = ['terraceHouse', 'mushroomHouse', 'hiveHouse'];
  const seeds = [101, 202, 303, 404, 505];

  for (const pilot of pilots) {
    const studio = createAgentStudio(pilot);
    for (const seed of seeds) {
      assert.equal(studio.runCommand('preset.load', { preset: pilot }).ok, true);
      assert.equal(studio.runCommand('seed.apply', { seed }).ok, true);

      const validation = studio.runCommand('scene.validate');
      assert.equal(validation.ok, true);
      assert.equal((validation.result as { valid: boolean }).valid, true, `${pilot} seed ${seed} failed scene.validate`);

      const conflicts = studio.runCommand('spatial.conflicts');
      assert.equal(conflicts.ok, true);
      const conflictReport = conflicts.result as SpatialConflictReport;
      assert.ok(conflictReport.inspectedParts > 0, `${pilot} seed ${seed} inspected parts`);

      const supports = studio.runCommand('spatial.supports');
      assert.equal(supports.ok, true);
      const supportReport = supports.result as SupportGraphReport;
      assert.ok(supportReport.nodeCount > 0, `${pilot} seed ${seed} support graph nodeCount`);
    }
  }
});

test('R7 transactional spatial.resolve fixes unlocked facade crowding and returns spatial.unsatisfied when locked', () => {
  const studio = createAgentStudio('terraceHouse');
  // Create a deliberately crowded facade (width 4.5m, 4 windows of 1.6m each)
  assert.equal(
    studio.runCommand('parameters.set', {
      parameters: { width: 4.5, windowColumns: 4, windowWidth: 1.6 },
    }).ok,
    true,
  );

  // Lock both windowColumns and windowWidth -> resolver must fail transactionally without mutating state
  assert.equal(
    studio.runCommand('locks.set', {
      paths: ['parameters.windowColumns', 'parameters.windowWidth'],
      mode: 'replace',
    }).ok,
    true,
  );
  const blocked = studio.runCommand('spatial.resolve', { apply: true });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.errors?.[0]?.code, 'spatial.unsatisfied');
  const blockedOutcome = blocked.result as SpatialResolutionOutcome;
  assert.equal(blockedOutcome.status, 'spatial.unsatisfied');
  assert.ok(blockedOutcome.remainingDiagnostics[0]!.alternatives.length >= 2);
  // State must remain unchanged after failed transactional resolution
  const stateAfterBlocked = studio.runCommand('state.get').result as { parameters: { windowColumns: number; windowWidth: number } };
  assert.equal(stateAfterBlocked.parameters.windowColumns, 4);
  assert.equal(stateAfterBlocked.parameters.windowWidth, 1.6);

  // Unlock windowColumns -> resolver succeeds and commits reduced column count
  assert.equal(studio.runCommand('locks.set', { paths: [], mode: 'replace' }).ok, true);
  const resolved = studio.runCommand('spatial.resolve', { apply: true });
  assert.equal(resolved.ok, true);
  const resolvedOutcome = resolved.result as SpatialResolutionOutcome;
  assert.equal(resolvedOutcome.status, 'resolved');
  assert.ok(resolvedOutcome.appliedPatches.some((patch) => patch.path === 'parameters.windowColumns'));

  const stateAfterResolve = studio.runCommand('state.get').result as { parameters: { windowColumns: number } };
  assert.ok(stateAfterResolve.parameters.windowColumns < 4);

  // Pure function direct check: already-clean parameters return status 'clean' in 1 iteration
  const clean = resolveSpatialConflictsTransactional(resolvedOutcome.parameters);
  assert.equal(clean.ok, true);
  assert.equal(clean.status, 'clean');
  assert.equal(clean.iterations, 1);
});
