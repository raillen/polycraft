import type { SurfaceDefinition, Vec3 } from './building-plan';

export interface SurfaceSample {
  readonly u: number;
  readonly v: number;
  readonly position: Vec3;
  readonly normal: Vec3;
  readonly tangent: Vec3;
  readonly bitangent: Vec3;
}

export interface SurfaceFrame {
  readonly surfaceId: string;
  readonly u: number;
  readonly v: number;
  readonly origin: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly normal: Vec3;
  readonly rigidScale: Vec3;
  readonly arcLengthScaleU: number;
  readonly arcLengthScaleV: number;
}

export interface SurfaceProjection {
  readonly surfaceId: string;
  readonly u: number;
  readonly v: number;
  readonly position: Vec3;
  readonly normal: Vec3;
  readonly distanceMeters: number;
  readonly insideBoundary: boolean;
}

export interface OpeningPlanRequest {
  readonly uCenter: number;
  readonly vCenter: number;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly clearanceMeters?: number;
  readonly minimumWidthMeters?: number;
  readonly minimumHeightMeters?: number;
}

export interface OpeningClipResult {
  readonly ok: boolean;
  readonly clipped: boolean;
  readonly uCenter: number;
  readonly vCenter: number;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly worldCenter: Vec3;
  readonly diagnostics: readonly { readonly code: string; readonly message: string }[];
}

const EPSILON = 1e-6;

function roundValue(value: number): number {
  const rounded = Number(value.toFixed(5));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function vec3(x: number, y: number, z: number): Vec3 {
  return [roundValue(x), roundValue(y), roundValue(z)];
}

function sub(a: Vec3, b: Vec3): [number, number, number] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: readonly [number, number, number], b: readonly [number, number, number]): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function length(v: readonly [number, number, number]): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function normalize(v: readonly [number, number, number]): [number, number, number] {
  const mag = length(v);
  if (!Number.isFinite(mag) || mag < EPSILON) {
    throw new Error('Derivada ou vetor normal degenerado ao construir frame de superfície.');
  }
  return [v[0] / mag, v[1] / mag, v[2] / mag];
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function planarBasisFromNormal(normalInput: Vec3): {
  normal: [number, number, number];
  tangent: [number, number, number];
  bitangent: [number, number, number];
} {
  const normal = normalize(normalInput);
  const referenceUp: [number, number, number] = Math.abs(normal[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0];
  const tangent = normalize(cross(referenceUp, normal));
  const bitangent = normalize(cross(normal, tangent));
  return { normal, tangent, bitangent };
}

function evalMushroomStemPosition(
  u: number,
  v: number,
  params: Readonly<Record<string, number>>,
): [number, number, number] {
  const stemRadius = params.stemRadius ?? 2.05;
  const stemHeight = params.stemHeight ?? 3.35;
  const widthScale = params.widthScale ?? 1;
  const depthScale = params.depthScale ?? 1;
  const bendX = params.bendX ?? 0;
  const bendZ = params.bendZ ?? 0;
  const twistDeg = params.twist ?? 0;

  // Periodic azimuth around stem (u=0 -> +Z entrance face).
  const angle = (((u % 1) + 1) % 1) * Math.PI * 2;
  const clampedV = clamp01(v);
  const y = clampedV * stemHeight;
  // Subtle organic taper matching mushroom stem profile.
  const radiusFactor = 1.04 - 0.14 * clampedV + 0.06 * Math.sin(clampedV * Math.PI);
  const baseX = Math.sin(angle) * stemRadius * radiusFactor * widthScale;
  const baseZ = Math.cos(angle) * stemRadius * radiusFactor * depthScale;

  // Exact smoothstep deformation law shared with src/building/mushroom-deformation.ts.
  const progress = clamp01((y - 0.22) / Math.max(0.1, stemHeight));
  const weight = progress * progress * (3 - 2 * progress);
  const theta = (twistDeg * Math.PI / 180) * weight;

  const worldX = baseX * Math.cos(theta) + baseZ * Math.sin(theta) + bendX * weight;
  const worldZ = baseZ * Math.cos(theta) - baseX * Math.sin(theta) + bendZ * weight;
  return [worldX, y, worldZ];
}

function evalMushroomCapPosition(
  u: number,
  v: number,
  origin: Vec3,
  params: Readonly<Record<string, number>>,
): [number, number, number] {
  const capHeight = params.capHeight ?? 1.85;
  const capOverhang = params.capOverhang ?? 1.28;
  const capRadius = 2.05 + capOverhang;
  const asymmetry = params.capAsymmetry ?? 0.12;

  const angle = (((u % 1) + 1) % 1) * Math.PI * 2;
  // Clamp away from exact pole (v=1) to guarantee non-degenerate tangent derivatives.
  const clampedV = Math.min(0.985, Math.max(0.015, v));
  const radialScale = Math.cos(clampedV * Math.PI * 0.5) * (1 + asymmetry * Math.sin(angle));
  const r = Math.max(0.05, capRadius * radialScale);
  const y = origin[1] + Math.sin(clampedV * Math.PI * 0.5) * capHeight;
  const x = origin[0] + Math.sin(angle) * r;
  const z = origin[2] + Math.cos(angle) * r;
  return [x, y, z];
}

function sampleCurvedLoftSurface(surface: SurfaceDefinition, u: number, v: number): SurfaceSample {
  const params = surface.geometry.curvatureParams ?? {};
  const du = 1e-3;
  const dv = 1e-3;
  const isCap = surface.role === 'organic-cap' || surface.role === 'organic-gills';
  const evaluate = (uu: number, vv: number) =>
    isCap
      ? evalMushroomCapPosition(uu, vv, surface.geometry.origin, params)
      : evalMushroomStemPosition(uu, vv, params);

  const clampedV = isCap ? Math.min(0.98, Math.max(0.02, v)) : clamp01(v);
  const vMinus = Math.max(isCap ? 0.015 : 0, clampedV - dv);
  const vPlus = Math.min(isCap ? 0.985 : 1, clampedV + dv);

  const pos = evaluate(u, clampedV);
  const posUPlus = evaluate(u + du, clampedV);
  const posUMinus = evaluate(u - du, clampedV);
  const posVPlus = evaluate(u, vPlus);
  const posVMinus = evaluate(u, vMinus);

  const dU = sub(posUPlus, posUMinus);
  const dV = sub(posVPlus, posVMinus);

  const tangent = normalize(dU);
  const rawBitangent = normalize(dV);
  const rawNormal = surface.role === 'organic-gills'
    ? cross(rawBitangent, tangent)
    : cross(tangent, rawBitangent);
  const normal = normalize(rawNormal);
  // Re-orthogonalize bitangent so (tangent, bitangent, normal) is strictly orthonormal.
  const bitangent = normalize(cross(normal, tangent));

  return {
    u: roundValue(((u % 1) + 1) % 1),
    v: roundValue(clampedV),
    position: vec3(pos[0], pos[1], pos[2]),
    normal: vec3(normal[0], normal[1], normal[2]),
    tangent: vec3(tangent[0], tangent[1], tangent[2]),
    bitangent: vec3(bitangent[0], bitangent[1], bitangent[2]),
  };
}

export function getSurfaceMetricExtents(surface: SurfaceDefinition): {
  widthMeters: number;
  heightMeters: number;
} {
  if (surface.geometry.kind === 'curved-loft') {
    const params = surface.geometry.curvatureParams ?? {};
    if (surface.role === 'organic-stem') {
      const rx = (params.stemRadius ?? 2.05) * (params.widthScale ?? 1);
      const rz = (params.stemRadius ?? 2.05) * (params.depthScale ?? 1);
      // Ramanujan ellipse circumference approximation for real arc-length metric.
      const perimeter = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
      return {
        widthMeters: roundValue(perimeter),
        heightMeters: roundValue(params.stemHeight ?? 3.35),
      };
    }
    const radius = 2.05 + (params.capOverhang ?? 1.28);
    return {
      widthMeters: roundValue(2 * Math.PI * radius),
      heightMeters: roundValue(Math.hypot(radius, params.capHeight ?? 1.85)),
    };
  }
  return {
    widthMeters: roundValue(Math.max(0.1, surface.geometry.width ?? 1)),
    heightMeters: roundValue(Math.max(0.1, surface.geometry.height ?? 1)),
  };
}

export function sampleSurface(surface: SurfaceDefinition, u: number, v: number): SurfaceSample {
  if (!Number.isFinite(u) || !Number.isFinite(v)) {
    throw new Error('Coordenadas paramétricas (u, v) devem ser finitas.');
  }

  if (surface.geometry.kind === 'curved-loft') {
    return sampleCurvedLoftSurface(surface, u, v);
  }

  const clampedU = clamp01(u);
  const clampedV = clamp01(v);
  const width = Math.max(0.1, surface.geometry.width ?? 1);
  const height = Math.max(0.1, surface.geometry.height ?? 1);
  const { normal, tangent, bitangent } = planarBasisFromNormal(surface.geometry.normal);

  const offsetU = (clampedU - 0.5) * width;
  const offsetV = (clampedV - 0.5) * height;
  const origin = surface.geometry.origin;

  return {
    u: roundValue(clampedU),
    v: roundValue(clampedV),
    position: vec3(
      origin[0] + tangent[0] * offsetU + bitangent[0] * offsetV,
      origin[1] + tangent[1] * offsetU + bitangent[1] * offsetV,
      origin[2] + tangent[2] * offsetU + bitangent[2] * offsetV,
    ),
    normal: vec3(normal[0], normal[1], normal[2]),
    tangent: vec3(tangent[0], tangent[1], tangent[2]),
    bitangent: vec3(bitangent[0], bitangent[1], bitangent[2]),
  };
}

// Rigid component mounting frame: preserves orthonormal [1, 1, 1] hardware scale even
// when mounted on non-uniformly scaled or bent/twisted organic shells (e.g. Mushroom House).
export function createSurfaceFrame(surface: SurfaceDefinition, u: number, v: number): SurfaceFrame {
  const sample = sampleSurface(surface, u, v);
  const extents = getSurfaceMetricExtents(surface);
  return {
    surfaceId: surface.id,
    u: sample.u,
    v: sample.v,
    origin: sample.position,
    right: sample.tangent,
    up: sample.bitangent,
    normal: sample.normal,
    rigidScale: [1, 1, 1],
    arcLengthScaleU: extents.widthMeters,
    arcLengthScaleV: extents.heightMeters,
  };
}

export function projectPointOntoSurface(surface: SurfaceDefinition, point: Vec3): SurfaceProjection {
  if (!point.every(Number.isFinite)) {
    throw new Error('Ponto de projeção deve conter coordenadas finitas.');
  }

  if (surface.geometry.kind === 'curved-loft') {
    const params = surface.geometry.curvatureParams ?? {};
    const stemHeight = params.stemHeight ?? 3.35;
    const vRaw = surface.role === 'organic-stem'
      ? point[1] / Math.max(0.1, stemHeight)
      : (point[1] - surface.geometry.origin[1]) / Math.max(0.1, params.capHeight ?? 1.85);
    const v = clamp01(vRaw);
    const dx = point[0] - surface.geometry.origin[0];
    const dz = point[2] - surface.geometry.origin[2];
    const angle = Math.atan2(dx, dz);
    const u = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
    const sample = sampleSurface(surface, u, v);
    const diff = sub(point, sample.position);
    return {
      surfaceId: surface.id,
      u: sample.u,
      v: sample.v,
      position: sample.position,
      normal: sample.normal,
      distanceMeters: roundValue(length(diff)),
      insideBoundary: vRaw >= 0 && vRaw <= 1,
    };
  }

  const width = Math.max(0.1, surface.geometry.width ?? 1);
  const height = Math.max(0.1, surface.geometry.height ?? 1);
  const { tangent, bitangent } = planarBasisFromNormal(surface.geometry.normal);
  const delta = sub(point, surface.geometry.origin);
  const localU = dot(delta, tangent);
  const localV = dot(delta, bitangent);
  const rawU = localU / width + 0.5;
  const rawV = localV / height + 0.5;
  const insideBoundary = rawU >= 0 && rawU <= 1 && rawV >= 0 && rawV <= 1;

  const sample = sampleSurface(surface, clamp01(rawU), clamp01(rawV));
  const distVec = sub(point, sample.position);
  return {
    surfaceId: surface.id,
    u: sample.u,
    v: sample.v,
    position: sample.position,
    normal: sample.normal,
    distanceMeters: roundValue(length(distVec)),
    insideBoundary,
  };
}

export function createOffsetSurface(surface: SurfaceDefinition, offsetMeters: number): SurfaceDefinition {
  if (!Number.isFinite(offsetMeters)) {
    throw new Error('Deslocamento de superfície deve ser finito.');
  }
  const n = normalize(surface.geometry.normal);
  const origin = surface.geometry.origin;
  const nextOrigin = vec3(
    origin[0] + n[0] * offsetMeters,
    origin[1] + n[1] * offsetMeters,
    origin[2] + n[2] * offsetMeters,
  );
  const nextCurvature =
    surface.geometry.kind === 'curved-loft' && surface.geometry.curvatureParams
      ? {
          ...surface.geometry.curvatureParams,
          ...(surface.geometry.curvatureParams.stemRadius !== undefined
            ? { stemRadius: Math.max(0.1, surface.geometry.curvatureParams.stemRadius + offsetMeters) }
            : {}),
          ...(surface.geometry.curvatureParams.capOverhang !== undefined
            ? { capOverhang: Math.max(0.1, surface.geometry.curvatureParams.capOverhang + offsetMeters) }
            : {}),
        }
      : surface.geometry.curvatureParams;

  return {
    ...surface,
    id: `${surface.id}@offset(${roundValue(offsetMeters)})`,
    geometry: {
      ...surface.geometry,
      origin: surface.geometry.kind === 'curved-loft' ? origin : nextOrigin,
      ...(nextCurvature ? { curvatureParams: nextCurvature } : {}),
    },
  };
}

export function clipOpeningToBoundary(
  surface: SurfaceDefinition,
  request: OpeningPlanRequest,
): OpeningClipResult {
  const clearance = Math.max(0, request.clearanceMeters ?? 0.12);
  const minW = Math.max(0.2, request.minimumWidthMeters ?? 0.45);
  const minH = Math.max(0.2, request.minimumHeightMeters ?? 0.45);
  const extents = getSurfaceMetricExtents(surface);
  const maxUsableWidth = extents.widthMeters - clearance * 2;
  const maxUsableHeight = extents.heightMeters - clearance * 2;
  const diagnostics: Array<{ code: string; message: string }> = [];

  if (maxUsableWidth < minW || maxUsableHeight < minH) {
    const fallback = sampleSurface(surface, clamp01(request.uCenter), clamp01(request.vCenter));
    return {
      ok: false,
      clipped: true,
      uCenter: fallback.u,
      vCenter: fallback.v,
      widthMeters: 0,
      heightMeters: 0,
      worldCenter: fallback.position,
      diagnostics: [
        {
          code: 'surface.opening.tooSmall',
          message: `Superfície ${surface.id} (${extents.widthMeters}m × ${extents.heightMeters}m) não comporta abertura mínima ${minW}m × ${minH}m com folga ${clearance}m.`,
        },
      ],
    };
  }

  let width = request.widthMeters;
  let height = request.heightMeters;
  let clipped = false;

  if (width > maxUsableWidth) {
    width = maxUsableWidth;
    clipped = true;
    diagnostics.push({
      code: 'surface.opening.widthClamped',
      message: `Largura reduzida para ${roundValue(width)}m para caber em ${surface.id}.`,
    });
  }
  if (height > maxUsableHeight) {
    height = maxUsableHeight;
    clipped = true;
    diagnostics.push({
      code: 'surface.opening.heightClamped',
      message: `Altura reduzida para ${roundValue(height)}m para caber em ${surface.id}.`,
    });
  }

  const halfU = (width / 2 + clearance) / extents.widthMeters;
  const halfV = (height / 2 + clearance) / extents.heightMeters;

  const isPeriodicU = surface.geometry.kind === 'curved-loft';
  const clampedU = isPeriodicU
    ? (((request.uCenter % 1) + 1) % 1)
    : Math.min(1 - halfU, Math.max(halfU, request.uCenter));
  const clampedV = Math.min(1 - halfV, Math.max(halfV, request.vCenter));

  if (Math.abs(clampedU - request.uCenter) > 1e-4 || Math.abs(clampedV - request.vCenter) > 1e-4) {
    clipped = true;
    diagnostics.push({
      code: 'surface.opening.shiftedInsideBoundary',
      message: `Abertura reposicionada para permanecer dentro da fronteira finita de ${surface.id}.`,
    });
  }

  const centerSample = sampleSurface(surface, clampedU, clampedV);
  return {
    ok: width >= minW && height >= minH,
    clipped,
    uCenter: roundValue(clampedU),
    vCenter: roundValue(clampedV),
    widthMeters: roundValue(width),
    heightMeters: roundValue(height),
    worldCenter: centerSample.position,
    diagnostics,
  };
}
