import * as Three from 'three';

export interface RadialSample { angle: number; radius: number; height: number }
export interface ProfilePoint { radius: number; height: number }

const tau = Math.PI * 2;
export function radialPoint(angle: number, radius: number, height: number) {
  return new Three.Vector3(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
}

interface Vertex { position: Three.Vector3; u: number; v: number }

// Build finite, non-indexed triangles with explicit UVs. Pole triangles with
// zero area are intentionally skipped, not left for the renderer to repair.
export class SurfaceBuilder {
  private readonly positions: number[] = [];
  private readonly uvs: number[] = [];

  triangle(a: Vertex, b: Vertex, c: Vertex) {
    const cross = b.position.clone().sub(a.position).cross(c.position.clone().sub(a.position));
    if (cross.lengthSq() < 1e-14) return;
    for (const vertex of [a, b, c]) {
      this.positions.push(vertex.position.x, vertex.position.y, vertex.position.z);
      this.uvs.push(vertex.u, vertex.v);
    }
  }

  quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }

  finish() {
    const geometry = new Three.BufferGeometry();
    geometry.setAttribute('position', new Three.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('uv', new Three.Float32BufferAttribute(this.uvs, 2));
    geometry.computeVertexNormals();
    return geometry;
  }
}

export function createRadialProfile(profile: readonly ProfilePoint[], segments = 48, omitCell?: (row:number,column:number)=>boolean) {
  const surface = new SurfaceBuilder();
  const maxRadius = Math.max(...profile.map(point => point.radius));
  const arcLengths = [0];
  for (let i = 1; i < profile.length; i++) {
    const previous = profile[i - 1]!;
    const point = profile[i]!;
    arcLengths.push(arcLengths[i - 1]! + Math.hypot(point.radius - previous.radius, point.height - previous.height));
  }
  function vertex(index: number, column: number): Vertex {
    const point = profile[index]!;
    return { position: radialPoint(column / segments * tau, point.radius, point.height),
      u: column / segments * Math.max(1,Math.round(tau * maxRadius * 0.45)), v: arcLengths[index]! * 0.45 };
  }
  for (let row = 0; row + 1 < profile.length; row++) {
    for (let column = 0; column < segments; column++) {
      if(!omitCell?.(row,column)) surface.quad(vertex(row, column), vertex(row, column + 1), vertex(row + 1, column + 1), vertex(row + 1, column));
    }
  }
  return surface.finish();
}

export function createRadialBand(
  start: number, end: number, segments: number,
  lower: (angle: number) => number, upper: (angle: number) => number,
  radiusAt: (height: number) => number, reverse = false,
) {
  const surface = new SurfaceBuilder();
  function vertex(angle: number, height: number): Vertex {
    const radius = radiusAt(height);
    return { position: radialPoint(angle, radius, height), u: angle / tau * Math.max(1,Math.round(tau * radiusAt(0) * 0.45)), v: height * 0.45 };
  }
  // Subdivide vertically so a curved stem is represented even between vãos.
  const rows = 10;
  for (let column = 0; column < segments; column++) {
    const left = start + (end - start) * column / segments;
    const right = start + (end - start) * (column + 1) / segments;
    for (let row = 0; row < rows; row++) {
      const height = (angle: number, step: number) => Three.MathUtils.lerp(lower(angle), upper(angle), step / rows);
      const a = vertex(left, height(left, row));
      const b = vertex(right, height(right, row));
      const c = vertex(right, height(right, row + 1));
      const d = vertex(left, height(left, row + 1));
      if (reverse) surface.quad(a, d, c, b);
      else surface.quad(a, b, c, d);
    }
  }
  return surface.finish();
}

export function createOpeningReveal(samples: readonly RadialSample[], depth: number) {
  const surface = new SurfaceBuilder();
  for (let index = 0; index + 1 < samples.length; index++) {
    const a = samples[index]!;
    const b = samples[index + 1]!;
    const vertex = (sample: RadialSample, inset: number, u: number): Vertex => ({
      position: radialPoint(sample.angle, sample.radius - inset, sample.height), u, v: inset * 2,
    });
    surface.quad(vertex(a, 0, 0), vertex(b, 0, 1), vertex(b, depth, 1), vertex(a, depth, 0));
  }
  return surface.finish();
}

export function sampleProfileHeight(profile: readonly ProfilePoint[], radius: number) {
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1]!, b = profile[i]!;
    if (radius >= Math.min(a.radius, b.radius) && radius <= Math.max(a.radius, b.radius)) {
      if (a.radius === b.radius) return Math.max(a.height, b.height);
      return Three.MathUtils.lerp(a.height, b.height, (radius - a.radius) / (b.radius - a.radius));
    }
  }
  return profile[profile.length - 1]?.height ?? 0;
}

export function createCapSpot(x: number, z: number, radius: number, profile: readonly ProfilePoint[], phase: number) {
  const surface = new SurfaceBuilder();
  function vertex(px: number, pz: number): Vertex {
    return { position: new Three.Vector3(px, sampleProfileHeight(profile, Math.hypot(px, pz)) + 0.035, pz),
      u: px * 0.45, v: pz * 0.45 };
  }
  const center = vertex(x, z);
  const segments = 12;
  const edge = (index: number) => {
    const angle = index / segments * tau;
    const r = radius * (1 + 0.12 * Math.sin(angle * 3 + phase));
    return vertex(x + Math.sin(angle) * r, z + Math.cos(angle) * r);
  };
  for (let index = 0; index < segments; index++) surface.triangle(center, edge(index), edge(index + 1));
  return surface.finish();
}

/** Shared deformation applied to all cap meshes, not the stem or its openings. */
export function deformMushroomCap(geometry: Three.BufferGeometry, radius: number, amplitude: number, phase: number) {
  const positions = geometry.getAttribute('position');
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index), y = positions.getY(index), z = positions.getZ(index);
    const distance = Math.hypot(x, z);
    const angle = Math.atan2(x, z);
    const weight = Three.MathUtils.smoothstep(distance / radius, 0.45, 1);
    const ripple = amplitude * weight * (0.65 * Math.sin(angle * 3 + phase) + 0.35 * Math.sin(angle * 5 - phase));
    const scale = 1 + ripple * 0.06;
    positions.setXYZ(index, x * scale, y + ripple * Math.min(radius * 0.12, 0.55), z * scale);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  // The attachment at the central stem is unchanged (weight = zero).
}

/** Glazed roof opening spans exact crown cells, so the frame shares their boundary. */
export function createRoofWindow(profile:readonly ProfilePoint[], segments=48) {
  const row=3, first=segments/2-2,last=segments/2+2;
  const frame=new SurfaceBuilder(),glass=new SurfaceBuilder();
  const point=(r:number,c:number)=>radialPoint(c/segments*tau,profile[r]!.radius,profile[r]!.height);
  function vertex(row:number,col:number,offset:number):Vertex {
    const p=point(row,col);p.y+=offset;return {position:p,u:col/segments,v:row};
  }
  for(let col=first;col<last;col++){
    glass.quad(vertex(row,col,.018),vertex(row,col+1,.018),vertex(row+1,col+1,.018),vertex(row+1,col,.018));
    for(const edge of [row,row+1]){
      const a=vertex(edge,col,.006),b=vertex(edge,col+1,.006);
      const c=vertex(edge,col+1,.085),d=vertex(edge,col,.085);
      frame.quad(a,b,c,d);frame.quad(a,d,c,b);
    }
  }
  for(const col of [first,last]){
    const a=vertex(row,col,.006),b=vertex(row+1,col,.006),c=vertex(row+1,col,.085),d=vertex(row,col,.085);
    frame.quad(a,b,c,d);frame.quad(a,d,c,b);
  }
  return {frame:frame.finish(),glass:glass.finish(),omitCell:(r:number,c:number)=>r===row&&c>=first&&c<last};
}
