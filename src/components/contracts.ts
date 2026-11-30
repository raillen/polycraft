import type { FamilyContext } from '../core/asset-family';

// Componentes são reutilizáveis entre famílias: recebem parâmetros explícitos
// e devolvem geometria + metadados de encaixe. O núcleo não conhece componentes.
export interface ComponentResult {
  reservations?: readonly unknown[];
  diagnostics?: readonly unknown[];
}

export interface Component<Params> {
  id: string;
  name: string;
  apply(context: FamilyContext, params: Params): ComponentResult | void;
}