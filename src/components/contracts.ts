import type { FamilyContext } from '../core/asset-family';
import type {
  ConnectorDefinition,
  SpatialReservation,
  SupportEdge,
  SurfaceRole,
} from '../core/building-plan';

export type ComponentCategory =
  | 'structural'
  | 'opening'
  | 'roofing'
  | 'circulation'
  | 'facade-accessory'
  | 'organic-adapter'
  | 'cellular-module'
  | 'site';

export type ComponentMountingMode = 'rigid' | 'flexible-host-conformant';

export type ComponentContactPolicy =
  | 'fixed'
  | 'reposition'
  | 'resize'
  | 'regenerate'
  | 'omit';

export interface ComponentDiagnostic {
  readonly severity: 'info' | 'warning' | 'error';
  readonly code: string;
  readonly message: string;
  readonly componentId: string;
}

export interface ComponentParameterRange {
  readonly id: string;
  readonly unit: 'm' | 'deg' | 'count' | 'ratio' | 'enum' | 'boolean' | 'string';
  readonly min?: number;
  readonly max?: number;
  readonly defaultValue: number | boolean | string;
  readonly enumValues?: readonly string[];
}

export interface ComponentArticulationSpec {
  readonly kind: 'hinge-swing' | 'sliding-track' | 'louver-tilt' | 'vertical-roll' | 'overhead-tilt';
  readonly axis: 'x' | 'y' | 'z';
  readonly minValue: number;
  readonly maxValue: number;
  readonly states: readonly string[];
}

export interface ComponentDescriptor {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly category: ComponentCategory;
  readonly mountingMode: ComponentMountingMode;
  readonly contactPolicy: ComponentContactPolicy;
  readonly hostSurfaceRoles: readonly SurfaceRole[];
  readonly materialSlots: readonly string[];
  readonly compatibleStyles: readonly string[];
  readonly parameters: readonly ComponentParameterRange[];
  readonly articulation?: ComponentArticulationSpec;
  readonly acceptanceRule: string;
}

// Componentes são reutilizáveis entre famílias e estilos: recebem parâmetros explícitos
// e devolvem metadados tipados de conectores, reservas, apoios e diagnósticos.
export interface ComponentResult {
  readonly instanceId?: string;
  readonly connectors?: readonly ConnectorDefinition[];
  readonly reservations?: readonly SpatialReservation[];
  readonly supportEdges?: readonly SupportEdge[];
  readonly diagnostics?: readonly ComponentDiagnostic[];
}

export interface Component<Params> {
  id: string;
  name: string;
  apply(context: FamilyContext, params: Params): ComponentResult | void;
}