import type { ArchitectureOptions } from '../model/architecture';
import type { WallOpening } from './wall-layout';
import type { FacadePoint } from './window-profiles';

export interface FacadeWear {
  length: number;
  height: number;
  strength: number;
  nearGround: boolean;
  runoff: readonly { x: number; y: number; width: number; length: number }[];
}

export function planFacadeWear(
  length: number, height: number, nearGround: boolean, wear: ArchitectureOptions['facadeWear'],
  openings: readonly WallOpening[], windowContours: readonly FacadePoint[][],
): FacadeWear | undefined {
  if (wear === 'clean') return undefined;
  const profiles = [
    ...openings.filter(opening => ['bay', 'corner', 'shop'].includes(opening.kind))
      .map(({ left, right, bottom }) => ({ left, right, getSill: () => bottom })),
    ...windowContours.map(points => ({
      left: Math.min(...points.map(([x]) => x)),
      right: Math.max(...points.map(([x]) => x)),
      getSill: (x: number) => lowerContourAt(points, x),
    })),
  ];
  const strength = wear === 'light' ? 0.36 : 0.82;
  const runoff = profiles.flatMap(({ left, right, getSill }) => {
    const width = right - left;
    return [0.2, 0.79].flatMap((position, index) => {
      const x = left + width * position;
      const sill = getSill(x);
      if (!Number.isFinite(sill) || sill <= 0.08) return [];
      return [{
        x, y: sill,
        width: Math.min(0.23, 0.055 + width * 0.085),
        length: Math.min(sill, height * (0.12 + index * 0.065) * (0.8 + strength * 0.5)),
      }];
    });
  });
  if (!nearGround && runoff.length === 0) return undefined;
  return { length, height, strength, nearGround, runoff };
}

function lowerContourAt(points: readonly FacadePoint[], x: number) {
  let sill = Infinity;
  for (const [index, [startX, startY]] of points.entries()) {
    const [endX, endY] = points[(index + 1) % points.length]!;
    if (startX === endX || x < Math.min(startX, endX) || x > Math.max(startX, endX)) continue;
    const fraction = (x - startX) / (endX - startX);
    sill = Math.min(sill, startY + fraction * (endY - startY));
  }
  return sill;
}
