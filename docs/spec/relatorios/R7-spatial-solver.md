# Relatório R7 — Motor de Colisões OBB (SAT), Grafo de Suporte e Correção de Calhas

## Resumo da Entrega

Implementado o motor espacial em `src/core/spatial-solver.ts`, corrigida a causa raiz de flutuação das calhas (`GutterL`/`GutterR`) em telhados duas águas (`src/building/roof.ts`) e expostos os comandos `spatial.conflicts`, `spatial.supports` e `spatial.resolve` em `src/core/agent-api.ts`.

## Capacidades Implementadas

1. **Análise OBB via SAT (`classifyOrientedBoxRelation`, `analyzeSceneSpatialConflicts`):**
   - Tolerância combinada absoluta (`0.001 m`) e relativa (`0.0005 × escala`).
   - Classificação em 5 estados: `disjoint`, `touch`, `coplanar`, `authorized-overlap` e `conflict`, com profundidade de penetração e eixo de separação mínimo.
   - Elimina falsos positivos de AABB em peças rotacionadas (como águas inclinadas e vigas em ângulo).
2. **Grafo de Suporte Estrutural (`validateSupportGraph`, `analyzeSceneSupportGraph`):**
   - Verifica alcançabilidade direcionada até raízes reais (`ground`, `foundation`, `terrain`).
   - Detecta ciclos isolados flutuantes (`A -> B -> A` -> `support.isolatedCycle`), peças órfãs próximas a `Y = 0` (`support.orphanNearGround`) e aceita suspensão fictícia declarada com diagnóstico informativo (`support.fictitious`).
3. **Resolução Transacional com Respeito a Locks (`resolveSpatialConflictsTransactional`):**
   - Loop limitado (`maxIterations`), proteção contra oscilação por assinatura de estado (`seenStates`) e respeito estrito a `lockedPaths`.
   - Quando bloqueado por locks, preserva integralmente o estado anterior (rollback transacional) e retorna `spatial.unsatisfied` com alternativas acionáveis.
4. **Correção da Causa Raiz de `GutterL`/`GutterR` (`src/building/roof.ts`):**
   - `buildGableShell` passou a exportar as coordenadas reais do beiral inferior da água inclinada (`eaveEdgeX = plateX + (slopeLength / 2) * cos(angle)`, `eaveEdgeY = plateY - (slopeLength / 2) * sin(angle)`).
   - `addGableGutters` ancora `GutterL`/`GutterR` em `±(eaveEdgeX + 0.03)` e `eaveEdgeY - 0.02`, eliminando o vão de 28,4 cm que causava o alerta `layout.floating-parts` em `mountainChalet`.

## Delta Intencional de Baseline (R0 → R7)

A correção de ancoragem em `src/building/roof.ts` alterou **exclusivamente** a posição de `GutterL`/`GutterR` nos 2 presets com telhado `gable` + detalhes arquitetônicos ativos; os outros 8 presets permaneceram com hash idêntico bit a bit:

| Preset | Hash R0 | Hash R7 | Peças flutuantes R0 → R7 | Status Diagnóstico |
| --- | --- | --- | --- | --- |
| `mountainChalet` | `74333b6fba0e0edd` | `32f947cf7bb20095` | `2 (GutterL, GutterR)` → **`0`** | `warning` → **`ok`** |
| `cartoonTownhouse` | `46a800147e2d8dbd` | `87673b2085829725` | `0` → `0` | `ok` → `ok` |
| Demais 8 presets | Inalterado | Inalterado | `0` → `0` | `ok` → `ok` |

Os fixtures `tests/fixtures/baseline-r0.json` e `tests/fixtures/facade-corrections.json` (com `GutterL`/`GutterR` adicionados a `changedObjects` preservando todas as demais 374 peças) foram atualizados para refletir esta correção.

## Comandos Headless Adicionados

- `spatial.conflicts`: `{}`
- `spatial.supports`: `{}`
- `spatial.resolve`: `{ apply?: boolean, maxIterations?: number }`

## Validação

- Suíte headless: `tests/spatial-solver-r7.test.ts` (5/5 passando), cobrindo todos os casos sintéticos da especificação `03-componentes-encaixes-e-colisoes.md`, 5 seeds determinísticas por piloto (`terraceHouse`, `mushroomHouse`, `hiveHouse`), resolução transacional com/sem locks e prova de contato OBB de `GutterL`/`GutterR` em `mountainChalet`.
- Suíte completa: 231/231 testes passando (`npm test`).
