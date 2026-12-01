import type * as Three from 'three';

export type ArticulationElement =
  | 'door'
  | 'window'
  | 'shutter'
  | 'blinds'
  | 'balconyDoor'
  | 'garageDoor';

export type ArticulationKind = 'hinge' | 'slide' | 'roll' | 'tilt';

export type ArticulationAxis = 'x' | 'y' | 'z';

export type ArticulationState = 'closed' | 'ajar' | 'open';

export interface ArticulationMetadata {
  id: string;
  element: ArticulationElement;
  kind: ArticulationKind;
  axis: ArticulationAxis;
  state: ArticulationState;
  openness: number;
  minValue: number;
  maxValue: number;
  currentValue: number;
  pivotLabel?: string;
}

export interface ArticulationSummary extends ArticulationMetadata {
  objectName: string;
  worldPosition: [number, number, number];
}

export function attachArticulation(
  object: Three.Object3D,
  metadata: ArticulationMetadata,
): void {
  const clampedOpenness = Math.max(0, Math.min(1, metadata.openness));
  object.userData.articulation = {
    ...metadata,
    openness: Number(clampedOpenness.toFixed(3)),
    minValue: Number(metadata.minValue.toFixed(4)),
    maxValue: Number(metadata.maxValue.toFixed(4)),
    currentValue: Number(metadata.currentValue.toFixed(4)),
  } satisfies ArticulationMetadata;
}

export function isArticulationMetadata(
  value: unknown,
): value is ArticulationMetadata {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.element === 'string' &&
    typeof candidate.kind === 'string' &&
    typeof candidate.axis === 'string' &&
    typeof candidate.state === 'string' &&
    typeof candidate.openness === 'number' &&
    typeof candidate.minValue === 'number' &&
    typeof candidate.maxValue === 'number' &&
    typeof candidate.currentValue === 'number'
  );
}

export function collectArticulations(
  root: Three.Object3D,
): ArticulationSummary[] {
  const summaries: ArticulationSummary[] = [];
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    const metadata = object.userData?.articulation;
    if (!isArticulationMetadata(metadata)) {
      return;
    }
    const elements = object.matrixWorld.elements;
    summaries.push({
      ...metadata,
      objectName: object.name || metadata.id,
      worldPosition: [
        Number((elements[12] ?? 0).toFixed(3)),
        Number((elements[13] ?? 0).toFixed(3)),
        Number((elements[14] ?? 0).toFixed(3)),
      ],
    });
  });
  return summaries;
}

export function resolveOpenStateRatio(
  state: 'none' | 'closed' | 'ajar' | 'half' | 'open',
): number {
  if (state === 'open') {
    return 1;
  }
  if (state === 'ajar' || state === 'half') {
    return 0.45;
  }
  return 0;
}
