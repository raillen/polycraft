# Relatório da Fase R0 — Linha de Base Técnica e Reconciliação

- **Fase:** R0 (Baseline técnico dos 10 presets existentes)
- **Revisão / ambiente:** `0.2.0-alpha.26` · Node.js `v22.23.5` (`linux x64`) · modo headless (`MeshBasicMaterial`)
- **Especificação de referência:** [00-auditoria-e-missao.md](../00-auditoria-e-missao.md) e [10-roadmap-testes-e-aceite.md](../10-roadmap-testes-e-aceite.md)

## 1. Arquivos criados ou modificados

- `docs/spec/**` — 118 arquivos da documentação técnica complementar organizados em `docs/spec/` (`README.md`, `00..11-*.md`, `imoveis/A01..S10.md`, `estilos/*.md`), com 0 links relativos quebrados.
- `src/core/geometry-fingerprint.ts` — fingerprint determinístico de geometria (FNV-1a dual-lane 64-bit, browser-safe) sobre vértices transformados em world space, índices, contagem de malhas/triângulos e bounds.
- `scripts/capture-baseline.ts` — script headless que mede, valida e gera a fixture de referência dos 10 presets.
- `tests/fixtures/baseline-r0.json` — snapshot determinístico congelado da Fase R0 para os 10 presets.
- `tests/baseline-r0.test.ts` — regressão headless de determinismo, hashes, bounds, validação geométrica e roundtrip V1.
- `docs/performance-baseline.md` — atualizado de 5 para todos os 10 presets com tempos reais medidos.

## 2. Reconciliação da auditoria (AU01–AU15) contra a revisão atual (`0.2.0-alpha.26`)

A documentação técnica em `00-auditoria-e-missao.md` auditou o commit `0bfb15c0` (`0.2.0-alpha.24`). Desde então, entregas anteriores avançaram parte da base antes da R0:

| Código | Situação em `0.2.0-alpha.26` | Ação planejada |
| --- | --- | --- |
| `AU01` (Parâmetros monolíticos / receita V1 implícita) | Confirmado — `BuildingParameters` segue monolítico e sem discriminador de família | Endereçado em R1 |
| `AU02` (Despacho implícito de família por ordem de registro) | Confirmado — `src/families/index.ts` usa `matches` em cadeia com fallback `rectangularBuilding` | Endereçado em R1 e R2 |
| `AU03` (Schemas de família com `read`/`write` não serializáveis) | Confirmado — `src/families/schema.ts` ainda expõe funções no schema | Endereçado em R3 |
| `AU04` (Sem `BuildingPlan` intermediário desacoplado do Three.js) | Confirmado — `generateBuilding` gera `Three.Group` direto | Endereçado em R4 |
| `AU05` (Componentes sem contrato completo de reservas/conectores) | Confirmado — `src/components/contracts.ts` usa `unknown[]` | Endereçado em R5–R7 |
| `AU06` (Colisões e peças flutuantes) | Parcialmente avançado — `src/core/export-diagnostics.ts` detecta peças flutuantes e OBB existe em `src/building/obb.ts`; R0 detectou `GutterL` e `GutterR` flutuando em `mountainChalet` | Correção na causa raiz em R7 |
| `AU07` (Mistura de estilo arquitetônico, perfil artístico e shader) | Confirmado — `architecture.artisticProfile` e `shader.mode` não são registries separados de estilo arquitetônico | Endereçado em R2 |
| `AU08` (Planta em L/T/U dessincronizada) | **Reconciliado/Resolvido em `0.2.0-alpha.26`** — `foundationShape` + `wings.ts` + telhados `hipL`/`hipT`/`hipU` e platibanda plana agora compartilham o contorno | Preservar em R4–R5 |
| `AU09` (Shader PS1 simplificado) | **Reconciliado/Resolvido em `0.2.0-alpha.26`** — pipeline autêntico PropCraft (240p pixelated, snap GTE 170×128, UV afim, Gouraud, dither 4×4 PSX-SPX, RGB555, texturas 64×64) | Preservar em R11 |
| `AU10` (Baseline de desempenho apenas com 5 presets) | **Resolvido na R0** — todos os 10 presets medidos e congelados em `tests/fixtures/baseline-r0.json` e `docs/performance-baseline.md` | Monitorar em R13 |
| `AU11`–`AU15` (UI data-driven, overrides por superfície/instância, locks de seed, cache incremental, CraftSuite/interoperabilidade) | Confirmados — aguardam fases R3–R17 | Seguir plano R1–R22 |

## 3. Fixtures, hashes e métricas dos 10 presets (headless)

| Preset | Família | Hash R0 | Malhas | Triângulos | Média (ms) | P95 (ms) | Validação | Diagnóstico |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| `modernHouse` | `rectangularBuilding` | `22ac7c738b962be7` | 312 | 7.968 | 35,95 | 68,60 | `ok` | `ok` |
| `cartoonTownhouse` | `rectangularBuilding` | `46a800147e2d8dbd` | 405 | 9.824 | 34,32 | 40,62 | `ok` | `ok` |
| `urbanBuilding` | `rectangularBuilding` | `5b307b8e8e9069b9` | 1.396 | 32.400 | 118,93 | 134,55 | `ok` | `ok` |
| `minimalLoft` | `rectangularBuilding` | `52858c24cda874c9` | 192 | 9.309 | 30,68 | 60,21 | `ok` | `ok` |
| `terraceHouse` | `rectangularBuilding` | `8d28d59e3526a8f2` | 287 | 7.866 | 39,27 | 50,55 | `ok` | `ok` |
| `mountainChalet` | `chalet` | `74333b6fba0e0edd` | 953 | 19.754 | 95,25 | 142,10 | `ok` | `warning` (`GutterL`, `GutterR`) |
| `barn` | `barn` | `bee3cf2cb93fa47d` | 132 | 4.786 | 9,68 | 12,68 | `ok` | `ok` |
| `cafeRestaurant` | `cafe` | `cbbefe443e3f59e3` | 227 | 6.452 | 15,71 | 22,78 | `ok` | `ok` |
| `mushroomHouse` | `mushroomHouse` | `1722349c693e1f45` | 152 | 17.336 | 41,39 | 53,31 | `ok` | `ok` |
| `hiveHouse` | `hiveHouse` | `e035aec256795289` | 434 | 5.692 | 6,22 | 8,54 | `ok` | `ok` |

## 4. Critérios G1–G9 na Fase R0

- **G1 (Compatibilidade e Receita V1):** `pass` para os 10 presets em V1; migração V2 pendente para R1.
- **G2 (Geometria e Determinismo):** `pass` (10/10 determinísticos, 0 issues em `validateGeometryGroup`).
- **G3 (Colisões e Peças Flutuantes):** `fail` conhecido e registrado no baseline (`mountainChalet`: `GutterL`, `GutterR` sem contato detectado).
- **G4–G9:** `not-tested` nesta fase (alvos de R1–R22).

## 5. Próxima fase

**Fase R1** — Implementar Receita V2 discriminada (`src/model/recipe-v2.ts`), migração determinística V1↔V2 com detecção explícita de ambiguidade (`src/model/recipe-migration.ts`), comandos `recipe.migrate` e `recipe.v2.export` e testes headless de roundtrip preservando os 10 hashes da R0.
