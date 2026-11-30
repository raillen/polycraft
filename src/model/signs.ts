export const signStyles = ['neon', 'wood', 'metal'] as const;
export type SignStyle = (typeof signStyles)[number];

export const signPlacements = ['roof', 'facade', 'hanging'] as const;
export type SignPlacement = (typeof signPlacements)[number];

export const maximumSignTextLength = 24;
// Texto de placa é sempre um campo personalizado: a geração procedural não
// sorteia palavras. Vazio significa "sem letreiro".
export const defaultSignText = '';

export function normalizeSignText(value: string) {
  const normalized = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 .\/&-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized.slice(0, maximumSignTextLength);
}

export function isValidSignText(value: unknown): value is string {
  return typeof value === 'string'
    && normalizeSignText(value).length > 0
    && value.length <= maximumSignTextLength;
}
