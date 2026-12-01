export const customMaterialSlots = [
  'wall',
  'roof',
  'accent',
  'door',
  'frame',
  'foundation',
  'pavement',
  'grass',
  'woodAccent',
] as const;

export type CustomMaterialSlot = (typeof customMaterialSlots)[number];

export interface CustomMaterialOverride {
  name?: string;
  color?: string;
  roughness?: number;
  metalness?: number;
  repeatX?: number;
  repeatY?: number;
  normalScale?: number;
  mapDataUrl?: string;
  normalDataUrl?: string;
  roughnessDataUrl?: string;
}

export type CustomMaterialOverrides = Partial<
  Record<CustomMaterialSlot, CustomMaterialOverride>
>;

export const customMaterialSlotLabels: Record<CustomMaterialSlot, string> = {
  wall: 'Paredes',
  roof: 'Telhado',
  accent: 'Destaque / Frisos',
  door: 'Portas',
  frame: 'Esquadrias',
  foundation: 'Fundação / Pedra',
  pavement: 'Piso / Calçada',
  grass: 'Grama / Jardim',
  woodAccent: 'Madeira / Deck',
};

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const DATA_URL_IMAGE_PATTERN =
  /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_DATA_URL_LENGTH = 2_800_000;

export function isCustomMaterialSlot(
  value: unknown,
): value is CustomMaterialSlot {
  return (
    typeof value === 'string' &&
    (customMaterialSlots as readonly string[]).includes(value)
  );
}

export function isValidImageDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_DATA_URL_LENGTH &&
    DATA_URL_IMAGE_PATTERN.test(value)
  );
}

function clampFinite(
  value: unknown,
  min: number,
  max: number,
): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return undefined;
  }
  return Number(Math.max(min, Math.min(max, value)).toFixed(3));
}

export function sanitizeCustomMaterialOverride(
  raw: unknown,
): CustomMaterialOverride | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const source = raw as Record<string, unknown>;
  const cleaned: CustomMaterialOverride = {};

  if (typeof source.name === 'string') {
    const trimmed = source.name.trim().slice(0, 64);
    if (trimmed.length > 0) {
      cleaned.name = trimmed;
    }
  }
  if (typeof source.color === 'string' && HEX_COLOR_PATTERN.test(source.color)) {
    cleaned.color = source.color.toLowerCase();
  }

  const roughness = clampFinite(source.roughness, 0.04, 1);
  if (roughness !== undefined) {
    cleaned.roughness = roughness;
  }
  const metalness = clampFinite(source.metalness, 0, 1);
  if (metalness !== undefined) {
    cleaned.metalness = metalness;
  }
  const repeatX = clampFinite(source.repeatX, 0.25, 16);
  if (repeatX !== undefined) {
    cleaned.repeatX = repeatX;
  }
  const repeatY = clampFinite(source.repeatY, 0.25, 16);
  if (repeatY !== undefined) {
    cleaned.repeatY = repeatY;
  }
  const normalScale = clampFinite(source.normalScale, 0, 2.5);
  if (normalScale !== undefined) {
    cleaned.normalScale = normalScale;
  }

  if (isValidImageDataUrl(source.mapDataUrl)) {
    cleaned.mapDataUrl = source.mapDataUrl;
  }
  if (isValidImageDataUrl(source.normalDataUrl)) {
    cleaned.normalDataUrl = source.normalDataUrl;
  }
  if (isValidImageDataUrl(source.roughnessDataUrl)) {
    cleaned.roughnessDataUrl = source.roughnessDataUrl;
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export function sanitizeCustomMaterials(
  raw: unknown,
): CustomMaterialOverrides | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const source = raw as Record<string, unknown>;
  const result: CustomMaterialOverrides = {};
  for (const slot of customMaterialSlots) {
    const entry = sanitizeCustomMaterialOverride(source[slot]);
    if (entry) {
      result[slot] = entry;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function cloneCustomMaterials(
  source: CustomMaterialOverrides | undefined,
): CustomMaterialOverrides | undefined {
  if (!source) {
    return undefined;
  }
  const cloned: CustomMaterialOverrides = {};
  for (const slot of customMaterialSlots) {
    const entry = source[slot];
    if (entry && Object.keys(entry).length > 0) {
      cloned[slot] = { ...entry };
    }
  }
  return Object.keys(cloned).length > 0 ? cloned : undefined;
}

export function setCustomMaterialSlot(
  current: CustomMaterialOverrides | undefined,
  slot: CustomMaterialSlot,
  patch: Partial<CustomMaterialOverride>,
): CustomMaterialOverrides | undefined {
  const next: CustomMaterialOverrides = cloneCustomMaterials(current) ?? {};
  const merged = sanitizeCustomMaterialOverride({
    ...(next[slot] ?? {}),
    ...patch,
  });
  if (merged) {
    next[slot] = merged;
  } else {
    delete next[slot];
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

export function clearCustomMaterialSlot(
  current: CustomMaterialOverrides | undefined,
  slot: CustomMaterialSlot,
): CustomMaterialOverrides | undefined {
  if (!current || !current[slot]) {
    return cloneCustomMaterials(current);
  }
  const next = cloneCustomMaterials(current) ?? {};
  delete next[slot];
  return Object.keys(next).length > 0 ? next : undefined;
}
