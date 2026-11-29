export const chaletVariants = ['alpine', 'aFrame', 'refuge'] as const;
export type ChaletVariant = (typeof chaletVariants)[number];

export interface ChaletParameters {
  variant: ChaletVariant;
  hasEaveBrackets: boolean;
  hasGableWindow: boolean;
  stoneFoundation: boolean;
}

export const chaletDefaults: Readonly<ChaletParameters> = {
  variant: 'alpine',
  hasEaveBrackets: true,
  hasGableWindow: true,
  stoneFoundation: true,
};

export function isChaletVariant(value: unknown): value is ChaletVariant {
  return typeof value === 'string' && (chaletVariants as readonly string[]).includes(value);
}

export function normalizeChalet(value: Partial<ChaletParameters> | undefined): ChaletParameters {
  return {
    variant: isChaletVariant(value?.variant) ? value.variant : chaletDefaults.variant,
    hasEaveBrackets: value?.hasEaveBrackets ?? chaletDefaults.hasEaveBrackets,
    hasGableWindow: value?.hasGableWindow ?? chaletDefaults.hasGableWindow,
    stoneFoundation: value?.stoneFoundation ?? chaletDefaults.stoneFoundation,
  };
}