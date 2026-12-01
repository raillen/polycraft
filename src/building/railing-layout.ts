import type { BuildingParameters } from '../model/parameters';
import { stairLandingDepth } from './placement';
import type { BalconyWing } from './placement';
import { stairLandingClearance } from './stair-layout';
import type { StairPlan } from './stair-layout';
import { getFreeWallSpans } from './wall-layout';
import type { WallSpan } from './wall-layout';

export const balconyRailingHeight = 0.88;
export const railingCaps = {
  solid: { extension: 0.05, height: 0.075, depth: 0.19, elevation: 0.025 },
  glass: { extension: 0.04, height: 0.055, depth: 0.075, elevation: 0 },
  bars: { extension: 0.04, height: 0.055, depth: 0.07, elevation: 0 },
  wood: { extension: 0.05, height: 0.065, depth: 0.1, elevation: 0.01 },
  ornate: { extension: 0.04, height: 0.06, depth: 0.08, elevation: 0.005 },
  cable: { extension: 0.04, height: 0.05, depth: 0.068, elevation: 0 },
} as const satisfies Record<BuildingParameters['railingType'],
  { extension: number; height: number; depth: number; elevation: number }>;

export function getBalconyLandingCenter(wing: BalconyWing, stair?: StairPlan) {
  return stair?.landing.usesBalcony && wing.side === stair.side ? stair.landing.wallCenter - wing.wallCenter : undefined;
}

export function splitRailingAtLanding(length: number, center: number | undefined) {
  if (center === undefined) return [{ center: 0, length }];
  const extent = length / 2;
  const gap: WallSpan = { left: center - stairLandingDepth / 2, right: center + stairLandingDepth / 2 };
  return getFreeWallSpans({ left: -extent, right: extent }, [gap], stairLandingClearance)
    .map(({ left, right }) => ({ center: (left + right) / 2, length: right - left }));
}
