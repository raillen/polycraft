import * as Three from 'three';
import { createMeshOrientedBox } from '../building/obb';
import type { OrientedBox } from '../building/obb';
import { isAssetMesh } from '../building/parts';
import type { BuildingParameters } from '../model/parameters';
import { resolveHouseShape } from '../model/architecture';

export type ContactClassification =
  | 'disjoint'
  | 'touch'
  | 'coplanar'
  | 'authorized-overlap'
  | 'conflict';

export interface SpatialTolerance {
  readonly absoluteMeters: number;
  readonly relativeFactor: number;
}

export const defaultSpatialTolerance: Readonly<SpatialTolerance> = {
  absoluteMeters: 0.001,
  relativeFactor: 0.0005,
};

export interface BoxRelationResult {
  readonly relation: ContactClassification;
  readonly penetrationMeters: number;
  readonly separationAxis: readonly [number, number, number];
}

export type SupportMode = 'grounded' | 'supported' | 'fictitious';

export interface SupportNodeInput {
  readonly id: string;
  readonly minY: number;
  readonly supportMode?: SupportMode;
}

export interface SupportEdgeInput {
  readonly supportedId: string;
  readonly supporterId: string;
  readonly contactKind: 'ground' | 'slab' | 'wall-mount' | 'roof-mount' | 'cell-edge' | 'suspension';
}

export interface SupportGraphReport {
  readonly valid: boolean;
  readonly nodeCount: number;
  readonly groundedCount: number;
  readonly fictitiousCount: number;
  readonly unsupportedIds: readonly string[];
  readonly cycleNodeIds: readonly string[];
  readonly orphanNearGroundIds: readonly string[];
  readonly proofMode: 'exact-graph' | 'hybrid-obb-graph';
  readonly diagnostics: readonly { readonly severity: 'info' | 'warning' | 'error'; readonly code: string; readonly message: string; readonly nodeIds?: readonly string[] }[];
}

export interface SpatialConflictEntry {
  readonly id: string;
  readonly partA: string;
  readonly partB: string;
  readonly relation: ContactClassification;
  readonly penetrationMeters: number;
  readonly regionCenter: readonly [number, number, number];
  readonly severity: 'info' | 'warning' | 'error';
  readonly reason: string;
}

export interface SpatialConflictReport {
  readonly ok: boolean;
  readonly inspectedParts: number;
  readonly candidatePairs: number;
  readonly conflicts: readonly SpatialConflictEntry[];
  readonly authorizedContacts: number;
}

export interface SpatialResolutionOutcome {
  readonly ok: boolean;
  readonly status: 'clean' | 'resolved' | 'spatial.unsatisfied';
  readonly iterations: number;
  readonly parameters: BuildingParameters;
  readonly appliedPatches: readonly { readonly path: string; readonly before: unknown; readonly after: unknown; readonly reason: string }[];
  readonly remainingDiagnostics: readonly {
    readonly code: string;
    readonly message: string;
    readonly partIds: readonly string[];
    readonly alternatives: readonly string[];
  }[];
}

function roundMeters(value: number): number {
  const rounded = Number(value.toFixed(5));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function projectedRadius(box: OrientedBox, axis: Three.Vector3): number {
  return (
    box.half.x * Math.abs(box.axes[0].dot(axis)) +
    box.half.y * Math.abs(box.axes[1].dot(axis)) +
    box.half.z * Math.abs(box.axes[2].dot(axis))
  );
}

function effectiveTolerance(first: OrientedBox, second: OrientedBox, tolerance: SpatialTolerance): number {
  const scale = Math.max(
    first.half.x,
    first.half.y,
    first.half.z,
    second.half.x,
    second.half.y,
    second.half.z,
  );
  return tolerance.absoluteMeters + scale * tolerance.relativeFactor;
}

// SAT penetration analysis returning signed overlap depth & minimum translation axis.
export function classifyOrientedBoxRelation(
  first: OrientedBox,
  second: OrientedBox,
  options: {
    readonly authorizedOverlapMeters?: number;
    readonly tolerance?: SpatialTolerance;
  } = {},
): BoxRelationResult {
  const tolerance = options.tolerance ?? defaultSpatialTolerance;
  const tol = effectiveTolerance(first, second, tolerance);
  const authorizedLimit = options.authorizedOverlapMeters ?? 0;

  const delta = second.center.clone().sub(first.center);
  const candidateAxes: Three.Vector3[] = [...first.axes, ...second.axes];
  for (const firstAxis of first.axes) {
    for (const secondAxis of second.axes) {
      const crossAxis = firstAxis.clone().cross(secondAxis);
      if (crossAxis.lengthSq() > 1e-12) {
        candidateAxes.push(crossAxis.normalize());
      }
    }
  }

  let minimumOverlap = Infinity;
  let bestAxis = new Three.Vector3(0, 1, 0);

  for (const axis of candidateAxes) {
    const distance = Math.abs(delta.dot(axis));
    const reach = projectedRadius(first, axis) + projectedRadius(second, axis);
    const overlap = reach - distance;
    if (overlap < -tol) {
      return {
        relation: 'disjoint',
        penetrationMeters: 0,
        separationAxis: [roundMeters(axis.x), roundMeters(axis.y), roundMeters(axis.z)],
      };
    }
    if (overlap < minimumOverlap) {
      minimumOverlap = overlap;
      bestAxis = axis.clone();
      if (delta.dot(bestAxis) < 0) bestAxis.negate();
    }
  }

  const depth = Math.max(0, minimumOverlap);
  const axisTuple: [number, number, number] = [
    roundMeters(bestAxis.x),
    roundMeters(bestAxis.y),
    roundMeters(bestAxis.z),
  ];

  if (depth <= tol) {
    return { relation: 'touch', penetrationMeters: roundMeters(depth), separationAxis: axisTuple };
  }
  if (depth <= tol * 3 && Math.min(first.half.x, first.half.y, first.half.z, second.half.x, second.half.y, second.half.z) <= 0.05) {
    return { relation: 'coplanar', penetrationMeters: roundMeters(depth), separationAxis: axisTuple };
  }
  if (authorizedLimit > 0 && depth <= authorizedLimit + tol) {
    return { relation: 'authorized-overlap', penetrationMeters: roundMeters(depth), separationAxis: axisTuple };
  }

  return { relation: 'conflict', penetrationMeters: roundMeters(depth), separationAxis: axisTuple };
}

// Directed support graph validator: verifies every non-fictitious node reaches a real root,
// rejects isolated cycles (A -> B -> A), and flags orphans floating near Y=0.
export function validateSupportGraph(
  nodes: readonly SupportNodeInput[],
  edges: readonly SupportEdgeInput[],
  proofMode: 'exact-graph' | 'hybrid-obb-graph' = 'exact-graph',
): SupportGraphReport {
  const nodeMap = new Map<string, SupportNodeInput>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const supportersByNode = new Map<string, string[]>();
  for (const edge of edges) {
    const list = supportersByNode.get(edge.supportedId) ?? [];
    list.push(edge.supporterId);
    supportersByNode.set(edge.supportedId, list);
  }

  const roots = new Set<string>(['ground', 'foundation', 'terrain']);
  const fictitiousIds: string[] = [];

  for (const node of nodes) {
    if (node.supportMode === 'grounded') {
      roots.add(node.id);
    } else if (node.supportMode === 'fictitious') {
      roots.add(node.id);
      fictitiousIds.push(node.id);
    }
  }

  // BFS backward from roots via reverse adjacency to find all legitimately supported nodes.
  const dependentsBySupporter = new Map<string, string[]>();
  for (const edge of edges) {
    const list = dependentsBySupporter.get(edge.supporterId) ?? [];
    list.push(edge.supportedId);
    dependentsBySupporter.set(edge.supporterId, list);
  }

  const reached = new Set<string>(roots);
  const queue = [...roots];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const dependents = dependentsBySupporter.get(current) ?? [];
    for (const dependent of dependents) {
      if (reached.has(dependent)) continue;
      reached.add(dependent);
      queue.push(dependent);
    }
  }

  const unsupportedIds: string[] = [];
  const cycleNodeIds: string[] = [];
  const orphanNearGroundIds: string[] = [];

  for (const node of nodes) {
    if (reached.has(node.id)) continue;
    unsupportedIds.push(node.id);

    // Check if this unsupported node participates in a closed cycle (e.g. A -> B -> A).
    const visited = new Set<string>();
    const stack = [...(supportersByNode.get(node.id) ?? [])];
    let inCycle = false;
    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current === node.id) {
        inCycle = true;
        break;
      }
      if (visited.has(current)) continue;
      visited.add(current);
      for (const next of supportersByNode.get(current) ?? []) {
        stack.push(next);
      }
    }
    if (inCycle) {
      cycleNodeIds.push(node.id);
    } else if (node.minY >= 0 && node.minY <= 0.35 && (supportersByNode.get(node.id)?.length ?? 0) === 0) {
      orphanNearGroundIds.push(node.id);
    }
  }

  const diagnostics: Array<{
    severity: 'info' | 'warning' | 'error';
    code: string;
    message: string;
    nodeIds?: readonly string[];
  }> = [];

  if (fictitiousIds.length > 0) {
    diagnostics.push({
      severity: 'info',
      code: 'support.fictitious',
      message: `${fictitiousIds.length} elemento(s) com suspensão fictícia autorizada.`,
      nodeIds: fictitiousIds,
    });
  }
  if (cycleNodeIds.length > 0) {
    diagnostics.push({
      severity: 'error',
      code: 'support.isolatedCycle',
      message: `Ciclo de suporte isolado sem caminho até raiz (${cycleNodeIds.join(', ')}).`,
      nodeIds: cycleNodeIds,
    });
  }
  if (orphanNearGroundIds.length > 0) {
    diagnostics.push({
      severity: 'warning',
      code: 'support.orphanNearGround',
      message: `Elemento(s) próximos a Y=0 sem aresta de apoio declarada (${orphanNearGroundIds.join(', ')}).`,
      nodeIds: orphanNearGroundIds,
    });
  }
  const floatingOnly = unsupportedIds.filter(
    (id) => !cycleNodeIds.includes(id) && !orphanNearGroundIds.includes(id),
  );
  if (floatingOnly.length > 0) {
    diagnostics.push({
      severity: 'error',
      code: 'support.unsupported',
      message: `Elemento(s) sem caminho até raiz de suporte (${floatingOnly.join(', ')}).`,
      nodeIds: floatingOnly,
    });
  }

  return {
    valid: unsupportedIds.length === 0,
    nodeCount: nodes.length,
    groundedCount: nodes.length - unsupportedIds.length - fictitiousIds.length,
    fictitiousCount: fictitiousIds.length,
    unsupportedIds,
    cycleNodeIds,
    orphanNearGroundIds,
    proofMode,
    diagnostics,
  };
}

interface ScenePartRecord {
  readonly id: string;
  readonly name: string;
  readonly aabb: Three.Box3;
  readonly obb: OrientedBox;
}

const DECORATIVE_EXEMPT = /Smoke|Leaf|Foliage|Bush|Tree|Flower|Grass|Spot|Gill|Curtain|Blind/i;
const ACCESSORY_PART = /(Gutter|Downspout|Lantern|Sign|Post|Pillar|Chimney|Solar|Tank|Antenna|Awning|Stair|Railing|Table|Chair|Umbrella|Silo)/i;
const STRUCTURAL_PART = /(Wall|Roof|Gable|Gambrel|Hip|Shed|Slab|Floor|Foundation|Base|Deck|Balcony|Porch|Step|Cap|Stem|Hive|Cell|Rim|Shell)/i;

function collectSceneParts(root: Three.Group): ScenePartRecord[] {
  root.updateMatrixWorld(true);
  const parts: ScenePartRecord[] = [];
  let index = 0;

  root.traverse((object) => {
    if (!isAssetMesh(object)) return;
    const obb = createMeshOrientedBox(object);
    if (!obb) return;
    const aabb = new Three.Box3().setFromObject(object);
    if (!Number.isFinite(aabb.min.x) || !Number.isFinite(aabb.max.x)) return;
    const name = object.name || `Mesh_${index}`;
    parts.push({ id: `${name}#${index}`, name, aabb, obb });
    index++;
  });

  return parts;
}

export function analyzeSceneSupportGraph(root: Three.Group): SupportGraphReport {
  const parts = collectSceneParts(root);
  const nodes: SupportNodeInput[] = [];
  const edges: SupportEdgeInput[] = [];
  const contactTolerance = 0.08;
  const expanded = new Three.Box3();

  for (const part of parts) {
    if (DECORATIVE_EXEMPT.test(part.name)) continue;
    const touchesGround = part.aabb.min.y <= 0.35;
    nodes.push({
      id: part.id,
      minY: roundMeters(part.aabb.min.y),
      supportMode: touchesGround ? 'grounded' : 'supported',
    });
  }

  const activeParts = parts.filter((part) => !DECORATIVE_EXEMPT.test(part.name));
  for (let i = 0; i < activeParts.length; i++) {
    const partA = activeParts[i]!;
    if (partA.aabb.min.y <= 0.35) continue;
    expanded.copy(partA.aabb).expandByScalar(contactTolerance);

    for (let j = 0; j < activeParts.length; j++) {
      if (i === j) continue;
      const partB = activeParts[j]!;
      if (!expanded.intersectsBox(partB.aabb)) continue;
      const relation = classifyOrientedBoxRelation(partA.obb, partB.obb, {
        tolerance: { absoluteMeters: contactTolerance, relativeFactor: 0.001 },
      });
      if (relation.relation === 'disjoint') continue;

      // Support flows from lower or structural host to supported element.
      if (partB.aabb.min.y <= partA.aabb.min.y + 0.15 || STRUCTURAL_PART.test(partB.name)) {
        edges.push({
          supportedId: partA.id,
          supporterId: partB.id,
          contactKind: STRUCTURAL_PART.test(partB.name) ? 'wall-mount' : 'slab',
        });
      }
    }
  }

  return validateSupportGraph(nodes, edges, 'hybrid-obb-graph');
}

export function analyzeSceneSpatialConflicts(root: Three.Group): SpatialConflictReport {
  const parts = collectSceneParts(root);
  const conflicts: SpatialConflictEntry[] = [];
  let candidatePairs = 0;
  let authorizedContacts = 0;

  // Inspect accessory-vs-structure and accessory-vs-accessory pairs using AABB broad phase + OBB SAT narrow phase.
  const interesting = parts.filter((part) => !DECORATIVE_EXEMPT.test(part.name));

  for (let i = 0; i < interesting.length; i++) {
    const first = interesting[i]!;
    const firstIsAccessory = ACCESSORY_PART.test(first.name);
    if (!firstIsAccessory) continue;

    for (let j = i + 1; j < interesting.length; j++) {
      const second = interesting[j]!;
      if (!first.aabb.intersectsBox(second.aabb)) continue;
      candidatePairs++;

      const secondIsAccessory = ACCESSORY_PART.test(second.name);
      const isAuthorizedPair =
        first.name.split('_')[0] === second.name.split('_')[0] ||
        (!secondIsAccessory && STRUCTURAL_PART.test(second.name));

      const relation = classifyOrientedBoxRelation(first.obb, second.obb, {
        authorizedOverlapMeters: isAuthorizedPair ? 0.18 : 0.04,
      });

      if (relation.relation === 'disjoint') continue;
      if (relation.relation === 'touch' || relation.relation === 'authorized-overlap') {
        authorizedContacts++;
        continue;
      }

      // Only flag deep non-authorized penetrations (> 12 cm) between independent components.
      if (relation.penetrationMeters > 0.12 && !isAuthorizedPair) {
        const midpoint: [number, number, number] = [
          roundMeters((first.obb.center.x + second.obb.center.x) / 2),
          roundMeters((first.obb.center.y + second.obb.center.y) / 2),
          roundMeters((first.obb.center.z + second.obb.center.z) / 2),
        ];
        conflicts.push({
          id: `conflict/${first.name}__${second.name}`,
          partA: first.name,
          partB: second.name,
          relation: relation.relation,
          penetrationMeters: relation.penetrationMeters,
          regionCenter: midpoint,
          severity: 'warning',
          reason: `Penetração OBB de ${relation.penetrationMeters}m entre ${first.name} e ${second.name}.`,
        });
      }
    }
  }

  return {
    ok: conflicts.length === 0,
    inspectedParts: interesting.length,
    candidatePairs,
    conflicts,
    authorizedContacts,
  };
}

function isLocked(path: string, lockedPaths: readonly string[]): boolean {
  return lockedPaths.some((locked) => locked === path || path.startsWith(`${locked}.`));
}

// Bounded transactional spatial conflict resolver respecting lockedPaths and loop guards.
export function resolveSpatialConflictsTransactional(
  parameters: BuildingParameters,
  options: {
    readonly lockedPaths?: readonly string[];
    readonly maxIterations?: number;
  } = {},
): SpatialResolutionOutcome {
  const lockedPaths = options.lockedPaths ?? [];
  const maxIterations = Math.max(1, Math.min(12, options.maxIterations ?? 6));
  let working = structuredClone(parameters);
  const appliedPatches: Array<{ path: string; before: unknown; after: unknown; reason: string }> = [];
  const remainingDiagnostics: Array<{
    code: string;
    message: string;
    partIds: readonly string[];
    alternatives: readonly string[];
  }> = [];

  const seenStates = new Set<string>();
  let iterations = 0;

  while (iterations < maxIterations) {
    const stateSignature = JSON.stringify({
      width: working.width,
      depth: working.depth,
      windowWidth: working.windowWidth,
      windowColumns: working.windowColumns,
      doorWidth: working.doorWidth,
      balconyDepth: working.balconyDepth,
      roofType: working.roofType,
      foundationShape: resolveHouseShape(working),
      signText: working.architecture?.signText,
    });
    if (seenStates.has(stateSignature)) {
      break;
    }
    seenStates.add(stateSignature);
    iterations++;

    let changed = false;

    // Rule 1: Ensure front door + window columns fit within facade width with clearance.
    const availableFacade = working.width - 0.6;
    const requestedWindowSpan = working.windowColumns * (working.windowWidth + 0.25);
    if (!working.mushroom && !working.hive && requestedWindowSpan > availableFacade) {
      if (!isLocked('parameters.windowColumns', lockedPaths) && working.windowColumns > 1) {
        const fittedCols = Math.max(1, Math.floor(availableFacade / (working.windowWidth + 0.25)));
        if (fittedCols < working.windowColumns) {
          appliedPatches.push({
            path: 'parameters.windowColumns',
            before: working.windowColumns,
            after: fittedCols,
            reason: 'Reduzido número de colunas para evitar sobreposição de janelas na fachada.',
          });
          working = { ...working, windowColumns: fittedCols };
          changed = true;
          continue;
        }
      }
      if (!isLocked('parameters.windowWidth', lockedPaths)) {
        const fittedWidth = Number(
          Math.max(0.5, availableFacade / working.windowColumns - 0.25).toFixed(2),
        );
        if (fittedWidth < working.windowWidth) {
          appliedPatches.push({
            path: 'parameters.windowWidth',
            before: working.windowWidth,
            after: fittedWidth,
            reason: 'Largura das janelas ajustada para respeitar a largura útil da fachada.',
          });
          working = { ...working, windowWidth: fittedWidth };
          changed = true;
          continue;
        }
      }
      remainingDiagnostics.push({
        code: 'spatial.unsatisfied',
        message: 'Conflito de largura de janelas na fachada não pôde ser resolvido devido a caminhos bloqueados.',
        partIds: ['facade/front', 'opening/window'],
        alternatives: ['Desbloquear parameters.windowColumns', 'Desbloquear parameters.windowWidth', 'Aumentar parameters.width'],
      });
      return {
        ok: false,
        status: 'spatial.unsatisfied',
        iterations,
        parameters, // Preserve previous valid parameters transactionally.
        appliedPatches: [],
        remainingDiagnostics,
      };
    }

    // Rule 2: Keep foundationShape and L/T/U roof synchronized.
    const shape = resolveHouseShape(working);
    if (
      !working.mushroom &&
      !working.hive &&
      shape !== 'rectangle' &&
      working.roofType !== 'flat' &&
      ((shape === 'lShape' && working.roofType !== 'hipL') ||
        (shape === 'tShape' && working.roofType !== 'hipT') ||
        (shape === 'uShape' && working.roofType !== 'hipU'))
    ) {
      const targetRoof = shape === 'lShape' ? 'hipL' : shape === 'tShape' ? 'hipT' : 'hipU';
      if (!isLocked('parameters.roofType', lockedPaths)) {
        appliedPatches.push({
          path: 'parameters.roofType',
          before: working.roofType,
          after: targetRoof,
          reason: `Telhado alinhado à planta ${shape} para evitar exposição de alas sem cobertura.`,
        });
        working = { ...working, roofType: targetRoof };
        changed = true;
        continue;
      }
      remainingDiagnostics.push({
        code: 'spatial.unsatisfied',
        message: `Telhado "${working.roofType}" bloqueado conflita com planta "${shape}".`,
        partIds: ['volume/main/roof', 'volume/wing'],
        alternatives: ['Desbloquear parameters.roofType', 'Alterar foundationShape para rectangle'],
      });
      return {
        ok: false,
        status: 'spatial.unsatisfied',
        iterations,
        parameters,
        appliedPatches: [],
        remainingDiagnostics,
      };
    }

    if (!changed) break;
  }

  return {
    ok: true,
    status: appliedPatches.length > 0 ? 'resolved' : 'clean',
    iterations,
    parameters: working,
    appliedPatches,
    remainingDiagnostics: [],
  };
}
