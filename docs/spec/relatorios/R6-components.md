# Relatório R6 — Contratos e Catálogo de Componentes Paramétricos Reutilizáveis

## Resumo da Entrega

Consolidados os contratos tipados de componentes paramétricos em `src/components/contracts.ts` e criado o catálogo central reutilizável `componentDescriptorRegistry` em `src/components/registry.ts`, com validação estrita de parâmetros e exposição via comandos headless em `src/core/agent-api.ts`.

## Capacidades Implementadas

1. **Contratos Tipados (`src/components/contracts.ts`):**
   - Substituídos arrays `unknown[]` por metadados tipados: `ConnectorDefinition`, `SpatialReservation`, `SupportEdge`, `ComponentDiagnostic`, `ComponentParameterRange`, `ComponentArticulationSpec` e `ComponentDescriptor`.
   - Políticas explícitas de montagem (`rigid | flexible-host-conformant`) e contato (`fixed | reposition | resize | regenerate | omit`).
2. **Catálogo Reutilizável (`src/components/registry.ts`):**
   - 13 componentes paramétricos registrados em `StrictRegistry`: `foundation`, `wall-panel`, `door-assembly`, `window-assembly`, `shutter`, `roof-shell`, `gutter`, `chimney`, `balcony-railing`, `stair-circulation`, `sign-panel`, `organic-rigid-fixture` e `hex-cellular-module`.
   - Reuso explícito entre estilos arquitetônicos e papéis de superfície (ex.: `door-assembly` opera sobre `facade`, `organic-stem` e `hex-front` em 11 estilos).
3. **Validação Estrita (`validateComponentParameters`):**
   - Verifica existência do componente (`component.unknown`), rejeita campos desconhecidos (`component.parameter.unknown`), valida tipos (`component.parameter.type`), enums (`component.parameter.enum`) e faixas físicas (`component.parameter.range`).

## Comandos Headless Adicionados

- `component.list`: `{ category? }`
- `component.describe`: `{ id }`
- `component.validate`: `{ id, values }`

## Validação

- Suíte headless: `tests/components-r6.test.ts` (3/3 passando).
- Garantida unicidade de IDs, cobertura multiestilo e validação completa de entrada/erro nos comandos.
