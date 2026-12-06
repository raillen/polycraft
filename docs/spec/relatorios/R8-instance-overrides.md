# Relatório R8 — Overrides por Instância, Herança Explícita e Multisseleção

## Entregas
- **Motor puro de overrides (`src/core/instance-overrides.ts`):**
  - Validação contra o `BuildingPlan` ativo (`validateInstanceOverride`) para os escopos `floor`, `surface`, `component`, `instance` e `cell`.
  - Aplicação com efeito geométrico/material real (`applyInstanceOverridesToParameters`): texturas por pavimento (`floorWallTextures`), venezianas/floreiras/brilho/contagem de janelas por fachada (`facadeWindowOptions` / `windowLayout`), tipo/abertura de porta e janela, letreiro autoral, slots de materiais customizados e overrides por célula da Casa-colmeia (`hive.cellOverrides`).
  - Proteção estrita contra caminhos bloqueados (`lockedPaths`), retornando diagnóstico `override.locked` sem mutação silenciosa.
  - Resolução de valores efetivos com atribuição de origem (`resolveEffectiveValues`: `global | floor | surface | component | instance | cell`) e agregação `'mixed'` em multisseleção.
- **Comandos LLM (`src/core/agent-api.ts`):**
  - `override.list`, `override.set`, `override.inspect`, `override.reset`.
  - Persistência automática de `overrides` em `recipe.v2.export` e `recipe.migrate`, com restauração exata do estado base em `override.reset`.

## Verificação
- Suite headless `tests/instance-overrides-r8.test.ts` (3/3 aprovados): valida alteração real de hash OBJ, atribuição de herança, `'mixed'` em multisseleção, bloqueio via `lockedPaths`, rollback completo por `override.reset`, rejeição de alvos/campos inválidos e roundtrip em `RecipeDocumentV2`.
