# Roadmap de construções e imóveis

[README](README.md) · [Pendências ativas](docs/pendencias.md) · [Props, vegetação e ambientes](docs/roadmap-props-ambientes.md) · [Arquivo do roadmap anterior](docs/roadmap-arquivo-2026-11-29.md) · [Changelog](CHANGELOG.md)

**Escopo:** casas, prédios, imóveis e todas as features ligadas a eles: volumes, fachadas, coberturas, materiais, encaixes, interiores, animação e exportação.

**Fora do escopo:** props avulsos, mobiliário, vegetação, fauna, terreno, veículos e composições de ambiente. Esses itens ficam no [roadmap de props e ambientes](docs/roadmap-props-ambientes.md).

**Legenda:** `[x]` implementado e verificado; `[ ]` planejado.

**Critério de conclusão:** um item só é marcado depois de implementação, revisão visual, testes de geometria e validação dos formatos de exportação. Uma ficha de imóvel só é considerada pronta quando todos os tópicos dela estiverem marcados ou explicitamente adiados.

## Visão geral

| Grupo | Entradas | Implementadas | Pendentes |
| --- | ---: | ---: | ---: |
| Modelos-base atuais | 5 | 5 | 0 |
| Catálogo convencional | 30 | 3 | 27 |
| Catálogo experimental | 30 | 3 | 27 |
| Estilos sem ficha própria | 7 | 0 | 7 |
| **Total de entradas** | **72** | **11** | **61** |
| **Catálogo de 60 arquétipos** | **60** | **6** | **54** |

Os cinco modelos-base não fazem parte do catálogo de 60. O Chalé de montanha (A02), a Cafeteria e restaurante (A07), o Celeiro (A19), a Casa-cogumelo (O04), a Casa-colmeia (O06) e a Taverna fantástica (F08) são as fichas do catálogo já implementadas.

## Prioridade 0 — Controle por code agent, API pública e MCP

**Estado:** planejado · **Prioridade máxima** · **Plano detalhado:** [Agent control, API e MCP](docs/agent-api-mcp.md)

Objetivo: o code agent deve conseguir **controlar todas as opções e ferramentas** e **enxergar o modelo por código** — grafo de peças, bounds, apoios, colisões, materiais e métricas — em vez de depender apenas de print. Cada opção, função, funcionalidade e menu vira um comando tipado. Isso acelera correção de bugs, refatoração e regressão geométrica.

- [x] **Registro de comandos:** `src/core/agent-api.ts` expõe opções, geração, seed, inspeção e export como comandos tipados com diagnósticos. Obrigação registrada no [AGENTS.md](AGENTS.md).
- [x] **Introspecção geométrica por código:** `scene.graph`, `scene.part`, `scene.query`, `scene.supports`, `scene.intersections`, `scene.raycast`, `scene.metrics`, `scene.validate` — sem screenshot.
- [x] **API headless em processo:** `createAgentStudio()` com `preset.load`, `parameters.set`, `architecture.set`, `chalet.set`, `mushroom.set`, `seed.apply`, `seed.randomize`, `export.recipe`, `export.obj`.
- [x] **Ponte local para agentes:** `npm run agent:bridge` — HTTP JSON + SSE, token opcional e rate limit (`scripts/agent-bridge.ts`).
- [x] **MCP server:** `npm run agent:mcp` — tools e resources stdio sobre o mesmo registro (`scripts/agent-mcp.ts`).
- [x] **API pública:** contrato versionado em `src/agent/protocol.ts` (apiVersion, validação, determinismo por seed, exports, autenticação e limites). Hospedagem pública permanece como decisão de infraestrutura.
- [x] **Regressão geométrica por agente:** `tests/agent-api.test.ts` afirma apoios, validação e export via comandos, sem print.
- [x] **Alinhamento com famílias:** `schema.list` e `family.control.set` aplicam controles declarados nos schemas de família.

**Aceite inicial:** um agente carrega um preset, altera todas as opções via comandos, consulta bounds e apoios de uma peça, detecta geometricamente um bug de suporte e exporta — sem nenhum print.

## Prioridade 1 — Arquitetura por camadas: núcleo, componentes e famílias

**Estado:** planejado · **Próximo tópico de desenvolvimento** · **Plano detalhado:** [Arquitetura por camadas](docs/arquitetura-camadas.md)

Refatorar para **geradores por família com núcleo e componentes compartilhados — antes de adicionar mais arquétipos**. Não é uma reescrita; é uma extração de interfaces. A migração é incremental (strangler fig), preservando os hashes e receitas dos presets atuais.

### Camadas

1. **Núcleo compartilhado (estável):** unidades, pivô, seed, schema de receita/projeto, slots de material, export GLB/OBJ/HTML, validação geométrica e diagnósticos. Não muda por família.
2. **Biblioteca de componentes (reutilizável):** janelas, portas, guarda-corpos, escadas, telhados primitivos, postes, terreno e chaminé. Cada componente recebe parâmetros explícitos e devolve geometria + metadados de encaixe.
3. **Famílias de arquétipo (isoladas):** cada uma com schema tipado próprio (parâmetros, ranges, defaults, randomizador, UI schema) e um `generate(params, context)` que compõe componentes. O gerador retangular atual vira a família `rectangularBuilding`; mushroom e chalet viram famílias próprias. Presets passam a ser instâncias de schemas de família.
4. **Aleatoriedade por família com sub-seeds:** a seed global deriva streams por subsistema (estrutura, fachada, cobertura, props). Reproduzir e ajustar um subsistema sem re-sortear o resto.
5. **UI data-driven:** controles renderizados a partir do schema da família, não de markup fixo. Sliders “universais” (largura/profundidade/pisos) só existem onde a semântica é idêntica; o resto é controle da família.

### Checklist de execução

- [x] **Incremento 1:** contratos `AssetFamily`, `FamilyContext` e `AssemblyResult`; registro de famílias (`mushroomHouse`, `chalet`, `rectangularBuilding`) e dispatch em `generateBuilding`; utilitário de sub-seeds por subsistema. Hashes dos presets preservados.
- [x] **Incremento 2:** núcleo estável (contexto, materiais, export, validação, diagnósticos) separado da montagem; biblioteca de componentes (`src/components`) usada pela família retangular.
- [x] **Incremento 3:** gerador retangular movido para `src/families/rectangular.ts`; mushroom e chalet em famílias próprias (`src/families/mushroom.ts`, `src/families/chalet.ts`).
- [x] **Incremento 4:** sub-seeds por subsistema ligados aos randomizadores (estrutura, fachada, cobertura, props, desgaste).
- [x] **Incremento 5:** UI data-driven — schemas de família (`src/families/schemas.ts`) + renderizador genérico (`src/ui/schema-controls.ts`); chalé e cogumelo renderizados por schema.
- [x] Schemas de família prontos para alimentar o registro de comandos da Prioridade 0.
- [x] Alinhar o registro de comandos da Prioridade 0 aos schemas de família e ao schema efetivo serializável (`schema.list`, `schema.effective`, `family.control.set`).

**Aceite inicial:** os modelos atuais geram geometria idêntica (hashes preservados) através de famílias; uma família nova pode ser adicionada sem tocar no núcleo nem nas outras famílias; a UI de uma família é renderizada a partir do schema.

## Transformação arquitetônica modular (Fases R0–R22)

**Especificação completa:** [docs/spec/README.md](docs/spec/README.md) · **Plano de fases e aceite G1–G9:** [docs/spec/10-roadmap-testes-e-aceite.md](docs/spec/10-roadmap-testes-e-aceite.md)

- [x] **R0 — Baseline técnico dos 10 presets:** fingerprint determinístico (`src/core/geometry-fingerprint.ts`), captura automatizada (`scripts/capture-baseline.ts`), fixture congelada (`tests/fixtures/baseline-r0.json`), regressão (`tests/baseline-r0.test.ts`), baseline de desempenho atualizado para 10 presets e [relatório R0](docs/spec/relatorios/R0-baseline.md) com reconciliação da auditoria `AU01–AU15`.
- [x] **R1 — Receita V2 discriminada e migrações:** `src/model/recipe-v2.ts`, `src/model/recipe-migration.ts`, detecção explícita de ambiguidade (`recipe.ambiguousFamily`), roundtrip V1↔V2 preservando os 10 hashes da R0, comandos `recipe.migrate` e `recipe.v2.export` e [relatório R1](docs/spec/relatorios/R1-recipe-v2.md).
- [x] **R2 — Registries explícitos (tipologia, arquétipo, estilo arquitetônico, perfil artístico):** `src/core/registries.ts`, `resolveAssetFamilyById`, troca não destrutiva de estilo respeitando `lockedPaths` e overrides autorais, comandos `family.describe`, `design.list`, `design.describe` e `design.apply` e [relatório R2](docs/spec/relatorios/R2-registries.md).
- [x] **R3 — Schema efetivo único serializável e locks de randomização:** `src/core/effective-schema.ts` (zero callbacks no schema JSON), proteção de `lockedPaths` em `seed.apply`/`seed.randomize`/`design.apply`, comandos `schema.effective`, `locks.list` e `locks.set` e [relatório R3](docs/spec/relatorios/R3-effective-schema.md).
- [x] **R4 — `BuildingPlan` intermediário serializável:** `src/core/building-plan.ts` e `src/core/plan-builder.ts` (independentes de Three.js/DOM) cobrindo os 10 presets e os pilotos (Casa Terraço, Casa-cogumelo com `rigidMount`, Casa-colmeia com orientação `+Z` preservada), comandos `building.plan`, `surface.list` e `surface.inspect` e [relatório R4](docs/spec/relatorios/R4-building-plan.md).
- [x] **R5 — Motor de superfícies, frames rígidos e recorte de aberturas:** `src/core/surface-engine.ts` (`sampleSurface`, `createSurfaceFrame` com `rigidScale: [1,1,1]`, `projectPointOntoSurface`, `createOffsetSurface`, `clipOpeningToBoundary`), comandos `surface.sample`, `surface.frame`, `surface.project` e `surface.clipOpening` e [relatório R5](docs/spec/relatorios/R5-surface-engine.md).
- [x] **R6 — Contratos tipados e catálogo de componentes paramétricos:** `src/components/contracts.ts`, `src/components/registry.ts` (13 componentes reutilizáveis multiestilo + `validateComponentParameters`), comandos `component.list`, `component.describe` e `component.validate` e [relatório R6](docs/spec/relatorios/R6-components.md).
- [x] **R7 — Solver de colisões OBB (SAT), grafo de suporte e correção de calhas:** `src/core/spatial-solver.ts` (5 classificações SAT, grafo de suporte com detecção de ciclos isolados e órfãos, resolução transacional respeitando `lockedPaths`), correção de `GutterL`/`GutterR` em `src/building/roof.ts` (0 peças flutuantes nos 10 presets), comandos `spatial.conflicts`, `spatial.supports` e `spatial.resolve` e [relatório R7](docs/spec/relatorios/R7-spatial-solver.md).
- [x] **R8 — Overrides por instância, herança e multisseleção:** `src/core/instance-overrides.ts` com validação tipada, escopos `floor`, `surface`, `component`, `instance` e `cell`, resolução de herança (`default`/`preset`/`floor`/`surface`/`component`/`instance`) e estado `'mixed'` em multisseleção, respeito a `lockedPaths`, rollback exato no `override.reset`, persistência em `RecipeDocumentV2` (`overrides`), comandos `override.list`, `override.set`, `override.inspect`, `override.reset` e [relatório R8](docs/spec/relatorios/R8-instance-overrides.md).
- [x] **R9 — Consolidação dos 3 pilotos (Casa Terraço, Casa-cogumelo O04 e Casa-colmeia O06):** consolidação de `terraceHouse` (L/T/U + 5 traçados de escada + 5 seeds), `mushroomHouse` (deformações extremas + 4 formatos de chapéu + frames rígidos `[1,1,1]`) e `hiveHouse` com `cellOverrides` por célula axial `"q,r"`, comandos `hive.cell.set` e `hive.cell.inspect`, regressões em `tests/pilots-r9.test.ts` e [relatório R9](docs/spec/relatorios/R9-pilots-consolidation.md).
- [x] **R10 — Piloto 4: `F08 · Taverna fantástica`:** família modular `tavern` (`src/families/tavern.ts`, `src/model/tavern.ts`) reutilizando `assembleRectangular` e `buildOutdoorSeating` compartilhado, 3 variantes estruturais (`village`, `harbor`, `forest`), enxaimel 3D com mãos francesas alinhadas ao balanço, lanternas pendentes quentes, placa autoral preservada, UI via schema (`src/ui/tavern-controls.ts`), comando `tavern.set` + `family.control.set`, regressões em `tests/tavern-f08-r10.test.ts` e [relatório R10](docs/spec/relatorios/R10-fantasy-tavern-f08.md).
- [x] **R11 — Materiais por slot, perfis artísticos, desgaste e manifesto de fidelidade:** motor `src/core/material-manifest.ts` (slots semânticos PBR, herança de desgaste sem alterar colisões e matriz explícita de fidelidade/perdas para GLB/OBJ/HTML/JSON incluindo Triplanar e Retro PS1), estilos arquitetônicos piloto (`solarpunk`, `atompunk`, `art-nouveau`) com silhuetas verificáveis em clay, promoção de `stylized-hq` e `cartoon-cozy` (com acabamento não destrutivo de cores salvas), comandos `materials.manifest` e `export.fidelity`, regressões em `tests/materials-styles-r11.test.ts` e [relatório R11](docs/spec/relatorios/R11-materials-styles-fidelity.md).
- [ ] **R12–R22 — Próximas fases:** LODs automáticos unificados, interiores/circulação, performance/cache incremental, interoperabilidade GLB/OBJ/HTML com roundtrip e expansão dos demais arquétipos do catálogo.

## Base implementada

### Infraestrutura comum

- [x] Geometria paramétrica de casas e prédios: largura, profundidade, andares, recuos e planta sincronizada de fundação, alas e cobertura (**Retangular**, **Em L**, **Em T** e **Em U**).
- [x] Coberturas planas (com platibanda no formato da planta), uma água, duas águas e águas inclinadas com rincões em L, T e U alinhadas às paredes das alas.
- [x] Janelas retangulares, panorâmicas, em arco e redondas; portas, sacadas e guarda-corpos.
- [x] Anexos, alpendre, pergolado, escada externa, garagem e terraço.
- [x] Fachada detalhada com vãos reais, peitoris, molduras e diagnóstico de encaixes.
- [x] Materiais, paletas, PBR procedural e binário, desgaste, perfis artísticos e iluminação dia/noite.
- [x] Placa personalizada, painéis solares, caixa d’água, torre, antena e acessórios de cobertura.
- [x] Superfície de pedra com PBR e telhado A-frame.
- [x] Receita JSON, projeto, seed determinística, validação e migração de formatos antigos.
- [x] Exportação GLB, OBJ, PNG da viewport e HTML autônomo; diagnóstico completo GLB/OBJ, testes de geometria e validação WebGL.
- [x] Materiais por elemento com texturas procedurais PBR (fBM + Sobel) e upload de texturas/materiais próprios por slot.
- [x] Estilo visual Retro PS1 autêntico (pipeline PropCraft: 240p pixelated, snap GTE 170×128, UV afim, Gouraud por vértice, dither 4×4 nocash PSX-SPX, RGB555 e texturas 64×64 `NearestFilter`), UI refatorada ao padrão PropCraft Studio (Desfazer/Refazer, menu unificado 👁 de ângulos de câmera e overlays, menu Arquivo em coluna única, painel lateral sem caixas aninhadas com sliders de 2 linhas, chaves pill, hex nas cores e tema claro/escuro sincronizado) e metadados de articulação (`userData.articulation`) prontos para animação.
- [ ] LODs automáticos em todos os modelos.
- [ ] Animação em tempo real (timeline/clipes) sobre os pivots articulados.
- [ ] Exportação game-ready e pacote Three.js.
- [ ] Estúdio de sprites.
- [ ] Interiores mobiliados em todos os arquétipos.

## Modelos-base atuais

### Casa Moderna

**Estado:** implementado · **Categoria:** modelo-base

- [x] **Volume e planta:** retângulo modular com recuos, laje e terraço.
- [x] **Cobertura e estrutura:** cobertura plana e opções de telhado do gerador.
- [x] **Fachada, vãos e acessos:** janelas, porta, sacadas, guarda-corpos e escada.
- [x] **Materiais e PBR:** paletas, revestimentos, PBR, desgaste e iluminação.
- [x] **Encaixes e colisões:** reservas de fachada e cobertura, com diagnóstico.
- [x] **Receita, exportação e testes:** JSON, seed em variações, GLB/OBJ/HTML e regressões.
- [ ] **LODs automáticos.**
- [ ] **Animação de componentes.**
- [ ] **Interiores mobiliados.**

### Sobrado Atual

**Estado:** implementado · **Categoria:** modelo-base

- [x] **Volume e planta:** sobrado compacto com dois pavimentos.
- [x] **Cobertura e estrutura:** telhado de duas águas com beirais.
- [x] **Fachada, vãos e acessos:** janelas, porta, sacada e escada.
- [x] **Materiais e PBR:** paletas, revestimentos, PBR, desgaste e iluminação.
- [x] **Encaixes e colisões:** reservas de fachada e cobertura, com diagnóstico.
- [x] **Receita, exportação e testes:** JSON, seed em variações, GLB/OBJ/HTML e regressões.
- [ ] **LODs automáticos.**
- [ ] **Animação de componentes.**
- [ ] **Interiores mobiliados.**

### Prédio Urbano

**Estado:** implementado · **Categoria:** modelo-base

- [x] **Volume e planta:** torre multifamiliar com vários andares e varandas.
- [x] **Cobertura e estrutura:** cobertura plana e opções de telhado.
- [x] **Fachada, vãos e acessos:** repetição de janelas, sacadas e térreo comercial.
- [x] **Materiais e PBR:** paletas, revestimentos, PBR, desgaste e iluminação.
- [x] **Encaixes e colisões:** reservas de fachada e cobertura, com diagnóstico.
- [x] **Receita, exportação e testes:** JSON, seed em variações, GLB/OBJ/HTML e regressões.
- [ ] **LODs automáticos.**
- [ ] **Animação de componentes.**
- [ ] **Interiores mobiliados.**

### Loft Estúdio

**Estado:** implementado · **Categoria:** modelo-base

- [x] **Volume e planta:** volume compacto de um pavimento.
- [x] **Cobertura e estrutura:** telhado de uma água.
- [x] **Fachada, vãos e acessos:** janelas, porta e acessos do gerador.
- [x] **Materiais e PBR:** paletas, revestimentos, PBR, desgaste e iluminação.
- [x] **Encaixes e colisões:** reservas de fachada e cobertura, com diagnóstico.
- [x] **Receita, exportação e testes:** JSON, seed em variações, GLB/OBJ/HTML e regressões.
- [ ] **LODs automáticos.**
- [ ] **Animação de componentes.**
- [ ] **Interiores mobiliados.**

### Casa Terraço

**Estado:** implementado · **Categoria:** modelo-base de referência

- [x] **Volume e planta:** balanço, vidro de canto, terraço e pergolado.
- [x] **Cobertura e estrutura:** pergolado, claraboia, jardim, painéis solares e equipamentos.
- [x] **Fachada, vãos e acessos:** fachada detalhada, vãos reais, janela saliente e porta de correr.
- [x] **Materiais e PBR:** revestimentos por andar, desgaste, normais e rugosidade.
- [x] **Encaixes e colisões:** reservas de fachada, cobertura e sacada, com diagnóstico.
- [x] **Receita, exportação e testes:** GLB reimportado em Three.js e Blender, regressões de fachada.
- [ ] **LODs automáticos.**
- [ ] **Animação de componentes.**
- [ ] **Interiores mobiliados.**

### Casa-cogumelo

A Casa-cogumelo é a ficha **O04** do catálogo experimental e está detalhada na categoria [Orgânicas e biomiméticas](#orgânicas-e-biomiméticas).

## Catálogo convencional

### Residenciais

**Fichas:** 6 · **Implementadas:** 1 · **Pendentes:** 5 · [Guia](docs/architecture/CONVENCIONAL.md#residenciais)

#### A01 · Mansão contemporânea

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A01](docs/architecture/CONVENCIONAL.md#a01--mansão-contemporânea)

- [ ] **Volume e planta:** volumes em L/U, 1–3 pavimentos, recuos, pátio e piscina opcional.
- [ ] **Cobertura e estrutura:** lajes, balanços apoiados e guarda-corpos.
- [ ] **Fachada, vãos e acessos:** janelas, portas, piscina com borda e circulação contínua.
- [ ] **Materiais e PBR:** reboco, concreto, madeira, vidro e água.
- [ ] **Encaixes e colisões:** piscina sem invasão, passagem contínua e lajes coerentes.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A02 · Chalé de montanha

**Estado:** implementado · **Complexidade:** baixa · **Ficha:** [A02](docs/architecture/CONVENCIONAL.md#a02--chalé-de-montanha)

- [x] **Volume e planta:** alpino, A-frame ou refúgio; varanda, fundação e variantes por parâmetros.
- [x] **Cobertura e estrutura:** duas águas e A-frame, beirais largos, suportes, cumeeira fechada e mansarda.
- [x] **Fachada, vãos e acessos:** madeira, pedra, janelas, porta, varanda envolvente com postes e janela da cumeeira.
- [x] **Materiais e PBR:** madeira, pedra, telha e vidro, com mapas PBR e desgaste.
- [x] **Encaixes e colisões:** telhado cobre as paredes, cumeeira fechada, acesso apoiado e postes da varanda sem atravessar coberturas (conferência OBB por seed).
- [x] **Receita, GLB e testes:** parâmetros, seed, variações, exportação e regressões.
- [ ] **LODs automáticos.**
- [ ] **Terreno inclinado e fundação escalonada.**

#### A03 · Casa japonesa

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [A03](docs/architecture/CONVENCIONAL.md#a03--casa-japonesa)

- [ ] **Volume e planta:** grade modular de 0,9–1,8 m, engawa e pátio.
- [ ] **Cobertura e estrutura:** águas com beiral curvo opcional.
- [ ] **Fachada, vãos e acessos:** pilares, portas de correr e pátio.
- [ ] **Materiais e PBR:** madeira, reboco, papel translúcido e telha.
- [ ] **Encaixes e colisões:** pilares alinhados, vãos desobstruídos e beirais contínuos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A04 · Casa medieval

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A04](docs/architecture/CONVENCIONAL.md#a04--casa-medieval)

- [ ] **Volume e planta:** enxaimel, aldeã ou urbana; 1–3 pisos, balanço e fundação.
- [ ] **Cobertura e estrutura:** cobertura inclinada e piso superior apoiado.
- [ ] **Fachada, vãos e acessos:** vigas diagonais limitadas aos painéis e janelas.
- [ ] **Materiais e PBR:** madeira, reboco, tijolo e pedra.
- [ ] **Encaixes e colisões:** vigas não cortam janelas e silhueta variada.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A05 · Vila mediterrânea

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A05](docs/architecture/CONVENCIONAL.md#a05--vila-mediterrânea)

- [ ] **Volume e planta:** planta em U, alas, pátio e níveis.
- [ ] **Cobertura e estrutura:** terracota, pérgola e arcadas apoiadas.
- [ ] **Fachada, vãos e acessos:** arcadas, escadas e circulação do pátio.
- [ ] **Materiais e PBR:** reboco, telha, pavimento e madeira.
- [ ] **Encaixes e colisões:** arcos apoiados e circulação contínua.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A06 · Casa contêiner

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A06](docs/architecture/CONVENCIONAL.md#a06--casa-contêiner)

- [ ] **Volume e planta:** módulos de 6–12 m, 1–3 empilhamentos e recuos.
- [ ] **Cobertura e estrutura:** caixas corrugadas, cantos e apoios entre módulos.
- [ ] **Fachada, vãos e acessos:** recortes de aberturas e portas acessíveis.
- [ ] **Materiais e PBR:** metal corrugado, vidro, madeira e concreto.
- [ ] **Encaixes e colisões:** pontos de empilhamento coincidentes e sem balanço sem apoio.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

### Comerciais e urbanos

**Fichas:** 6 · **Implementadas:** 1 · **Pendentes:** 5 · [Guia](docs/architecture/CONVENCIONAL.md#comerciais-e-urbanos)

#### A07 · Cafeteria e restaurante

**Estado:** implementado · **Complexidade:** baixa · **Ficha:** [A07](docs/architecture/CONVENCIONAL.md#a07--cafeteria-e-restaurante)

- [x] **Volume e planta:** frente comercial de 6–20 m, terraço e zonas externas.
- [x] **Cobertura e estrutura:** toldo, marquise e cobertura do terraço.
- [x] **Fachada, vãos e acessos:** vitrine, letreiro, porta e mesas fora da circulação.
- [x] **Materiais e PBR:** tijolo, madeira, vidro, reboco e tecido.
- [x] **Encaixes e colisões:** acesso livre, letreiro na fachada e mesas reservadas.
- [ ] **Interiores:** salão, cozinha, balcão e banheiros.
- [x] **Receita, GLB e testes:** parâmetros, seed, exportação e WebGL.

#### A08 · Posto de combustível

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A08](docs/architecture/CONVENCIONAL.md#a08--posto-de-combustível)

- [ ] **Volume e planta:** lote de 15–40 m, loja, ilhas e pistas.
- [ ] **Cobertura e estrutura:** cobertura independente apoiada em pilares.
- [ ] **Fachada, vãos e acessos:** loja, ilhas, vagas e acesso de veículos.
- [ ] **Materiais e PBR:** concreto, metal, vidro, emissivo e pavimento.
- [ ] **Encaixes e colisões:** pilares fora das pistas e altura livre visual.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A09 · Arranha-céu corporativo

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A09](docs/architecture/CONVENCIONAL.md#a09--arranha-céu-corporativo)

- [ ] **Volume e planta:** 8–60 pisos, seção de 12–40 m, recuos e ritmo de painéis.
- [ ] **Cobertura e estrutura:** núcleo, lajes repetidas, podium e coroa.
- [ ] **Fachada, vãos e acessos:** curtain wall, painéis e instanciamento.
- [ ] **Materiais e PBR:** vidro, concreto e metal.
- [ ] **Encaixes e colisões:** módulos alinhados, sem faces coplanares e LOD preservando a silhueta.
- [ ] **Interiores:** núcleo, circulação e pavimentos-tipo.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A10 · Hotel

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A10](docs/architecture/CONVENCIONAL.md#a10--hotel)

- [ ] **Volume e planta:** 3–20 pisos, alas, quartos, sacadas e entrada.
- [ ] **Cobertura e estrutura:** marquise, lobby e volumes laterais.
- [ ] **Fachada, vãos e acessos:** ritmo de quartos, entrada legível e circulação.
- [ ] **Materiais e PBR:** reboco, vidro, madeira e concreto.
- [ ] **Encaixes e colisões:** entrada reservada e circulação consistente.
- [ ] **Interiores:** quartos, corredores e lobby.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A11 · Shopping e supermercado

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A11](docs/architecture/CONVENCIONAL.md#a11--shopping-e-supermercado)

- [ ] **Volume e planta:** 20–80 m, módulos de lojas, entradas e docas.
- [ ] **Cobertura e estrutura:** cobertura contínua, claraboia e marquise.
- [ ] **Fachada, vãos e acessos:** fachadas modulares, docas e estacionamento opcional.
- [ ] **Materiais e PBR:** concreto, vidro, metal e pavimento.
- [ ] **Encaixes e colisões:** docas separadas da entrada e aberturas reais.
- [ ] **Interiores:** praça de circulação, lojas e áreas técnicas.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A12 · Edifício garagem

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [A12](docs/architecture/CONVENCIONAL.md#a12--edifício-garagem)

- [ ] **Volume e planta:** 2–10 níveis, largura de vaga, rampas e grelha.
- [ ] **Cobertura e estrutura:** lajes, pilares e guarda-corpos.
- [ ] **Fachada, vãos e acessos:** fachadas permeáveis e rampas conectadas.
- [ ] **Materiais e PBR:** concreto, pavimento e metal.
- [ ] **Encaixes e colisões:** rampa chega às cotas, vãos livres e sem interseção com pilares.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

### Institucionais

**Fichas:** 6 · **Implementadas:** 0 · **Pendentes:** 6 · [Guia](docs/architecture/CONVENCIONAL.md#institucionais)

#### A13 · Hospital

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A13](docs/architecture/CONVENCIONAL.md#a13--hospital)

- [ ] **Volume e planta:** 2–12 pisos, alas, entrada e acesso de serviço.
- [ ] **Cobertura e estrutura:** marquise e volumes técnicos.
- [ ] **Fachada, vãos e acessos:** acesso de ambulâncias e alas conectadas.
- [ ] **Materiais e PBR:** reboco, vidro, concreto e metal.
- [ ] **Encaixes e colisões:** acessos distintos e equipamentos apoiados.
- [ ] **Interiores:** enfermarias, corredores e áreas técnicas.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A14 · Escola e universidade

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A14](docs/architecture/CONVENCIONAL.md#a14--escola-e-universidade)

- [ ] **Volume e planta:** salas por ala, 1–5 pisos, pátio e corredores.
- [ ] **Cobertura e estrutura:** planta em U ou barras conectadas e circulação coberta.
- [ ] **Fachada, vãos e acessos:** pátio, escadas e chegadas.
- [ ] **Materiais e PBR:** tijolo, reboco, vidro e pavimento.
- [ ] **Encaixes e colisões:** circulação entre alas e áreas livres.
- [ ] **Interiores:** salas, biblioteca, auditório e administração.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A15 · Corpo de bombeiros

**Estado:** planejado · **Complexidade:** baixa · **Ficha:** [A15](docs/architecture/CONVENCIONAL.md#a15--corpo-de-bombeiros)

- [ ] **Volume e planta:** 2–6 baias, altura, torre opcional e pátio.
- [ ] **Cobertura e estrutura:** garagens altas e bloco de apoio.
- [ ] **Fachada, vãos e acessos:** portas reais e torre de treinamento visual.
- [ ] **Materiais e PBR:** tijolo, concreto, metal e vidro.
- [ ] **Encaixes e colisões:** baias desobstruídas e pilares fora dos vãos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A16 · Delegacia

**Estado:** planejado · **Complexidade:** baixa · **Ficha:** [A16](docs/architecture/CONVENCIONAL.md#a16--delegacia)

- [ ] **Volume e planta:** 1–4 pisos, entrada, pátio e estacionamento.
- [ ] **Cobertura e estrutura:** bloco público e administrativo.
- [ ] **Fachada, vãos e acessos:** recepção, fachada institucional e garagem.
- [ ] **Materiais e PBR:** reboco, concreto e vidro.
- [ ] **Encaixes e colisões:** entrada clara e circulação externa livre.
- [ ] **Interiores:** recepção, setores administrativos e detenção.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A17 · Museu e biblioteca

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A17](docs/architecture/CONVENCIONAL.md#a17--museu-e-biblioteca)

- [ ] **Volume e planta:** vãos de 8–30 m, pé-direito, galerias e pilares.
- [ ] **Cobertura e estrutura:** hall, alas, claraboias e colunata ou fachada envidraçada.
- [ ] **Fachada, vãos e acessos:** galerias ligadas e pilares fora das portas.
- [ ] **Materiais e PBR:** pedra, concreto, vidro e madeira.
- [ ] **Encaixes e colisões:** galerias conectadas e telhado apoiado.
- [ ] **Interiores:** galerias, acervo e circulação.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A18 · Prefeitura

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A18](docs/architecture/CONVENCIONAL.md#a18--prefeitura)

- [ ] **Volume e planta:** frente de 12–40 m, eixo, escadaria e torre opcional.
- [ ] **Cobertura e estrutura:** composição axial, pórtico e alas.
- [ ] **Fachada, vãos e acessos:** entrada central, rampa e escada.
- [ ] **Materiais e PBR:** pedra, tijolo, reboco e vidro.
- [ ] **Encaixes e colisões:** entrada livre, degraus e rampa apoiados.
- [ ] **Interiores:** salões, plenário e atendimento.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

### Rurais e industriais

**Fichas:** 6 · **Implementadas:** 1 · **Pendentes:** 5 · [Guia](docs/architecture/CONVENCIONAL.md#rurais-e-industriais)

#### A19 · Celeiro

**Estado:** implementado · **Complexidade:** baixa · **Ficha:** [A19](docs/architecture/CONVENCIONAL.md#a19--celeiro)

- [x] **Volume e planta:** 6–20 m, altura, portão e silo anexo opcional.
- [x] **Cobertura e estrutura:** gambrel e duas águas, travessas e silo apoiado.
- [x] **Fachada, vãos e acessos:** portão amplo, porta do feno e travessas em X.
- [x] **Materiais e PBR:** madeira, telha, metal e concreto.
- [x] **Encaixes e colisões:** portão sem obstrução, cobertura fechada, silo fora do volume e porta do feno na face real da cobertura.
- [ ] **LODs automáticos.**
- [x] **Receita, GLB e testes:** parâmetros, seed, exportação e WebGL.

#### A20 · Galpão logístico

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A20](docs/architecture/CONVENCIONAL.md#a20--galpão-logístico)

- [ ] **Volume e planta:** 15–70 m, módulos de 5–12 m, docas e altura.
- [ ] **Cobertura e estrutura:** grelha estrutural, painéis e cobertura repetida.
- [ ] **Fachada, vãos e acessos:** docas, marquises e pátio de manobra.
- [ ] **Materiais e PBR:** concreto, metal corrugado e vidro.
- [ ] **Encaixes e colisões:** vãos de docas livres, juntas contínuas e instâncias coerentes.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A21 · Fábrica

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A21](docs/architecture/CONVENCIONAL.md#a21--fábrica)

- [ ] **Volume e planta:** alas, chaminés, sheds e tubulações.
- [ ] **Cobertura e estrutura:** sheds, naves e áreas técnicas reservadas.
- [ ] **Fachada, vãos e acessos:** dutos, chaminés e acesso de carga.
- [ ] **Materiais e PBR:** tijolo, concreto, metal e emissivo.
- [ ] **Encaixes e colisões:** dutos conectados, chaminés apoiadas e silhueta industrial.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A22 · Estufa agrícola

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A22](docs/architecture/CONVENCIONAL.md#a22--estufa-agrícola)

- [ ] **Volume e planta:** 3–20 m, arcos ou tesouras, ventilação e módulos.
- [ ] **Cobertura e estrutura:** painéis transparentes, travessas e portas.
- [ ] **Fachada, vãos e acessos:** ventilação e acesso de cultivo.
- [ ] **Materiais e PBR:** vidro ou filme, metal e pavimento.
- [ ] **Encaixes e colisões:** painéis fecham a estrutura e transparência sem dupla face.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A23 · Hangar

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [A23](docs/architecture/CONVENCIONAL.md#a23--hangar)

- [ ] **Volume e planta:** 20–80 m, altura, raio e grande vão.
- [ ] **Cobertura e estrutura:** loft ou sweep, costelas e portão segmentado.
- [ ] **Fachada, vãos e acessos:** área livre e portão amplo.
- [ ] **Materiais e PBR:** metal corrugado e concreto.
- [ ] **Encaixes e colisões:** seção livre, costelas apoiadas e sem autointerseção.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A24 · Fazenda e estábulo

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A24](docs/architecture/CONVENCIONAL.md#a24--fazenda-e-estábulo)

- [ ] **Volume e planta:** lotes, baias, cercas, anexos e acessos.
- [ ] **Cobertura e estrutura:** casa rural, estábulo e conectores.
- [ ] **Fachada, vãos e acessos:** baias acessíveis e circulação de animais.
- [ ] **Materiais e PBR:** madeira, telha, grama e pavimento.
- [ ] **Encaixes e colisões:** baias acessíveis, lotes não sobrepostos e integração com ambientes.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

### Históricas, religiosas e fantásticas

**Fichas:** 6 · **Implementadas:** 0 · **Pendentes:** 6 · [Guia](docs/architecture/CONVENCIONAL.md#históricas-religiosas-e-fantásticas)

#### A25 · Igreja e catedral

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [A25](docs/architecture/CONVENCIONAL.md#a25--igreja-e-catedral)

- [ ] **Volume e planta:** naves, transepto opcional, torres e altura.
- [ ] **Cobertura e estrutura:** abóbada visual, contrafortes e torres apoiadas.
- [ ] **Fachada, vãos e acessos:** arcos, rosácea e entrada conectada.
- [ ] **Materiais e PBR:** pedra, vidro colorido e telha.
- [ ] **Encaixes e colisões:** arcos com vãos reais e torres apoiadas.
- [ ] **Interiores:** nave, altar e circulação.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A26 · Templo clássico

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A26](docs/architecture/CONVENCIONAL.md#a26--templo-clássico)

- [ ] **Volume e planta:** colunas, intercolúnio, altura e frontão.
- [ ] **Cobertura e estrutura:** base escalonada, entablamento e frontão triangular.
- [ ] **Fachada, vãos e acessos:** pórtico, períptero e ruína opcional.
- [ ] **Materiais e PBR:** pedra e reboco.
- [ ] **Encaixes e colisões:** colunas apoiadas, lintel cobre o vão e sem colisões.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A27 · Farol

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A27](docs/architecture/CONVENCIONAL.md#a27--farol)

- [ ] **Volume e planta:** altura de 8–40 m, raio, taper e galeria.
- [ ] **Cobertura e estrutura:** anéis, lanterna e base apoiada.
- [ ] **Fachada, vãos e acessos:** janelas, galeria e luz emissiva opcional.
- [ ] **Materiais e PBR:** pedra, reboco, metal e vidro.
- [ ] **Encaixes e colisões:** base apoiada e galeria fechada.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A28 · Pagode oriental

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [A28](docs/architecture/CONVENCIONAL.md#a28--pagode-oriental)

- [ ] **Volume e planta:** 3–7 níveis, taper, beiral e curvatura.
- [ ] **Cobertura e estrutura:** pisos decrescentes e perfis curvos.
- [ ] **Fachada, vãos e acessos:** colunas, beirais e eixo alinhado.
- [ ] **Materiais e PBR:** madeira, telha e reboco.
- [ ] **Encaixes e colisões:** beirais sem interseção entre níveis.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A29 · Ferraria medieval

**Estado:** planejado · **Complexidade:** média · **Ficha:** [A29](docs/architecture/CONVENCIONAL.md#a29--ferraria-medieval)

- [ ] **Volume e planta:** 6–15 m, forja, cobertura e chaminé.
- [ ] **Cobertura e estrutura:** alpendre e chaminé ligada ao volume.
- [ ] **Fachada, vãos e acessos:** oficina acessível, forja e estoque.
- [ ] **Materiais e PBR:** pedra, tijolo, madeira, metal e emissivo.
- [ ] **Encaixes e colisões:** props apoiados e circulação da oficina.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### A30 · Torre de mago

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [A30](docs/architecture/CONVENCIONAL.md#a30--torre-de-mago)

- [ ] **Volume e planta:** altura de 8–35 m, raio, níveis, rotação e coroa.
- [ ] **Cobertura e estrutura:** loft, telhado cônico e cristais opcionais.
- [ ] **Fachada, vãos e acessos:** portas e janelas orientadas.
- [ ] **Materiais e PBR:** pedra, madeira, telha e cristal emissivo.
- [ ] **Encaixes e colisões:** seções sem autointerseção e base estável.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

## Catálogo experimental

### Orgânicas e biomiméticas

**Fichas:** 10 · **Implementadas:** 2 · **Pendentes:** 8 · [Guia](docs/architecture/EXPERIMENTAL.md#orgânicas-e-biomiméticas)

#### O01 · Casa-concha espiral

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O01](docs/architecture/EXPERIMENTAL.md#o01--casa-concha-espiral)

- [ ] **Volume e planta:** loft de seções elípticas em espiral, raio de 3–12 m e voltas.
- [ ] **Cobertura e estrutura:** espiral contínua, espessura e claraboia.
- [ ] **Fachada, vãos e acessos:** portal, abertura e piso contínuo.
- [ ] **Materiais e PBR:** reboco, cerâmica, vidro e madrepérola.
- [ ] **Encaixes e colisões:** raio interno positivo e espiral sem autointerseção.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O02 · Casa enterrada / eco-domo

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O02](docs/architecture/EXPERIMENTAL.md#o02--casa-enterrada--eco-domo)

- [ ] **Volume e planta:** domo enterrado, raio, cobertura verde e terreno recortado.
- [ ] **Cobertura e estrutura:** solo, grama e poço de luz.
- [ ] **Fachada, vãos e acessos:** portal, claraboia e drenagem visual.
- [ ] **Materiais e PBR:** terra, grama, concreto e vidro.
- [ ] **Encaixes e colisões:** terreno não invade vãos e acessos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O03 · Casa-árvore viva

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O03](docs/architecture/EXPERIMENTAL.md#o03--casa-árvore-viva)

- [ ] **Volume e planta:** altura de 3–20 m, tronco, decks e galhos.
- [ ] **Cobertura e estrutura:** copa, plataformas e rampas.
- [ ] **Fachada, vãos e acessos:** pontes, decks e circulação.
- [ ] **Materiais e PBR:** casca, folhas, madeira e corda.
- [ ] **Encaixes e colisões:** deck apoiado, tronco não bloqueia e vegetação compatível.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O04 · Casa-cogumelo

**Estado:** implementado · **Complexidade:** média · **Ficha:** [O04](docs/architecture/EXPERIMENTAL.md#o04--casa-cogumelo)

- [x] **Volume e planta:** chapéu orgânico, caule, lóbulos, deformação e escala.
- [x] **Cobertura e estrutura:** cobertura fúngica, claraboia e chaminé.
- [x] **Fachada, vãos e acessos:** janelas radiais, portal, vitrais e decoração.
- [x] **Materiais e PBR:** superfícies orgânicas, pátina e acabamentos.
- [x] **Encaixes e colisões:** encaixes orgânicos, colisões e limites de forma.
- [x] **Receita, exportação e testes:** receita própria, seed, três níveis de LOD, GLB compacto e WebGL.
- [ ] **Animação de componentes.**
- [ ] **Interiores mobiliados.**

#### O05 · Casa-flor

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O05](docs/architecture/EXPERIMENTAL.md#o05--casa-flor)

- [ ] **Volume e planta:** 5–12 pétalas, raio, abertura e núcleo habitável.
- [ ] **Cobertura e estrutura:** pétalas paramétricas com espessura e suportes.
- [ ] **Fachada, vãos e acessos:** entrada e núcleo preservados.
- [ ] **Materiais e PBR:** cerâmica, vidro e materiais vegetais.
- [ ] **Encaixes e colisões:** pétalas não se cruzam.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O06 · Casa-colmeia

**Estado:** implementado · **Complexidade:** média · **Ficha:** [O06](docs/architecture/EXPERIMENTAL.md#o06--casa-colmeia)

- [x] **Volume e planta:** favo hexagonal no plano vertical, face frontal (+Z), 1–20 células e profundidade paramétrica.
- [x] **Cobertura e estrutura:** casca lateral, aro e fundo por célula; base plana apoiada no solo.
- [x] **Fachada, vãos e acessos:** vidro inteiro / ripado / brise / jardim / sólido por célula; porta de correr em vidro na entrada; varanda frontal por recuo do vidro + extensão de deck.
- [x] **Materiais e PBR:** madeira, vidro, cerâmica e folhagem.
- [x] **Encaixes e colisões:** células conectadas por placas de junção e passagens; recortes dentro do hexágono; sem faces coplanares (flicker).
- [x] **Circulação:** escada reta/espiral + mezanino na entrada; guarda-corpo de varanda.
- [x] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.
- [x] **Ripado lateral real e terraços verdes** (`sideStyle`, `hasGreenRoof`) como nas referências.
- [x] **Interiores mobiliados** (`hasFurniture`): estar/quarto/jantar/escritório por célula.

#### O07 · Pavilhão de casca fluida

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O07](docs/architecture/EXPERIMENTAL.md#o07--pavilhão-de-casca-fluida)

- [ ] **Volume e planta:** vão de 8–35 m, curvas de controle e espessura.
- [ ] **Cobertura e estrutura:** loft, casca espessa e nervuras.
- [ ] **Fachada, vãos e acessos:** cortes de fachada, piso e entradas.
- [ ] **Materiais e PBR:** reboco, concreto e vidro.
- [ ] **Encaixes e colisões:** normais consistentes e borda fechada.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O08 · Torre jardim vertical

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O08](docs/architecture/EXPERIMENTAL.md#o08--torre-jardim-vertical)

- [ ] **Volume e planta:** 5–40 pisos, recuos, jardineiras e densidade.
- [ ] **Cobertura e estrutura:** lajes com slots de plantas e terraços.
- [ ] **Fachada, vãos e acessos:** varandas, vegetação e acessos.
- [ ] **Materiais e PBR:** concreto, vidro, grama e folhas.
- [ ] **Encaixes e colisões:** plantas sem flutuar, terraços acessíveis e orçamento de instâncias.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O09 · Casa-ninho / trançada

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O09](docs/architecture/EXPERIMENTAL.md#o09--casa-ninho--trançada)

- [ ] **Volume e planta:** loft de casca, diâmetro de 4–12 m e densidade de trama.
- [ ] **Cobertura e estrutura:** sweep de fibras e versão simplificada em normal.
- [ ] **Fachada, vãos e acessos:** abertura sem trama atravessando a porta.
- [ ] **Materiais e PBR:** madeira, fibras e vidro.
- [ ] **Encaixes e colisões:** trama não atravessa a porta e LOD mantém o volume.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### O10 · Habitação coralina

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [O10](docs/architecture/EXPERIMENTAL.md#o10--habitação-coralina)

- [ ] **Volume e planta:** lóbulos, ramificação, poros e escala.
- [ ] **Cobertura e estrutura:** volumes bulbosos, loft de ramos e junções.
- [ ] **Fachada, vãos e acessos:** caminhos entre módulos.
- [ ] **Materiais e PBR:** pedra, cerâmica, coral e emissivo.
- [ ] **Encaixes e colisões:** caminhos acessíveis e poros sem geometria degenerada.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

### Fantasia

**Fichas:** 10 · **Implementadas:** 1 · **Pendentes:** 9 · [Guia](docs/architecture/EXPERIMENTAL.md#fantasia)

#### F01 · Casa de conto de fadas

**Estado:** planejado · **Complexidade:** média · **Ficha:** [F01](docs/architecture/EXPERIMENTAL.md#f01--casa-de-conto-de-fadas)

- [ ] **Volume e planta:** 1–3 pisos, inclinação, assimetria e beiral.
- [ ] **Cobertura e estrutura:** telhado curvo, chaminé e perfis deformados.
- [ ] **Fachada, vãos e acessos:** portas grandes e janelas sem romper.
- [ ] **Materiais e PBR:** reboco, madeira e telha.
- [ ] **Encaixes e colisões:** deformação não rompe vãos e base estável.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F02 · Casa de colina circular

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [F02](docs/architecture/EXPERIMENTAL.md#f02--casa-de-colina-circular)

- [ ] **Volume e planta:** raio de 3–10 m, cobertura, entrada e janelas.
- [ ] **Cobertura e estrutura:** volume em arco e terreno recortado.
- [ ] **Fachada, vãos e acessos:** portal circular, pátio e entrada.
- [ ] **Materiais e PBR:** grama, terra, madeira e pedra.
- [ ] **Encaixes e colisões:** entrada não bloqueada pelo solo e interior opcional.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F03 · Palácio élfico

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [F03](docs/architecture/EXPERIMENTAL.md#f03--palácio-élfico)

- [ ] **Volume e planta:** torres, pilares curvos, passarelas e jardins.
- [ ] **Cobertura e estrutura:** arcos ogivais, volumes elevados e conexões.
- [ ] **Fachada, vãos e acessos:** passarelas ligando plataformas.
- [ ] **Materiais e PBR:** madeira, pedra, vidro colorido e emissivo.
- [ ] **Encaixes e colisões:** arcos apoiados e passarelas contínuas.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F04 · Fortaleza anã subterrânea

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [F04](docs/architecture/EXPERIMENTAL.md#f04--fortaleza-anã-subterrânea)

- [ ] **Volume e planta:** salas, corredores, pilares e portão.
- [ ] **Cobertura e estrutura:** malha interna, vigas e portões.
- [ ] **Fachada, vãos e acessos:** grafo de salas e corredores.
- [ ] **Materiais e PBR:** pedra, metal e emissivo.
- [ ] **Encaixes e colisões:** grafo conectado, faces internas e terreno fora dos vãos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F05 · Castelo flutuante

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [F05](docs/architecture/EXPERIMENTAL.md#f05--castelo-flutuante)

- [ ] **Volume e planta:** ilhas, massa visual, torres e pontes.
- [ ] **Cobertura e estrutura:** rocha invertida, plataformas e castelo.
- [ ] **Fachada, vãos e acessos:** conectores aéreos e acessos.
- [ ] **Materiais e PBR:** pedra, grama e cristal.
- [ ] **Encaixes e colisões:** flutuação declarada e volumes ligados à ilha.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F06 · Academia arcana

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [F06](docs/architecture/EXPERIMENTAL.md#f06--academia-arcana)

- [ ] **Volume e planta:** alas, cúpulas, torres e pátios.
- [ ] **Cobertura e estrutura:** reuso de instituições, torres e passarelas.
- [ ] **Fachada, vãos e acessos:** pátio acessível e volumes interligados.
- [ ] **Materiais e PBR:** pedra, vidro colorido, madeira e emissivo.
- [ ] **Encaixes e colisões:** sinais originais, sem copiar IP.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F07 · Templo de cristal

**Estado:** planejado · **Complexidade:** média · **Ficha:** [F07](docs/architecture/EXPERIMENTAL.md#f07--templo-de-cristal)

- [ ] **Volume e planta:** cristais, monólitos, ângulos e núcleo.
- [ ] **Cobertura e estrutura:** geometria facetada, pilares e altar.
- [ ] **Fachada, vãos e acessos:** portal e passagem central livre.
- [ ] **Materiais e PBR:** cristal, pedra e metal.
- [ ] **Encaixes e colisões:** cristais apoiados e transparência controlada.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F08 · Taverna fantástica

**Estado:** implementado · **Complexidade:** baixa · **Ficha:** [F08](docs/architecture/EXPERIMENTAL.md#f08--taverna-fantástica) · [Relatório R10](docs/spec/relatorios/R10-fantasy-tavern-f08.md)

- [x] **Volume e planta:** pisos, salão, avanço superior (balanço), anexo lateral, varanda e letreiro autoral pendurado (`village`, `harbor`, `forest`).
- [x] **Cobertura e estrutura:** reuso de `assembleRectangular` e `buildOutdoorSeating` sem duplicação, enxaimel 3D (vigas, pilares e mãos francesas).
- [x] **Fachada, vãos e acessos:** alpendre, anexos, mesas externas livres do corredor da entrada e lanternas pendentes quentes.
- [x] **Materiais e PBR:** madeira, pedra/tijolo, telha, vidro e compatibilidade com perfis artísticos (Studio Clay, Retro PS1, PBR).
- [x] **Encaixes e colisões:** acesso livre, 0 peças flutuantes nas 3 variantes e mobiliário apoiado no solo.
- [x] **Receita, exportação e testes:** parâmetros validados, roundtrip V1/V2, 5 seeds determinísticas, comando `tavern.set`, export OBJ/GLB e revisão WebGL.
- [ ] **LODs automáticos e interiores mobiliados.**

#### F09 · Mercado de caravanas

**Estado:** planejado · **Complexidade:** média · **Ficha:** [F09](docs/architecture/EXPERIMENTAL.md#f09--mercado-de-caravanas)

- [ ] **Volume e planta:** bancas, coberturas, corredores e poço.
- [ ] **Cobertura e estrutura:** barracas, tecidos e conectores de lote.
- [ ] **Fachada, vãos e acessos:** corredores contínuos e barracas ancoradas.
- [ ] **Materiais e PBR:** tecido, madeira, pedra e pavimento.
- [ ] **Encaixes e colisões:** corredores livres e lotes não sobrepostos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### F10 · Observatório celeste mágico

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [F10](docs/architecture/EXPERIMENTAL.md#f10--observatório-celeste-mágico)

- [ ] **Volume e planta:** torre, esfera armilar, cúpula, altura e raio.
- [ ] **Cobertura e estrutura:** anéis sweep, abertura e pivôs.
- [ ] **Fachada, vãos e acessos:** ornamentos e passagem interna.
- [ ] **Materiais e PBR:** pedra, latão, vidro e emissivo.
- [ ] **Encaixes e colisões:** anéis não atravessam a torre.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

### Futuristas e ficção científica

**Fichas:** 10 · **Implementadas:** 0 · **Pendentes:** 10 · [Guia](docs/architecture/EXPERIMENTAL.md#futuristas-e-ficção-científica)

#### S01 · Casa cápsula modular

**Estado:** planejado · **Complexidade:** média · **Ficha:** [S01](docs/architecture/EXPERIMENTAL.md#s01--casa-cápsula-modular)

- [ ] **Volume e planta:** módulo de 3–10 m, sockets, níveis e recuos.
- [ ] **Cobertura e estrutura:** casca arredondada, porta, janela e núcleo.
- [ ] **Fachada, vãos e acessos:** cápsulas conectadas e sem módulos soltos.
- [ ] **Materiais e PBR:** metal pintado, vidro e concreto.
- [ ] **Encaixes e colisões:** sockets compatíveis e conexões estáveis.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S02 · Casa futurista paramétrica

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S02](docs/architecture/EXPERIMENTAL.md#s02--casa-futurista-paramétrica)

- [ ] **Volume e planta:** 6–25 m, curva, assimetria e beirais.
- [ ] **Cobertura e estrutura:** loft de perfis, casca contínua e deck.
- [ ] **Fachada, vãos e acessos:** recortes, vidro e acesso apoiado.
- [ ] **Materiais e PBR:** concreto, cerâmica, vidro e solar.
- [ ] **Encaixes e colisões:** casca fechada e sem artefatos de tesselação.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S03 · Habitat lunar

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S03](docs/architecture/EXPERIMENTAL.md#s03--habitat-lunar)

- [ ] **Volume e planta:** módulos, espessura visual, airlock e conexões.
- [ ] **Cobertura e estrutura:** cilindros, domos, túnel e berma.
- [ ] **Fachada, vãos e acessos:** grafo de módulos e painéis solares.
- [ ] **Materiais e PBR:** regolito, metal, vidro e solar.
- [ ] **Encaixes e colisões:** rede de passagens conectada; visual sem alegação de segurança real.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S04 · Base marciana

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S04](docs/architecture/EXPERIMENTAL.md#s04--base-marciana)

- [ ] **Volume e planta:** módulos de 4–15 m, camadas, cultivo e airlocks.
- [ ] **Cobertura e estrutura:** loft de casca com estratos e corredores.
- [ ] **Fachada, vãos e acessos:** estufa, equipamentos e airlocks.
- [ ] **Materiais e PBR:** terra vermelha, cerâmica, metal e solar.
- [ ] **Encaixes e colisões:** airlocks conectados e terreno fora do interior.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S05 · Biodomo geodésico

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S05](docs/architecture/EXPERIMENTAL.md#s05--biodomo-geodésico)

- [ ] **Volume e planta:** raio de 5–50 m, frequência de 1–5 e abertura.
- [ ] **Cobertura e estrutura:** subdivisão icosaédrica, barras, painéis e anel de base.
- [ ] **Fachada, vãos e acessos:** recorte por plano e acesso.
- [ ] **Materiais e PBR:** vidro, metal e vegetação.
- [ ] **Encaixes e colisões:** nós coincidentes, borda fechada e limite de triângulos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S06 · Base submarina

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S06](docs/architecture/EXPERIMENTAL.md#s06--base-submarina)

- [ ] **Volume e planta:** módulos, diâmetro, túneis e apoios.
- [ ] **Cobertura e estrutura:** cápsulas, corredores sweep e pernas ancoradas.
- [ ] **Fachada, vãos e acessos:** portas, janelas e ambiente submerso.
- [ ] **Materiais e PBR:** metal, vidro, emissivo e água.
- [ ] **Encaixes e colisões:** grafo conectado e tubos sem cruzamentos indevidos.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S07 · Edifício cyberpunk

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S07](docs/architecture/EXPERIMENTAL.md#s07--edifício-cyberpunk)

- [ ] **Volume e planta:** 5–40 pisos, letreiros, anexos e passarelas.
- [ ] **Cobertura e estrutura:** reuso de torre e comércio, slots de neon, dutos e passarelas.
- [ ] **Fachada, vãos e acessos:** acessos legíveis de dia.
- [ ] **Materiais e PBR:** concreto, metal, vidro e emissivo.
- [ ] **Encaixes e colisões:** neon sem alterar silhueta e cabos conectados.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S08 · Cidade sobre plataformas flutuantes

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S08](docs/architecture/EXPERIMENTAL.md#s08--cidade-sobre-plataformas-flutuantes)

- [ ] **Volume e planta:** plataformas de 10–60 m, sockets, densidade e pontes.
- [ ] **Cobertura e estrutura:** polígonos conectáveis, decks e edifícios.
- [ ] **Fachada, vãos e acessos:** pontes coincidem com bordas e grafo conectado.
- [ ] **Materiais e PBR:** concreto, madeira, solar e água.
- [ ] **Encaixes e colisões:** lotes não sobrepostos e sem simulação naval.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S09 · Estação espacial orbital

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S09](docs/architecture/EXPERIMENTAL.md#s09--estação-espacial-orbital)

- [ ] **Volume e planta:** raio de 20–200 m, módulos, braços e painéis.
- [ ] **Cobertura e estrutura:** anel, corredores sweep e módulos instanciados.
- [ ] **Fachada, vãos e acessos:** conectores, anel fechado e pivôs.
- [ ] **Materiais e PBR:** metal, vidro, solar e emissivo.
- [ ] **Encaixes e colisões:** escala e pivôs consistentes.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

#### S10 · Habitação biotecnológica alienígena

**Estado:** planejado · **Complexidade:** alta · **Ficha:** [S10](docs/architecture/EXPERIMENTAL.md#s10--habitação-biotecnológica-alienígena)

- [ ] **Volume e planta:** ovos, lóbulos, pulsação visual, nervuras e portas.
- [ ] **Cobertura e estrutura:** loft ou sweep de casca e nervuras paramétricas.
- [ ] **Fachada, vãos e acessos:** passagens e portas preservadas.
- [ ] **Materiais e PBR:** cerâmica orgânica, membrana e emissivo.
- [ ] **Encaixes e colisões:** forma estática exportável e design original.
- [ ] **Receita, LOD, GLB e testes:** parâmetros, seed, LODs, exportação e WebGL.

## Estilos sem ficha própria

Estes estilos aparecem no pacote de expansão, mas ainda não têm ficha completa no catálogo. Alguns podem ser absorvidos por fichas existentes; outros precisam de ficha própria antes de gerar código.

### Casa vitoriana

- [ ] **Ficha:** volumes, bay windows, torre, varanda e ornamentos.
- [ ] **Gerador e encaixes:** telhado complexo, esquadrias e escada.
- [ ] **Materiais, LOD, GLB e testes:** paleta, PBR, exportação e WebGL.

### Barracão improvisado

- [ ] **Ficha:** volumes remendados, materiais reaproveitados e cobertura irregular.
- [ ] **Gerador e encaixes:** apoios, aberturas e adereços sem comprometer a estrutura.
- [ ] **Materiais, LOD, GLB e testes:** paleta, PBR, exportação e WebGL.

### Casa de praia

- [ ] **Ficha:** pilotis, varanda, telhado ventilado e madeira.
- [ ] **Gerador e encaixes:** terreno arenoso, sombra e acesso.
- [ ] **Materiais, LOD, GLB e testes:** paleta, PBR, exportação e WebGL.

### Casa ribeirinha suspensa

- [ ] **Ficha:** plataforma sobre água, pilotis, rampa e varanda.
- [ ] **Gerador e encaixes:** nível da água, apoios e acesso.
- [ ] **Materiais, LOD, GLB e testes:** paleta, PBR, exportação e WebGL.

### Sobrado colonial

- [ ] **Ficha:** planta estreita, janelas altas, telhado e beiral.
- [ ] **Gerador e encaixes:** fachada contínua no lote e circulação interna.
- [ ] **Materiais, LOD, GLB e testes:** paleta, PBR, exportação e WebGL.

### Casa brutalista

- [ ] **Ficha:** volumes de concreto, balanços e aberturas marcadas.
- [ ] **Gerador e encaixes:** estrutura aparente, sombreamento e acesso.
- [ ] **Materiais, LOD, GLB e testes:** concreto, PBR, exportação e WebGL.

### Castelo tradicional

- [ ] **Ficha:** muralhas, torres, pátio e portão.
- [ ] **Gerador e encaixes:** ameias, passarelas e acessos.
- [ ] **Materiais, LOD, GLB e testes:** pedra, PBR, exportação e WebGL.

## Frentes transversais

### Animação de componentes

**Objetivo:** animar portas, portões, janelas, venezianas, persianas, gavetas e tampas sem quebrar encaixes.

- [x] Cálculo de abertura e colisão de venezianas, portões e peças móveis.
- [ ] Contrato de clipes, pivôs, eixos, limites e estados.
- [ ] Reprodução no visor com play, pausa e scrub.
- [ ] Exportação de animações em glTF e Three.js.
- [ ] Editor de keyframes ou parâmetros de movimento.
- [ ] Aceite: porta e veneziana com clipes `open`/`close` no visor, GLB e Three.js.

### Exportação game-ready

**Objetivo:** entregar um pacote pronto para engines externas.

- [x] GLB compacto com materiais, texturas e cores de vértice.
- [ ] LODs automáticos para todos os modelos.
- [ ] Colisão exportada.
- [ ] Pivôs, nomes estáveis e hierarquia.
- [ ] Atlas, compressão e orçamento por engine.
- [ ] Validação em pelo menos uma engine externa.
- [ ] Aceite: GLB com LOD0/LOD1, colisão, pivôs e animações importado sem ajustes manuais.

### Exportação Three.js

**Objetivo:** pacote pronto para carregar em uma cena Three.js.

- [x] Apresentação HTML autônoma com Three.js.
- [ ] Módulo TypeScript, tipos e loader.
- [ ] API de materiais, LODs e animações.
- [ ] Exemplo com troca de material e reprodução de clipe.
- [ ] Distribuição por npm ou CDN.
- [ ] Aceite: página de exemplo carrega o pacote e executa os três fluxos.

### Estúdio de sprites

**Objetivo:** exportar o imóvel em imagens para jogos 2D e apresentação.

- [ ] Câmeras ortográficas isométrica, top-down, side-scroll e frontal/traseira.
- [ ] Oito direções e opção de vista fixa.
- [ ] Sprite sheet com PNG transparente e JSON de pivô, frame e duração.
- [ ] Frames de animação e opção pixel-perfect.
- [ ] Exportação em lote e testes de consistência.
- [ ] Aceite: quatro vistas e quatro direções com atlas e metadados consistentes.

### Materiais por elemento

**Objetivo:** trocar o material de partes específicas sem alterar a geometria.

- [x] Materiais globais por preset e paleta.
- [x] PBR por superfície e desgaste.
- [ ] Override por elemento: parede, piso, porta, janela, telhado e mobiliário.
- [ ] Herança global → cômodo → elemento.
- [ ] Persistência na receita e mapeamento no GLB.
- [ ] Aceite: porta com material próprio, salva e exportada corretamente.

### Personalização de interiores

**Objetivo:** editar o interior dos imóveis e integrar o resultado à receita e à exportação.

- [x] Portas e vãos com passagem livre.
- [ ] Paredes internas e detecção de cômodos.
- [ ] Mobiliário, eletrônicos e decoração.
- [ ] Cor de parede, piso, azulejo, rodapé e teto por cômodo.
- [ ] Iluminação, colisão e navegação interna.
- [ ] Exportação separada ou combinada com o exterior.
- [ ] Aceite: dois cômodos com acabamentos diferentes, móveis e eletrônicos exportados.

## Componentes de construção

- [x] Placa personalizada com texto, materiais e posições.
- [x] Painéis solares gerados e posicionados automaticamente.
- [ ] Campo para quantidade-alvo de placas e modo aleatório.
- [x] Caixa d’água, torre e antena.
- [x] Pergolado, alpendre, escada externa e garagem.
- [x] Sacadas, guarda-corpos, venezianas, floreiras e luz interna.
- [x] Fachada detalhada e desgaste.
- [ ] Piscinas de terraço.
- [ ] Toldos.
- [ ] Persianas de rolo, horizontais e verticais.
- [ ] Venezianas de correr e dobráveis.
- [ ] Variantes de reservatórios.
- [ ] Mobiliário e eletrônicos integrados ao editor.

## Pesquisa, renderização e desempenho

- [x] Doze shaders, PBR, SSAO, ACES, FXAA e três perfis de qualidade.
- [x] 63 mapas PBR, fallback procedural e desgaste.
- [ ] HDRI, sombras de contato e captura PNG.
- [ ] Bake Triplanar exato no GLB.
- [ ] Escala comum de textura entre modos.
- [ ] Invalidação incremental, workers, instâncias e LODs.
- [ ] Validação em outros navegadores, telas de toque e leitores de tela.
- [ ] Atualização planejada do Three.js.
- [ ] Reimportação do GLB em engines externas.

## Ordem recomendada

- [ ] **P0:** controle por code agent, introspecção geométrica, API pública e MCP. Ver [Prioridade 0](#prioridade-0--controle-por-code-agent-api-pública-e-mcp).
- [ ] **P1:** arquitetura por camadas — núcleo, componentes, famílias, sub-seeds e UI data-driven. **Próximo desenvolvimento.** Ver [Prioridade 1](#prioridade-1--arquitetura-por-camadas-núcleo-componentes-e-famílias).
- [x] **A0:** reconciliar Casa Terraço, encaixes, GLB e Realistic Low Poly na main.
- [ ] **A1:** A07 cafeteria, A19 celeiro e F08 taverna (A02 chalé concluído).
- [ ] **A2:** A01 mansão, A04 medieval, A20 galpão e A09 torre.
- [ ] **A3:** O04 e O06 concluídas; falta S01 cápsula.
- [ ] **A4:** O02 casa enterrada, O01 concha, S05 biodomo e S04 base marciana.
- [ ] **A5:** A25 catedral, F05 castelo flutuante, S06 base submarina e S09 estação orbital.
- [ ] **Transversais:** materiais por elemento, animação, exportações, sprites e interiores.

A ordem é uma hipótese de planejamento, não um cronograma. As fichas podem mudar de onda conforme dependências e reutilização.

## Documentos relacionados

- [Pendências ativas](docs/pendencias.md) — backlog acionável.
- [Agent control, API e MCP](docs/agent-api-mcp.md) — plano da Prioridade 0.
- [Arquitetura por camadas](docs/arquitetura-camadas.md) — plano da Prioridade 1.
- [Props, vegetação, ambientes e afins](docs/roadmap-props-ambientes.md) — o que não é imóvel.
- [Catálogo convencional](docs/architecture/CONVENCIONAL.md) e [experimental](docs/architecture/EXPERIMENTAL.md) — fichas completas.
- [Fundação arquitetônica](docs/architecture/FUNDACAO.md) — contratos, qualidade e exportação.
- [Changelog](CHANGELOG.md) — entregas por versão.
- [Arquivo do roadmap anterior](docs/roadmap-arquivo-2026-11-29.md) — histórico preservado.
