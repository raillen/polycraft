# Relatório R9 — Consolidação dos Pilotos (Casa Terraço, Casa-cogumelo O04 e Casa-colmeia O06)

## Entregas
- **Casa-colmeia (O06) com overrides por célula:**
  - `HiveParameters` (`src/model/hive.ts`) passa a suportar `cellOverrides?: Readonly<Record<string, HiveCellOverride>>` (`facade` e `room`), normalizado sem alterar o hash quando ausente.
  - `src/building/hive-house.ts`, `src/core/plan-builder.ts` e `src/model/recipe-document.ts` honram e validam overrides por coordenada axial `"q,r"`.
  - Comandos LLM `hive.cell.set` e `hive.cell.inspect` expostos em `src/core/agent-api.ts` (delegando ao motor de overrides R8 com validação contra células inexistentes `hive.cell.notFound`).
- **Consolidação dos 3 pilotos existentes:**
  - **Casa Terraço:** plantas `lShape`, `tShape`, `uShape`, 5 layouts de escada externa (`straight`, `corner`, `switchback`, `spiral`, `cantilever`) e 5 seeds determinísticas válidas.
  - **Casa-cogumelo (O04):** deformações extremas (`bendX`, `bendZ`, `twist`, `widthScale`, `depthScale`, `capAsymmetry`), 4 perfis de chapéu (`rounded`, `umbrella`, `bell`, `conical`), frames rígidos `[1, 1, 1]` preservados e 5 seeds válidas.
  - **Casa-colmeia (O06):** orientação frontal `+Z` verificada no `BuildingPlan`, 1/7/20 células nos 3 layouts (`hexagonal`, `clustered`, `alveolar`), alteração geométrica real por célula e 0 peças flutuantes no diagnóstico.

## Verificação
- Suite headless `tests/pilots-r9.test.ts` (3/3 aprovados) + 100% dos hashes do baseline R0 preservados em `tests/baseline-r0.test.ts`.
