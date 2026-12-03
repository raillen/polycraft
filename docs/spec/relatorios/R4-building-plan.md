# Relatório da Fase R4 — BuildingPlan Intermediário Serializável

- **Fase:** R4 (Contrato `BuildingPlan` independente de Three.js/DOM + planejador determinístico para os pilotos e os 10 presets)
- **Revisão / ambiente:** `0.2.0-alpha.27` · Node.js `v22.23.5` (`linux x64`) · modo headless
- **Especificação de referência:** [02-superficies-espacos-e-geometria.md](../02-superficies-espacos-e-geometria.md) e [04-pilotos-e-personalizacao.md](../04-pilotos-e-personalizacao.md)

## 1. Arquivos criados ou modificados

- `src/core/building-plan.ts` — contratos puros e serializáveis de `BuildingPlan`, `MassVolume`, `FloorPlan`, `SpacePlan`, `SurfaceDefinition`, `SurfaceGeometryDescriptor`, `OpeningReservation`, `ComponentInstance`, `ConnectorDefinition`, `SpatialReservation`, `SupportEdge` e `CirculationEdge` (zero imports de Three.js ou DOM).
- `src/core/plan-builder.ts` — planejador determinístico `buildBuildingPlan` e `findSurfaceInPlan` cobrindo:
  - Edifícios retangulares e poligonais L/T/U (incluindo piloto **Casa Terraço**, **Chalé**, **Celeiro** e **Cafeteria**), com IDs semânticos estáveis (`volume/main/floor/<i>/facade/<side>`, `volume/wing/<wing>`, `opening/door/entrance`, `reservation/entrance/access-corridor`).
  - Piloto **Casa-cogumelo (`O04`)**: volumes `stem`/`cap`, casca `curved-loft` com parâmetros de deformação (`bendX`, `bendZ`, `twist`, `widthScale`, `depthScale`) e componentes com `rigidMount: true`.
  - Piloto **Casa-colmeia (`O06`)**: reutiliza diretamente `src/building/hive-layout.ts` sem duplicar regras, preservando a orientação frontal `+Z` (`normal: [0, 0, 1]`), interfaces compartilhadas `interface/cell_<a>__cell_<b>` e circulação com mezanino.
- `src/core/agent-api.ts` — exposição dos comandos `building.plan`, `surface.list` e `surface.inspect`.
- `tests/building-plan-r4.test.ts` — testes headless de determinismo, roundtrip JSON em todos os 10 presets, unicidade de IDs de superfície, invariante `+Z` da Casa-colmeia, `rigidMount` na Casa-cogumelo, sincronização de alas L/T/U na Casa Terraço e erro explícito `surface.notFound`.

## 2. Contratos preservados e alterações intencionais

- **Preservados:** todos os 10 hashes geométricos da R0, a geração Three.js atual e a orientação frontal `+Z` dos prismas hexagonais da Casa-colmeia.
- **Alterações intencionais:** o `BuildingPlan` nasce como camada intermediária consultável por agentes, testes e futuros construtores geométricos (R5–R7), sem acoplamento com o motor de renderização.

## 3. Critérios G1–G9 aplicáveis

- **G2 (Geometria, plano e determinismo):** `pass` — `BuildingPlan` 100% determinístico e JSON-serializável nos 10 presets, preservando todos os hashes da R0.
- **G4 (Pilotos):** `pass` parcial para a camada de plano (Casa Terraço, Casa-cogumelo e Casa-colmeia cobertos; Taverna fantástica F08 prevista na R9).
- **G6 (Comandos de introspecção de plano/superfície):** `pass` — `building.plan`, `surface.list` e `surface.inspect` cobertos.

## 4. Próxima fase

**Fase R5** — Motor de superfícies planares, poligonais (L/T/U), curvas (adaptador rígido da Casa-cogumelo) e hexagonais com recortes reais e ligação direta do `BuildingPlan` ao pipeline de geometria.
