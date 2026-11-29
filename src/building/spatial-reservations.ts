export interface Interval {
  minimum: number;
  maximum: number;
}

export interface Volume {
  horizontal: Interval;
  vertical: Interval;
  depth: Interval;
}

export interface OrientedVolume {
  centerX: number;
  centerZ: number;
  halfWidth: number;
  halfDepth: number;
  rotationY: number;
  vertical: Interval;
}

export function orientAxisAlignedVolume({ horizontal, depth, vertical }: Volume): OrientedVolume {
  return {
    centerX: (horizontal.minimum + horizontal.maximum) / 2,
    centerZ: (depth.minimum + depth.maximum) / 2,
    halfWidth: (horizontal.maximum - horizontal.minimum) / 2,
    halfDepth: (depth.maximum - depth.minimum) / 2,
    rotationY: 0,
    vertical,
  };
}

export function transformVolume(volume: OrientedVolume, centerX: number, centerZ: number, rotationY: number): OrientedVolume {
  const cosine = Math.cos(rotationY);
  const sine = Math.sin(rotationY);
  return { ...volume, centerX: centerX + volume.centerX * cosine + volume.centerZ * sine,
    centerZ: centerZ - volume.centerX * sine + volume.centerZ * cosine, rotationY: volume.rotationY + rotationY };
}

export function orientedVolumesOverlap(first: OrientedVolume, second: OrientedVolume, clearance = 0) {
  return intervalsOverlap(first.vertical, second.vertical, clearance)
    && overlapsOnLocalAxes(first, second, clearance) && overlapsOnLocalAxes(second, first, clearance);
}

function overlapsOnLocalAxes(reference: OrientedVolume, other: OrientedVolume, clearance: number) {
  const distanceX = other.centerX - reference.centerX;
  const distanceZ = other.centerZ - reference.centerZ;
  const cosine = Math.cos(reference.rotationY);
  const sine = Math.sin(reference.rotationY);
  const relativeAngle = other.rotationY - reference.rotationY;
  const absoluteCosine = Math.abs(Math.cos(relativeAngle));
  const absoluteSine = Math.abs(Math.sin(relativeAngle));
  const width = reference.halfWidth + other.halfWidth * absoluteCosine + other.halfDepth * absoluteSine;
  const depth = reference.halfDepth + other.halfWidth * absoluteSine + other.halfDepth * absoluteCosine;
  return Math.abs(distanceX * cosine - distanceZ * sine) < width + clearance - 0.000001
    && Math.abs(distanceX * sine + distanceZ * cosine) < depth + clearance - 0.000001;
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
