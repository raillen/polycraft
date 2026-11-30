export interface BarnParameters {
  silo: boolean;
  loftDoor: boolean;
  crossBraces: boolean;
}

export const barnDefaults: Readonly<BarnParameters> = {
  silo: true,
  loftDoor: true,
  crossBraces: true,
};

export function normalizeBarn(value: Partial<BarnParameters> | undefined): BarnParameters {
  return {
    silo: value?.silo ?? barnDefaults.silo,
    loftDoor: value?.loftDoor ?? barnDefaults.loftDoor,
    crossBraces: value?.crossBraces ?? barnDefaults.crossBraces,
  };
}