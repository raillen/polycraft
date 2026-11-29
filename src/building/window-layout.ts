import type { ArchitectureOptions } from '../model/architecture';
import { getFacadeWindowOptions } from '../model/facade-window-options';
import type { BuildingParameters } from '../model/parameters';
import { facadeSides, getAutomaticWindowCounts } from '../model/window-layout';
import type { FloorPlacement } from './parts';
import { balconyWalkingHeight, penthouseDeckThickness } from './placement';
import type { BalconyWing } from './placement';
import type { ShutterAngles } from './shutter-motion';
import type { StairPlan } from './stair-layout';
import { fitWidestWallSpan, getFloorWalls, getFreeWallSpans, getWallBlockers, getWallObstacles, hasWallSpanClearance } from './wall-layout';
import type { FacadeAdjustment, WallObstacle, WallOpenings, WallReservations, WallSide, WallSpan } from './wall-layout';
import { fitFloorShutters } from './window-shutter-layout';

export interface WindowPlacement {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  subdivisions: number;
  allowFlowerBox: boolean;
  shutterAngles?: ShutterAngles;
}

export type FloorWindowPlan = Record<WallSide, WindowPlacement[]>;

interface WallWindowGrid {
  length: number;
  columns: number;
  hasCustomCount: boolean;
}

export function planFloorWindows(
  parameters: BuildingParameters, floor: FloorPlacement, openings: WallOpenings, reservations: WallReservations,
  architecture: ArchitectureOptions, wings: readonly BalconyWing[], stair?: StairPlan,
) {
  const automaticCounts = getAutomaticWindowCounts(parameters.windowColumns, floor.width, floor.depth, floor.isSetback);
  const { windowLayout } = parameters;
  const walls = getFloorWalls(floor);
  const plan: FloorWindowPlan = { front: [], back: [], right: [], left: [] };
  const adjustments: FacadeAdjustment[] = [];

  for (const side of facadeSides) {
    if (openings[side].some(opening => opening.kind === 'shop')) continue;
    const columns = windowLayout?.counts[side] ?? automaticCounts[side];
    const wing = wings.find(wing => wing.side === side);
    const deckHeight = wing ? balconyWalkingHeight
      : floor.isSetback && !floor.offsetZ ? penthouseDeckThickness : 0;
    const windowElevation = getWindowElevation(parameters, deckHeight);
    const grid = { length: walls[side].length, columns, hasCustomCount: Boolean(windowLayout) };
    const isFront = side === 'front';
    const { shutters, hasFlowerBoxes } = getFacadeWindowOptions(parameters, side, architecture.shutters);
    const windowBottom = windowElevation.center - windowElevation.height / 2;
    const allowFlowerBox = hasFlowerBoxes && parameters.windowType !== 'round'
      && windowBottom - parameters.windowFrame - 0.27 > deckHeight + 0.025;
    const obstacles = [...openings[side], ...reservations[side]];
    const conflicting = architecture.hasDetailedFacade
      ? getWindowObstacles(obstacles, windowElevation, parameters, allowFlowerBox)
      : obstacles;
    const slots = planWindowSlots(parameters, grid, conflicting, shutters, floor.index === 0 && isFront);
    plan[side] = slots.map(({ centerX, width, subdivisions }) =>
      ({ centerX, width, subdivisions, centerY: windowElevation.center, height: windowElevation.height, allowFlowerBox }));
    if (architecture.hasDetailedFacade && conflicting.length) {
      const baseline = planWindowSlots(parameters, grid, [], shutters, floor.index === 0 && isFront);
      appendWindowAdjustments(adjustments, side, baseline, slots, conflicting, windowElevation, parameters.windowFrame);
    }
  }
  return { plan, adjustments, shutterAdjustments: fitFloorShutters(parameters, floor, plan, openings, reservations, architecture, wings, stair) };
}

function getWindowObstacles(
  obstacles: readonly WallObstacle[], { center, height }: ReturnType<typeof getWindowElevation>,
  { windowFrame }: BuildingParameters, hasPlanter: boolean,
) {
  return getWallObstacles(obstacles, {
    minimum: center - height / 2 - windowFrame - (hasPlanter ? 0.27 : 0.08),
    maximum: center + height / 2 + windowFrame,
  }, { minimum: -0.18, maximum: hasPlanter ? 0.47 : 0.18 });
}

function appendWindowAdjustments(
  adjustments: FacadeAdjustment[], side: WallSide, baseline: readonly WindowSlot[],
  installed: readonly WindowSlot[], obstacles: readonly WallObstacle[],
  elevation: ReturnType<typeof getWindowElevation>, frameThickness: number,
) {
  for (const slot of baseline) {
    const original = { left: slot.centerX - slot.width / 2, right: slot.centerX + slot.width / 2 };
    const current = slot.index === undefined
      ? installed.reduce<WindowSlot | undefined>((widest, candidate) => !widest || candidate.width > widest.width ? candidate : widest, undefined)
      : installed.find(candidate => candidate.index === slot.index);
    if (current && Math.abs(current.centerX - slot.centerX) < 0.000001 && Math.abs(current.width - slot.width) < 0.000001) continue;
    const blockers = getWallBlockers(original, obstacles, frameThickness + 0.15);
    if (!blockers.length) continue;
    adjustments.push({
      source: 'ordinary-window', side, preferred: { ...original, bottom: elevation.center - elevation.height / 2, top: elevation.center + elevation.height / 2 },
      change: !current ? 'omitted' : current.width < slot.width - 0.000001 ? 'narrowed' : 'relocated',
      blockers,
    });
  }
}

type WindowSlot = { centerX: number; width: number; subdivisions: number; index?: number };

function planWindowSlots(
  parameters: BuildingParameters, grid: WallWindowGrid, reservations: readonly WallSpan[],
  shutters: ArchitectureOptions['shutters'], isGroundEntrance: boolean,
): WindowSlot[] {
  const { length, columns } = grid;
  if (columns <= 0) return [];
  if (!grid.hasCustomCount && parameters.windowType === 'panoramic' && !isGroundEntrance && shutters === 'none') {
    const preferredWidth = Math.max(parameters.windowWidth * columns * 0.72, length * 0.72);
    const extent = length / 2 - 0.375;
    const strip = fitWidestWallSpan({ left: -extent, right: extent }, reservations, parameters.windowFrame + 0.13, preferredWidth);
    if (strip.width > 0.85) {
      const subdivisions = Math.max(1, Math.round(columns * strip.width / Math.min(preferredWidth, length - 0.75)));
      return [{ ...strip, subdivisions }];
    }
  }
  const slots = getWindowSlots(parameters, grid, reservations, shutters);
  const fitted = grid.hasCustomCount && slots.length < columns
    ? distributeWindowsAcrossFreeSpans(parameters, grid, reservations, shutters)
    : slots;
  return (fitted.length > slots.length ? fitted : slots).map(slot => ({ ...slot, subdivisions: 1 }));
}

function distributeWindowsAcrossFreeSpans(
  parameters: BuildingParameters, grid: WallWindowGrid, reservations: readonly WallSpan[], shutters: ArchitectureOptions['shutters'],
) {
  const extent = grid.length / 2 - 0.4;
  const spans = getFreeWallSpans({ left: -extent, right: extent }, reservations, 0.04);
  const groups = spans.map(span => ({ span, slots: [] as ReturnType<typeof getWindowSlots> }));

  for (let placed = 0; placed < grid.columns; placed++) {
    let bestCapacity = 0;
    let selected: { group: (typeof groups)[number]; slots: ReturnType<typeof getWindowSlots> } | undefined;
    for (const group of groups) {
      const columns = group.slots.length + 1;
      const spanWidth = group.span.right - group.span.left;
      const capacity = spanWidth / columns;
      if (capacity <= bestCapacity) continue;
      const slots = getWindowSlots(parameters, { ...grid, length: spanWidth + 0.8, columns }, [], shutters);
      if (slots.length !== columns) continue;
      bestCapacity = capacity;
      selected = { group, slots };
    }
    if (!selected) break;
    selected.group.slots = selected.slots;
  }

  return groups.flatMap(({ span, slots }) => {
    const center = (span.left + span.right) / 2;
    return slots.map(slot => ({ ...slot, centerX: slot.centerX + center }));
  }).map((slot, index) => ({ ...slot, index }));
}

function getWindowElevation(parameters: BuildingParameters, deckHeight: number) {
  const bottom = deckHeight + 0.045 + parameters.windowFrame * 1.6;
  const top = parameters.floorHeight - (parameters.hasFloorTrim ? 0.21 : 0.025) - parameters.windowFrame;
  const height = Math.min(parameters.windowHeight, parameters.floorHeight - 0.48, top - bottom);
  const center = Math.max(bottom + height / 2, Math.min(parameters.floorHeight * 0.54, top - height / 2));
  return { center, height };
}

function getWindowSlots(
  parameters: BuildingParameters, { length, columns }: WallWindowGrid,
  reservations: readonly WallSpan[], shutters: ArchitectureOptions['shutters'],
) {
  const usableWidth = length - 0.8;
  const slotWidth = usableWidth / columns;
  const width = Math.min(parameters.windowWidth, (slotWidth - 0.26) / (shutters === 'open' ? 1.5 : 1));
  if (width < 0.35) return [];
  const widthMultiplier = shutters === 'open' ? 1.9 : 1;
  const trimPadding = parameters.windowFrame + 0.09;
  const slots = [];
  for (let index = 0; index < columns; index++) {
    const left = -usableWidth / 2 + slotWidth * index;
    const centerX = left + slotWidth * 0.5;
    const halfWidth = Math.max(width * widthMultiplier / 2 + 0.025, width / 2 + trimPadding);
    const bodyHalfWidth = width / 2 + trimPadding;
    const originalSpan = { left: centerX - bodyHalfWidth, right: centerX + bodyHalfWidth };
    if (halfWidth + 0.035 <= slotWidth / 2 && hasWallSpanClearance(originalSpan, reservations, 0.04)) {
      slots.push({ centerX, width, index });
      continue;
    }
    const span = fitWidestWallSpan({ left: left + 0.035, right: left + slotWidth - 0.035 },
      reservations, 0.04, slotWidth, centerX);
    const fittedWidth = Math.min(width, (slotWidth - 0.12) / widthMultiplier, span.width - trimPadding * 2);
    if (fittedWidth >= 0.35) slots.push({ centerX: span.centerX, width: fittedWidth, index });
  }
  return slots;
}
