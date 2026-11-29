import type { BuildingParameters } from './parameters';

export const facadeSides = ['front', 'back', 'right', 'left'] as const;
export type FacadeSide = (typeof facadeSides)[number];

export const maximumWindowColumns = 6;

export interface WindowLayout {
  readonly counts: Readonly<Record<FacadeSide, number>>;
  readonly linkSides: boolean;
}

export function getAutomaticWindowCounts(columns: number, width: number, depth: number, isSetback = false) {
  const facing = isSetback ? Math.max(1, columns - 1) : columns;
  const lateral = Math.max(1, Math.round(columns * depth / width));
  return { front: facing, back: facing, left: lateral, right: lateral };
}

export function createWindowLayout({ windowColumns, width, depth }: BuildingParameters): WindowLayout {
  const counts = getAutomaticWindowCounts(windowColumns, width, depth);
  for (const side of facadeSides) counts[side] = Math.min(maximumWindowColumns, counts[side]);
  return { counts, linkSides: false };
}

export function setWindowLayoutEnabled(parameters: BuildingParameters, enabled: boolean): BuildingParameters {
  const { windowLayout, ...automatic } = parameters;
  if (enabled) return windowLayout ? parameters : { ...automatic, windowLayout: createWindowLayout(parameters) };
  return windowLayout ? automatic : parameters;
}

export function setWindowColumnCount(parameters: BuildingParameters, side: FacadeSide, count: number): BuildingParameters {
  const { windowLayout } = parameters;
  if (!windowLayout || !Number.isInteger(count) || count < 0 || count > maximumWindowColumns) return parameters;
  if (count === windowLayout.counts[side]) return parameters;
  const counts = { ...windowLayout.counts, [side]: count };
  if (windowLayout.linkSides && (side === 'left' || side === 'right')) {
    counts.left = count;
    counts.right = count;
  }
  return { ...parameters, windowLayout: { ...windowLayout, counts } };
}

export function setWindowSideLink(parameters: BuildingParameters, linkSides: boolean): BuildingParameters {
  const { windowLayout } = parameters;
  if (!windowLayout || linkSides === windowLayout.linkSides) return parameters;
  const { counts } = windowLayout;
  const nextCounts = linkSides ? { ...counts, right: counts.left } : counts;
  return { ...parameters, windowLayout: { counts: nextCounts, linkSides } };
}
