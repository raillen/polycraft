export interface CafeParameters {
  outdoorSeating: boolean;
  umbrellas: boolean;
  tables: number;
}

export const cafeDefaults: Readonly<CafeParameters> = {
  outdoorSeating: true,
  umbrellas: true,
  tables: 4,
};

export function normalizeCafe(value: Partial<CafeParameters> | undefined): CafeParameters {
  const tables = typeof value?.tables === 'number' && Number.isFinite(value.tables)
    ? Math.min(8, Math.max(0, Math.round(value.tables)))
    : cafeDefaults.tables;
  return {
    outdoorSeating: value?.outdoorSeating ?? cafeDefaults.outdoorSeating,
    umbrellas: value?.umbrellas ?? cafeDefaults.umbrellas,
    tables,
  };
}