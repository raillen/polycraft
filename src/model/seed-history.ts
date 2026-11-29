export const seedHistoryLimit = 6;
export const seedHistoryStorageKey = 'polycraft-studio:seed-history';
export const maximumSeed = 4_294_967_295;

export interface SeedHistoryEntry {
  seed: number;
  preset: string | null;
}

export function isSeedValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= maximumSeed;
}

export function parseSeedInput(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const seed = Number(trimmed);
  return isSeedValue(seed) ? seed : null;
}

export function parseSeedHistory(value: string | null): SeedHistoryEntry[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    const entries: SeedHistoryEntry[] = [];
    for (const candidate of parsed) {
      const entry = parseEntry(candidate);
      if (!entry || entries.some(existing => isSameEntry(existing, entry))) continue;
      entries.push(entry);
    }
    return entries.slice(0, seedHistoryLimit);
  } catch {
    return [];
  }
}

export function rememberSeed(entries: readonly SeedHistoryEntry[], seed: number, preset: string | null): SeedHistoryEntry[] {
  if (!isSeedValue(seed)) return [...entries].slice(0, seedHistoryLimit);
  const entry = { seed, preset };
  return [entry, ...entries.filter(existing => !isSameEntry(existing, entry))].slice(0, seedHistoryLimit);
}

function parseEntry(value: unknown): SeedHistoryEntry | null {
  if (isSeedValue(value)) return { seed: value, preset: null };
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as { seed?: unknown; preset?: unknown };
  if (!isSeedValue(candidate.seed)) return null;
  return { seed: candidate.seed, preset: typeof candidate.preset === 'string' ? candidate.preset : null };
}

function isSameEntry(first: SeedHistoryEntry, second: SeedHistoryEntry) {
  return first.seed === second.seed && first.preset === second.preset;
}