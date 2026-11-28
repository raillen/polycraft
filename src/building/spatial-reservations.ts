export interface Interval {
  minimum: number;
  maximum: number;
}

export interface Volume {
  horizontal: Interval;
  vertical: Interval;
  depth: Interval;
}

export function intervalsOverlap(first: Interval, second: Interval, clearance = 0) {
  return first.minimum < second.maximum + clearance - 0.000001
    && second.minimum < first.maximum + clearance - 0.000001;
}

export function volumesOverlap(first: Volume, second: Volume, clearance = 0) {
  return intervalsOverlap(first.horizontal, second.horizontal, clearance)
    && intervalsOverlap(first.vertical, second.vertical, clearance)
    && intervalsOverlap(first.depth, second.depth, clearance);
}
