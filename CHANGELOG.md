# Changelog

## 0.2.0-alpha.27 — 02/12/2026

- **Documentação técnica complementar em `docs/spec/`:** incorporados todos os 118 documentos da especificação modular (`README.md`, capítulos `00`–`11`, 60 fichas de imóveis em `docs/spec/imoveis/` e 45 fichas de estilos em `docs/spec/estilos/`) com 0 links relativos quebrados.
- **Fase R0 (Baseline técnico dos 10 presets):** criado `src/core/geometry-fingerprint.ts`, `scripts/capture-baseline.ts`, fixture congelada `tests/fixtures/baseline-r0.json`, regressão `tests/baseline-r0.test.ts`, atualização de `docs/performance-baseline.md` para todos os 10 presets e [relatório R0](docs/spec/relatorios/R0-baseline.md) reconciliando `AU01–AU15` contra a revisão atual (incluindo detecção explícita de `GutterL`/`GutterR` no `mountainChalet` para correção na R7).
- **Fase R1 (Receita V2 discriminada e migrações):** criados `src/model/recipe-v2.ts` e `src/model/recipe-migration.ts` com discriminador `generator.familyId`, detecção explícita de ambiguidade (`recipe.ambiguousFamily`), roundtrip determinístico V1↔V2 preservando os 10 hashes geométricos da R0, comandos `recipe.migrate` e `recipe.v2.export` e testes em `tests/recipe-v2.test.ts`.
- **Fase R2 (Registries explícitos de design):** criado `src/core/registries.ts` separando tipologia funcional, arquétipo estrutural, estilo arquitetônico (com regras construtivas reais e troca não destrutiva preservando `lockedPaths` e overrides autorais) e perfil artístico (mapeado ao shader), além de `resolveAssetFamilyById`, comandos `family.describe`, `design.list`, `design.describe` e `design.apply`, e testes em `tests/registries-r2.test.ts`.
- **Fase R3 (Schema efetivo serializável e locks):** criado `src/core/effective-schema.ts` com metadados 100% serializáveis em JSON (sem callbacks) e `randomizeStudioWithLocks` protegendo `lockedPaths` em `seed.apply`, `seed.randomize` e `design.apply`; expostos `schema.effective`, `locks.list` e `locks.set` com testes em `tests/effective-schema-r3.test.ts`.
- **Fase R4 (`BuildingPlan` intermediário serializável):** criados `src/core/building-plan.ts` e `src/core/plan-builder.ts` (independentes de Three.js e DOM) gerando planos determinísticos para todos os 10 presets e pilotos (Casa Terraço com suporte a L/T/U, Casa-cogumelo com `rigidMount` e Casa-colmeia preservando a orientação frontal `+Z`); expostos `building.plan`, `surface.list` e `surface.inspect` com testes em `tests/building-plan-r4.test.ts`.
- **Fase R5 (Motor de superfícies e frames rígidos):** criado `src/core/surface-engine.ts` (`sampleSurface`, `createSurfaceFrame` com `rigidScale: [1,1,1]` e escala métrica real sobre cascas curvas deformadas da Casa-cogumelo, `projectPointOntoSurface`, `createOffsetSurface`, `clipOpeningToBoundary`); expostos `surface.sample`, `surface.frame`, `surface.project` e `surface.clipOpening` com testes em `tests/surface-engine-r5.test.ts` e [relatório R5](docs/spec/relatorios/R5-surface-engine.md).
- **Fase R6 (Contratos e catálogo de componentes paramétricos):** tipados conectores, reservas, apoios e diagnósticos em `src/components/contracts.ts` e criado `componentDescriptorRegistry` (13 componentes reutilizáveis multiestilo + `validateComponentParameters`) em `src/components/registry.ts`; expostos `component.list`, `component.describe` e `component.validate` com testes em `tests/components-r6.test.ts` e [relatório R6](docs/spec/relatorios/R6-components.md).
- **Fase R7 (Solver espacial OBB/SAT, grafo de suporte e correção de calhas):** criado `src/core/spatial-solver.ts` com classificação SAT em 5 estados, validação de grafo de suporte (ciclos isolados `A->B->A`, órfãos próximos a `Y=0` e suspensão fictícia autorizada) e resolução transacional respeitando `lockedPaths`; corrigida a ancoragem de `GutterL`/`GutterR` na extremidade real do beiral em `src/building/roof.ts` (zerando peças flutuantes em `mountainChalet`, todos os 10 presets com `diagnosticStatus: ok`); expostos `spatial.conflicts`, `spatial.supports` e `spatial.resolve` com testes em `tests/spatial-solver-r7.test.ts` e [relatório R7](docs/spec/relatorios/R7-spatial-solver.md).
- **Fase R8 (Overrides por instância, herança e multisseleção):** criado `src/core/instance-overrides.ts` com escopos tipados (`floor`, `surface`, `component`, `instance`, `cell`), atribuição explícita de herança, estado `'mixed'` em multisseleção, bloqueio via `lockedPaths` (`override.locked`), rollback integral em `override.reset` e persistência em `RecipeDocumentV2`; expostos `override.list`, `override.set`, `override.inspect` e `override.reset` com testes em `tests/instance-overrides-r8.test.ts` e [relatório R8](docs/spec/relatorios/R8-instance-overrides.md).
- **Fase R9 (Consolidação dos 3 pilotos e overrides por célula da Casa-colmeia):** adicionados `cellOverrides` por coordenada axial `"q,r"` em `src/model/hive.ts`, `src/building/hive-house.ts`, `src/core/plan-builder.ts` e `src/model/recipe-document.ts` (sem alterar o hash baseline quando ausente), expostos `hive.cell.set` e `hive.cell.inspect` (com erro `hive.cell.notFound` para células inexistentes) e consolidada a matriz de testes dos 3 pilotos (`terraceHouse`, `mushroomHouse`, `hiveHouse`) em `tests/pilots-r9.test.ts` e [relatório R9](docs/spec/relatorios/R9-pilots-consolidation.md).
- **Fase R10 (Piloto 4: `F08 · Taverna fantástica`):** implementada a família modular `tavern` (`src/model/tavern.ts`, `src/families/tavern.ts`, `src/ui/tavern-controls.ts`) reutilizando `assembleRectangular` e `buildOutdoorSeating` compartilhado com `cafe`, com 3 variantes estruturais (`village`, `harbor`, `forest`), enxaimel 3D com mãos francesas alinhadas ao balanço, lanternas pendentes quentes, placa autoral preservada, preset `fantasyTavern` no catálogo, comando `tavern.set` + `family.control.set`, regressões em `tests/tavern-f08-r10.test.ts` e [relatório R10](docs/spec/relatorios/R10-fantasy-tavern-f08.md).
- **Fase R11 (Materiais por slot, perfis artísticos, desgaste e manifesto de fidelidade):** criado `src/core/material-manifest.ts` com mapeamento dos 11 slots semânticos PBR (`OpenGL +Y`, offline-safe), herança de desgaste não destrutiva e matriz explícita de fidelidade/perdas para `glb`, `obj`, `html` e `json` (declarando `approximate`/`unsupported` para Triplanar, Retro PS1, shaders estilizados e OBJ); adicionados os estilos arquitetônicos piloto `solarpunk`, `atompunk` e `art-nouveau` em `src/core/registries.ts` com diferenças estruturais verificáveis em clay; promovidos os perfis artísticos `stylized-hq` e `cartoon-cozy` com `colorProfile` não destrutivo às cores salvas; expostos `materials.manifest` e `export.fidelity` com regressões em `tests/materials-styles-r11.test.ts` e [relatório R11](docs/spec/relatorios/R11-materials-styles-fidelity.md).

## 0.2.0-alpha.26 — 01/12/2026

- **Shader Retro PS1 autêntico (pipeline PropCraft):** substituído o shader estilizado anterior pela implementação fiel de Sony PlayStation 1 (`src/core/ps1-quantize.ts` e `src/rendering/ps1-material.ts`) com framebuffer ~240p/256p + `image-rendering: pixelated`, snapping GTE em clip space (`170×128`), mapeamento UV afim real (texture warping), iluminação Gouraud por vértice, névoa depth-cueing dinâmica, matriz de dithering 4×4 nocash PSX-SPX (`[-4..+3]`), quantização 15-bit RGB555 e texturas `64×64` em `NearestFilter`.
- **Planta unificada em L, T e U (`foundationShape` + corpo da casa + telhado):** fundação (`src/building/foundation.ts`), alas arquitetônicas completas com paredes, janelas, frisos e pilares (`src/building/wings.ts`), cobertura inclinada com rincões (`createConcaveHipRoofFromOutline`) e cobertura plana com platibanda agora seguem exatamente o mesmo contorno em **L**, **T** ou **U**. Alterar **Formato da casa e fundação** sincroniza automaticamente o telhado correspondente (`hipL`, `hipT`, `hipU`), e escolher um telhado em L/T/U também atualiza a fundação e as alas, tanto na UI quanto nos comandos `architecture.set` e `parameters.set`.
- **Refatoração completa da UI ao padrão PropCraft Studio:**
  - **HUD e popovers coerentes:** barra superior limpa em 3 grupos (`Desfazer/Refazer` em cápsula, `Estilo visual` em lista de coluna única com checkmark e botão `GLSL`, e alternância `Dia/Noite` sincronizada com `:root.dark` e contraste WCAG AA); barra inferior esquerda reduzida a 7 ícones com menu unificado **👁** (*Ângulos de câmera* em grade 3 colunas + *Overlays técnicos* para *Encaixes e apoios*); menu **Arquivo** em coluna única com extensões alinhadas à direita (`.glb`, `.obj`, `.json`, `.html`, `.png`), importação/salvamento de projeto e validação/diagnóstico.
  - **Painel lateral sem caixas aninhadas:** fundo neutro com cartões de seção em elevação única, cabeçalhos compactos com chevron à esquerda, sliders de 2 linhas sem moldura com leitura numérica tabular e unidades `(m)`, chaves tipo *pill switch*, linhas de cor com leitura hexadecimal em monospace (`#HEX`) e contagem de variações no catálogo (**Modelos** com *Semente da geração* recolhida por padrão).
  - **Abas mais coerentes (**`Modelos` · `Geometria` · `Estrutura` · `Aparência`**):** seções primárias abertas sem trava exclusiva de acordeão, remoção de descrições redundantes nos títulos e separação de **Estilo artístico e desgaste** em seção própria na aba **Aparência**. Corrigidos também ícones ausentes nos shaders *Holograma* e *Pixel / Dither* e a visibilidade condicional do selo PS1.

## 0.2.0-alpha.25 — 30/11/2026

- **Auditoria e expansão modular de Casas e Prédios:** corrigidos Z-fighting nos cantos da parede externa do anexo, sobreposição de guarda-corpos em cantos de terraço e largura degenerada em painéis de vidro estreitos; adicionados novos modelos de portas (`french`, `paneled`, `dutch`, `industrial`), janelas (`casement`, `sash`, `industrial`), venezianas (`louvered`, `paneled`, `bifold` + estado `ajar`), persianas internas (`roller`, `venetian`), guarda-corpos (`wood`, `ornate`, `cable`), anexos (`sunroom`, `carport`), molduras superiores, arandelas externas e floreiras na sacada.
- **Condições articuladas prontas para animação (inspirado no PropCraft):** portas, janelas, venezianas, persianas, portas de sacada e portões de garagem agora recebem hierarquias de pivô limpas e metadados estruturados em `userData.articulation`, controláveis pela UI e pelos comandos `articulation.list` e `articulation.set`.
- **Estilo visual Retro PS1 (`retroPs1`):** novo shader estilizado com snapping de vértices em clip space, quantização UV 64×64, dithering Bayer 4×4 e redução de cor RGB555 15-bit, integrável por receita e comando `shader.set`.
- **Novo motor procedural de texturas/materiais PBR + texturas próprias:** todas as 12 superfícies arquitetônicas foram reescritas com ruído fBM periódico, normais Sobel 3×3 e AO de cavidade; novo painel **Materiais e texturas próprias** permite ajustar cor, rugosidade, metalicidade, escala UV, força do relevo e carregar imagens Albedo/Normal/Roughness por superfície, com suporte nos comandos `materials.custom.*` e no GLB.
- **Diagnóstico GLB/OBJ e captura PNG da viewport:** novo inspetor `src/core/export-diagnostics.ts` (`export.diagnose` + modal **Arquivo → Diagnóstico**) verifica triângulos, malhas, tamanho real GLB/OBJ, vértices inválidos, triângulos degenerados, UVs, normais zeradas, arestas abertas/não-manifold, peças flutuando e articulações; botão de câmera no topo do visor e opção **Arquivo → PNG** salvam prints diretos da viewport.
- **UI/UX, acessibilidade e mobile:** adicionados `type="button"` e `aria-label` nos controles do visor, ícones reequilibrados e mantidos visíveis em mobile, grades/menus compactados para reduzir rolagem excessiva e popovers/modais ajustados para telas estreitas (`390×844`).

## 0.2.0-alpha.24 — 30/11/2026

- **Interiores mobiliados** (`hasFurniture`): cada célula ganha móveis low-poly apoiados no piso e recortados dentro do hexágono, por cômodo determinístico — estar (sofá + mesa de centro + planta) na entrada, quarto (cama + colchão + travesseiro + cabeceira), jantar (mesa + pernas + bancos) ou escritório (mesa + cadeira) nas demais.
- Controle por schema + `hive.set`; receita validada; teste headless prova os cômodos e o toggle. Suíte 197/197 e build verdes; captura em `verification/hive/hive-clustered-standard.png`.
- Com isto, todas as pendências listadas da ficha O06 no ROADMAP foram concluídas.

## 0.2.0-alpha.23 — 30/11/2026

- **Ripado lateral real** (prancha 04, laterais): `sideStyle` = `ventilated` (ripas de madeira ao longo da profundidade sobre painel interno recuado), `window` (faixa de janela alta) ou `opaque` (fechamento sólido). Substitui a lateral lisa por ripado coerente com as fotos.
- **Terraços verdes** (`hasGreenRoof`): as faces de topo sem vizinho acima ganham camada verde + plantas low-poly, aproximando da referência com green roof abundante.
- Controles por schema + `hive.set`; receita validada (`sideStyle`, `hasGreenRoof`); testes headless para ripado/janela/terraço e toggles. Suíte 196/196 e build verdes; captura em `verification/hive/hive-clustered-standard.png`.

## 0.2.0-alpha.22 — 30/11/2026

- **Feedback de carregamento na viewport.** Ao trocar de modelo, gerar variação aleatória, aplicar seed, carregar arquivo ou restaurar parâmetros, a viewport ganha um overlay com desfoque (`backdrop-filter: blur(6px)`), spinner e o nome da operação ("Gerando Celeiro…", "Aplicando a semente 12345…").
- A geração de geometria roda na thread principal e bloqueia a pintura, então o overlay é ativado, o navegador pinta (dois `requestAnimationFrame`) e só então o trabalho começa; um tempo mínimo visível (240 ms) evita o efeito de piscar em operações rápidas.
- `createViewportLoading()` em `src/ui/viewport-loading.ts` centraliza o feedback; `loadPreset` (catálogo) e `applySeed` (sementes) passaram a devolver `Promise<boolean>` para que o overlay dure o rebuild inteiro.
- **Botão "Personalizar" restaurado no mobile:** uma regra `#btn-inspector-open, #btn-inspector-close { display: none; }` duplicada no fim do CSS sobrescrevia a media query que reexibe os botões no drawer; a duplicata foi removida.
- Verificação WebGL: três ativações registradas (`Gerando Celeiro…`, `Gerando variação aleatória…`, `Aplicando a semente 12345…`), `backdrop-filter: blur(6px)` computado, botão Personalizar visível em 390×844 e drawer abrindo/fechando sem erros de console. Suíte 195/195 e build verdes.

## 0.2.0-alpha.21 — 30/11/2026

- **Porta principal de correr** (prancha 04): a entrada deixa de ser uma folha de madeira sólida e passa a duas folhas de vidro deslizantes sobre trilho inferior + superior, com montantes laterais.
- **Varanda frontal por recuo do vidro** (`glassRecess`): o painel frontal recua dentro do aro e ganha um deck lip, formando uma varanda coberta; **extensão da varanda** (`varandaDepth`) projeta um deck com guarda-corpo e postes à frente da célula de entrada.
- **Escadas internas + mezanino** (prancha 06): escada reta ou espiral (`stairType`) ligando o piso ao mezanino na célula de entrada, com guarda-corpo e pólo na espiral.
- **Ligações coerentes entre células** (`hasConnectors`): placas de junção nas arestas compartilhadas (prancha 01) e passagens de circulação recortadas na casca compartilhada, em vez de paredes cegas ou duplicadas.
- **Correção de flickers (z-fighting):** faces coplanares deslocadas — fundo recuado 0.02 m da casca, aro saliente 0.03 m à frente, e topo da fundação em +0.02 m embutindo a base da célula.
- Novos controles por schema e comando `hive.set`; receita validada; testes headless para porta/varanda/recuo/escada/ligações e anti-flicker. Suíte 195/195 e build verdes. Capturas em `verification/hive/` (inclui `hive-varanda-stair.png`); pranchas 01/04/06 e fotos salvas em `docs/architecture/references/`.

## 0.2.0-alpha.20 — 30/11/2026

- Implementada a **O06 · Casa-colmeia** como família orgânica própria (`hiveHouse`), **redesenhada a partir de referências reais** de arquitetura hexagonal modular: cada célula é um prisma hexagonal **deitado**, com a **face hexagonal voltada para a frente (+Z)** e a profundidade ao longo de Z; o favo organiza-se no **plano vertical** com a base plana apoiada no solo (variantes hexagonal, agrupada e alveolar; 1–20 células).
- **Vidro que toma a abertura inteira.** A frente de cada célula recebe vidro hexagonal completo com caixilhos finos, ou ripado de madeira, brise horizontal, jardim com jardineira e plantas, ou painel sólido — **propriedades por célula**, determinísticas por seed e pelas proporções `glassRatio`/`gardenRatio`. Um aro de madeira grosso contorna cada abertura; a casca lateral e o fundo fecham o prisma. A célula de entrada (mais baixa) tem porta de vidro.
- Controles por schema (variante, raio, células, profundidade, aro, casca, proporções de vidro/jardim, material madeira/cerâmica, caixilhos, piso, LOD e seed); comando `hive.set` e `family.control.set` no registro; UI na aba Geometria com campos retangulares ocultos, como a casa-cogumelo.
- Motor Tiling + Instancing: geometria compartilhada entre peças idênticas e LOD monotônico (compact < standard < high) sem eliminar células nem a abertura frontal; ripas/brises/caixilhos/piso recortados dentro do hexágono.
- Receita aninhada `hive` validada na borda (ranges, enums, booleanos, campos desconhecidos); seed determinística (mulberry32); exportação OBJ, JSON e GLB binário.
- Testes headless (`tests/hive.test.ts`, `tests/hive-commands.test.ts`): abertura frontal (vidro fino em Z, largo em XY, na frente), vidro cobrindo a abertura inteira, fachada por célula, base apoiada, variantes conectadas, LOD, determinismo, receita inválida rejeitada e GLB headless. Suíte 193/193 e build verdes.
- Verificação WebGL por `scripts/verify-hive-browser.ts` (catálogo, regeneração por controles, proporções de fachada, exports e regressão dos presets). Capturas em `verification/hive/`; referências reais em `docs/architecture/references/o06-ref-*.png`. A sessão gráfica depende de memória disponível (renderer software); revisores visuais externos foram acionados mas as rotas de subagentes estavam indisponíveis nesta sessão.

## 0.2.0-alpha.19 — 30/11/2026

- **Interseções por caixa orientada (OBB).** `scene.intersections` e o gerador de postes usam a mesma regra SAT em `src/building/obb.ts`. O AABB de águas rotacionadas e do toldo inclinado do alpendre gerava falsos positivos; agora a auditoria mede o volume real da peça.
- **Porta do feno na face frontal real da cobertura.** No gambrel ela fica no plano do beiral; nos demais telhados, na parede da empena — sem flutuar à frente da fachada. A roldana saliente que atravessava a borda do telhado foi removida.
- **Postes da varanda conferidos pelo volume completo.** O raycast central pode escapar da borda de um telhado; a caixa do poste agora é testada contra os obstáculos suspensos com a mesma regra OBB, sem descartar postes que apenas passam perto de uma água rotacionada.
- Regressões novas: teste unitário de OBB (`tests/obb.test.ts`), porta do feno por tipo de cobertura, falso positivo de água rotacionada via comandos e varredura de seeds reportadas (3352879382, 3591455047, 3138915095). Auditoria de acessórios × estrutura limpa nos 9 presets.

## 0.2.0-alpha.18 — 30/11/2026

- Implementado o **A19 · Celeiro** como família própria (`barn`), com cobertura **gambrel** nova, portão com travessas em X, porta do feno na face da cobertura e silo anexo apoiado fora do volume do telhado.
- Controles por schema: silo, porta do feno e travessas; comandos headless e registro de família atualizados.
- Varredura de 16 seeds valida geometria, apoio do silo e ausência de interseções; receita e seed determinística testadas.
- Thumbnail, catálogo, roadmap, pendências e README atualizados.

## 0.2.0-alpha.17 — 30/11/2026

- Removido o letreiro procedural hardcoded **“LOJA”** que a vitrine comercial criava em `ShopLetter`. Era essa a segunda placa que se sobrepunha ao texto personalizado.
- A vitrine mantém apenas a fascia (`ShopFascia`); qualquer letreiro agora vem exclusivamente do campo personalizado.
- Regressões atualizadas: vitrine e alpendre não criam `ShopLetter`; placa sem texto não gera letreiro.

## 0.2.0-alpha.16 — 30/11/2026

- **Texto de placa virou campo exclusivamente personalizado.** A geração procedural não sorteia mais palavras (`NEON`, `LOJA`, `CAFE`…); o padrão é vazio = sem letreiro.
- O texto personalizado do usuário sobrevive ao sorteio e às variações por seed.
- Placa sem texto não gera letreiro; validação aceita texto vazio como "sem placa".
- Testes novos: sorteio sem texto, preservação do texto personalizado e ausência de letreiro sem texto.

## 0.2.0-alpha.15 — 30/11/2026

- Corrigida a sobreposição de texto na placa da cafeteria: a família desliga o letreiro genérico de fachada e assume uma única placa comercial na faixa livre.
- Regressão added: a varredura de seeds agora falha se houver placa genérica duplicada ou letreiros empilhados.

## 0.2.0-alpha.14 — 30/11/2026

- Corrigido o letreiro da cafeteria: as letras agora vivem na faixa comercial livre entre toldo e cornija, dimensionadas para não atravessar toldo, trim ou parapeito em nenhuma variação.
- Corrigidas as cadeiras externas: encostos voltados para fora, assentos afastados do tampo e pernas próprias; o pé do guarda-sol é partido no tampo para não atravessar a mesa.
- Introspecção headless atualiza matrizes world antes de medir bounds/apoios/interseções (sem render loop).
- Nova varredura exaustiva: 24 seeds da cafeteria validam geometria, letreiro, cadeiras, mesas e corredor de acesso (`tests/cafe-random.test.ts`).

## 0.2.0-alpha.13 — 30/11/2026

- Implementado o **A07 · Cafeteria e Restaurante** como família própria (`cafe`), com frente comercial, vitrine, toldo, letreiro na fachada, mesas externas, guarda-sóis e receita validada.
- Controles próprios por schema: mesas externas, guarda-sóis e quantidade de mesas; mesas preservam o corredor central de acesso.
- Novos comandos headless: a família `cafe` entra em `schema.list`, `family.control.set` e no registro de famílias.
- Thumbnail, catálogo, roadmap, pendências e documentação atualizados.

## 0.2.0-alpha.12 — 29/11/2026

- **P0 completo:** ponte local HTTP+SSE (`npm run agent:bridge`), MCP stdio (`npm run agent:mcp`) e contrato de API versionado com autenticação e rate limit.
- Comandos alinhados aos schemas de família: `schema.list` e `family.control.set`.
- Testes headless da ponte e do MCP; aceite da P0 sem print preservado.

## 0.2.0-alpha.11 — 29/11/2026

- **P0 headless concluído:** `src/core/agent-api.ts` com registro de comandos tipados e `createAgentStudio()` para code agents.
- Introspecção geométrica por código: grafo de peças, bounds, apoios, interseções, raycast, métricas e validação — sem screenshot.
- Comandos de preset, parâmetros, arquitetura, chalé, orgânico, seed e export recipe/OBJ.
- Teste headless prova o aceite da P0 sem print.
- **AGENTS.md** passa a obrigar que toda implementação nasça como comando utilizável por LLMs.

## 0.2.0-alpha.10 — 29/11/2026

- **P1 concluído:** arquitetura por camadas implementada.
- Núcleo estável separado da montagem; `generate.ts` reduzido a contexto, dispatch, estatísticas e descarte.
- Biblioteca de componentes compartilhados (`src/components`) usada pela família retangular.
- Gerador retangular movido para `src/families/rectangular.ts`; mushroom e chalet em famílias próprias.
- Sub-seeds por subsistema ligados aos randomizadores (estrutura, fachada, cobertura, props, desgaste).
- UI data-driven: schemas de família + renderizador genérico; chalé e cogumelo renderizados por schema.
- Hashes e receitas dos presets preservados; testes de registro, sub-seeds e UI schema-driven.

## 0.2.0-alpha.9 — 29/11/2026

- **P1 incremento 1:** contratos `AssetFamily`, `FamilyContext` e `AssemblyResult`; registro de famílias (`mushroomHouse`, `chalet`, `rectangularBuilding`) e dispatch em `generateBuilding`.
- Utilitário `deriveSubSeeds(seed)` com streams independentes por subsistema (estrutura, fachada, cobertura, props, desgaste).
- Testes de registro de famílias e sub-seeds; hashes e receitas dos presets preservados.
- Roadmap e plano de camadas marcam o incremento 1 como concluído.

## 0.2.0-alpha.8 — 29/11/2026

- Adicionada ao roadmap a **Prioridade 1 — Arquitetura por camadas** como próximo tópico de desenvolvimento: núcleo compartilhado, biblioteca de componentes, famílias de arquétipo isoladas, aleatoriedade por sub-seeds e UI data-driven.
- A refatoração deve acontecer antes de adicionar mais arquétipos, por migração incremental que preserva hashes e receitas.
- Novo documento [Arquitetura por camadas](docs/arquitetura-camadas.md) com contratos, passos de migração, aceite e riscos.
- Roadmap, pendências e README apontam para a Prioridade 1.

## 0.2.0-alpha.7 — 29/11/2026

- Adicionada ao roadmap a **Prioridade 0**: controle do estúdio por code agent, com toda opção/função/menu como comando tipado e introspecção geométrica por código (bounds, apoios, colisões), sem depender de print.
- Planejadas API pública futura e MCP sobre o mesmo registro de comandos, em fases P0–P3.
- Novo documento [Agent control, API e MCP](docs/agent-api-mcp.md) com arquitetura, tools/resources MCP, aceite e riscos.
- Roadmap, pendências e README apontam para a Prioridade 0.

## 0.2.0-alpha.6 — 29/11/2026

- Corrigidos os postes da varanda do chalé: cada poste agora nasce na primeira superfície de apoio abaixo da laje, recebe base e, quando preciso, sapata no solo. Postes não atravessam telhados, pisos ou guarda-corpos e não ficam suspensos nas laterais.
- Adicionada regressão que verifica apoio dos postes e ausência de interseção com coberturas.
- Seeds 3352879382, 3591455047 e 3138915095 revisadas em WebGL após a correção.

## 0.2.0-alpha.5 — 29/11/2026

- Implementado o **A02 · Chalé de montanha** como preset editável, com variantes alpina, A-frame e refúgio.
- Adicionados telhado A-frame, beirais largos com suportes de madeira, janela redonda da cumeeira, mansarda, varanda envolvente com postes e fundação de pedra.
- Nova superfície **pedra** com textura procedural e mapas PBR 512 × 512, disponível para fachada e fundação.
- Controles próprios do chalé na aba Arquitetura: variante, suportes do beiral, janela da cumeeira e fundação de pedra.
- O sorteio e a seed preservam o arquétipo do chalé; a receita JSON valida o bloco `chalet`.
- Exportação GLB, OBJ e HTML validada em WebGL; regressões dos presets existentes preservadas.
- Roadmap, pendências e catálogo marcam A02 como implementado; próxima ficha sugerida é A07.

## 0.2.0-alpha.4 — 29/11/2026

- Reorganizado o roadmap em um documento focado em construções e imóveis, com 72 entradas separadas por categoria e checkboxes de implementação por imóvel.
- O roadmap anterior foi preservado em [docs/roadmap-arquivo-2026-11-29.md](docs/roadmap-arquivo-2026-11-29.md).
- Props, mobiliário, vegetação, fauna, terreno, veículos e composições de ambiente foram movidos para [docs/roadmap-props-ambientes.md](docs/roadmap-props-ambientes.md).
- O novo roadmap marca 6 modelos implementados (5 presets e Casa-cogumelo) e 59 fichas pendentes do catálogo, além de 7 estilos sem ficha própria.
- README, pendências e catálogo de props apontam para os novos documentos.

## 0.2.0-alpha.3 — 29/11/2026

- O roadmap ganhou frentes de planejamento para animação de portas, janelas, venezianas e persianas; exportação game-ready e pronta para Three.js; estúdio de sprites em vistas isométrica, top-down e side-scroll; materiais por elemento; e personalização de interiores com paredes, cômodos, móveis, eletrônicos, cores, pisos e azulejos.
- Cada frente registra escopo inicial, dependências, decisões pendentes, critérios de aceite e uma ordem sugerida de análise. Nada foi implementado.
- O backlog de [Pendências ativas](docs/pendencias.md) passou a apontar para o planejamento em análise.

## 0.2.0-alpha.2 — 29/11/2026

- Adicionado um botão **?** no cabeçalho que abre o roadmap ativo e o changelog completo do projeto em abas, com a versão atual. O roadmap dentro do app omite a seção **Entregue**, já coberta pelo changelog.
- O changelog passou a ser organizado por versão, começando em `0.2.0-alpha.1`.

## 0.2.0-alpha.1 — 29/11/2026

- Adicionada a **Semente da geração** em Modelos: copiar, aplicar e um histórico das últimas seis seeds no navegador. A mesma seed reconstrói a variação de forma determinística, inclusive na Casa-cogumelo.
- O cabeçalho passou a exibir a versão alpha do projeto. A versão passou a ser `0.2.0-alpha.1`.
- Criado o backlog [Pendências ativas](docs/pendencias.md), com a próxima construção, materiais, exportação, desempenho e validação. O roadmap e o README apontam para ele.
- Incorporados 63 mapas PBR binários em 512 × 512 para as 21 superfícies convencionais e orgânicas. O carregamento usa o pacote completo e mantém o fallback procedural em caso de arquivo ausente ou inválido.
- O HUD do visor passou a mostrar o tamanho aproximado da malha em MB, ao lado de triângulos e peças. A medida soma os buffers de geometria exportados, sem texturas. No mobile, os avisos temporários passaram a aparecer abaixo das estatísticas para não cobrir o novo valor.
- Corrigido o travamento ao ativar Realistic Low Poly na Casa-cogumelo. O pacote PBR é pré-carregado ao abrir o menu de shaders, as texturas são criadas sob demanda e a troca de shader aguarda o carregamento terminar. A carga inicial continua sem baixar os PNGs.
- A placa fixa de neon virou um componente personalizável com texto de até 24 caracteres, largura adaptativa e opções Neon, Madeira e Metal. Pode ficar na cobertura, na fachada ou pendurada, com reservas para evitar janelas, portas, sacadas e equipamentos.
- Refinado o pós-processamento PBR para linear/HDR, com SSAO, ACES, saída sRGB e FXAA. O controle de qualidade oferece Desempenho, Equilibrada e Alta, com kernels SSAO de 16, 24 e 32 amostras. Projetos carregados restauram essa qualidade sem duplicar o pixel ratio.
- Ampliado o PBR para superfícies convencionais e orgânicas, incluindo metal, solo, folhagem e acabamentos fúngicos. Cobertura e equipamentos recebem desgaste com normal, ORM e AO próprios, e o controle de componentes ficou independente da fachada detalhada.
- Adicionados os perfis artísticos Natural, Quente, Dramático e Monocromático, com efeitos declarativos sobre paleta, albedo, textura, rugosidade e metalicidade.
- O GLB Triplanar passa por um bake aproximado de UV dominante por face. O ORM é pré-composto para preservar a força parcial da textura. A exportação mantém materiais Standard, UV secundária para AO, cores de vértice e mapas PBR, sem injetar o shader Triplanar.
- Integrado o laboratório Casa-cogumelo v9 ao editor, preservando a interface, os modelos convencionais e o menu de exportação da main. A categoria orgânica reúne controles de forma, decoração, materiais PBR, níveis de detalhe e GLB compacto sem perda de faces ou UVs.
- Corrigida a posição do link de retorno na prévia isolada e atualizado o verificador WebGL para usar o menu Exportar em GLB, JSON e OBJ.
- Documentado catálogo complementar de expansão arquitetônica com 60 fichas (30 convencionais e 30 orgânicas, fantásticas e de ficção científica), contratos, motores, materiais, LOD, aceitação, referências externas e ondas de entrega. Nenhum novo gerador ou asset implementado.
- Concluídos os planos P1 e P2 dos shaders: GradientMap, contornos clip-space, SSAO opcional, Matcap Studio, X-Ray/Cutaway, Paper/Sketch, Pixel/Dither e Triplanar PBR. Os doze modos foram validados em WebGL.
- Documentada a auditoria dos shaders, o plano de melhorias P0–P2 e a cobertura do botão Aleatório em `docs/shaders.md`.
- Concluído o plano P0 dos shaders: tone mapping e sRGB nos modos estilizados, normalMatrix em view space, precisão adaptativa, derivadas para anti-aliasing, declaração de iluminação e inspetor GLSL corrigido.
- O botão **Aleatório** deixou de alterar o shader selecionado e seus parâmetros. O sorteio continua cobrindo modelo, arquitetura, aparência e iluminação dia/noite. A semente do desgaste aceita toda a faixa de 32 bits e o editor normaliza valores digitados para inteiros.
- A gaveta **Personalizar** no mobile passou a abrir pela direita, deixar uma faixa da viewport visível e preservar foco, fechamento por Escape e área externa.
- O desgaste ganhou intensidade, quantidade de musgo, níveis independentes para portas e janelas e semente reproduzível. Aplica-se a paredes, folhas de porta, caixilhos, peitoris, cobertura e componentes sem atingir vidro ou ferragens. O GLB preserva as cores de vértice e os mapas PBR.
- Adicionados carregamento local de receitas e projetos JSON, contrato versionado, migração do formato legado, seed persistente e validação de parâmetros e geometria antes de substituir a cena.
- Adicionada medição reproduzível da reconstrução dos cinco presets com `npm run measure:performance`.
- Integrado o modo Realistic Low Poly ao desgaste da fachada, com mapas PBR dimensionados para cada parede. Corrigidos os fixtures dos testes de materiais.
- Adicionados telhados em L, T e U com rincões e uma laje inferior que fecha os recessos. As águas e os apoios dos acessórios usam a mesma superfície.
- Adicionadas portas em arco e ogiva com recortes na parede, abertura adaptativa da entrada e opção de abrir o portão basculante. **Ver encaixes** mostra os bloqueios no giro.
- Adicionadas escadas em L, U, helicoidais e com degraus em balanço. Os novos traçados usam os mesmos patamares e acessos da escada reta.
- Adicionadas quinas chanfradas aos corrimãos de sacadas e terraços. A busca de obstáculos das venezianas cruza fachadas vizinhas e usa uma grade espacial para reduzir o número de volumes consultados.

- As venezianas verificam o percurso de cada folha junto a guarda-corpos, vãos e elementos da mesma fachada. Em caso de bloqueio, o gerador limita a abertura ou omite uma folha que colidiria mesmo fechada. **Ver encaixes** indica o obstáculo e o ângulo aplicado.

- **Sacadas** ganhou seleção por fachada. Portas, guarda-corpos e escadas acompanham a posição do piso. O gerador busca uma faixa livre quando há um anexo e explica o ajuste em **Ver encaixes**. A seleção também entra no sorteio e na receita.

- Reformulada a janela em arco com vidro recuado, moldura chanfrada, travessas radiais e peitoril escalonado. As folhas e ripas das venezianas seguem o perfil da janela, inclusive no arco e no círculo.
- Adicionados controles de venezianas, floreiras e luz interna por fachada em **Geometria → Janelas**. As escolhas entram no sorteio e são salvas na receita.
- Corrigida a sobreposição de superfícies dentro de ambientes visíveis pelas portas da sacada. Frisos, estrado do terraço e borda da fundação contornam o interior. O piso de acabamento cobre a junção das lajes.

- Corrigidos o corte dos controles de dimensões, a rolagem horizontal e os limites dos controles de opacidade e terreno.
- **Arquitetura** passou a agrupar anexos, acessos, fachada e cobertura em cartões com ícones. O tipo de anexo aparece após escolher um lado. As opções de portão aparecem para garagem.
- **Janelas** ganhou distribuição por fachada, com quantidade por pavimento e vínculo entre as laterais. As janelas comuns procuram trechos livres junto aos obstáculos. A distribuição também pode ser sorteada e é registrada na receita JSON e na apresentação HTML.

- **Aleatório** passou a sortear todas as opções de modelo e arquitetura, incluindo acabamentos de fachada e por andar, detalhes modulares, terreno e iluminação. O estilo de renderização é preservado.
- Reorganizados os controles de personalização. O painel inclui a porta de entrada, indica opções indisponíveis e leva o foco ao primeiro controle ao abrir uma seção. Em telas estreitas, **Personalizar** abre a gaveta e o visor ocupa a tela. As notificações passaram para o topo.
- Reunidos **GLB**, **OBJ**, **JSON** e **HTML** no menu **Exportar**. A apresentação HTML inclui a cena com WebGL, o enquadramento, controles de câmera, a contagem de peças e triângulos e a marca PolyCraft Studio. O arquivo abre sem conexão.

- A escada externa ganhou cálculo de degraus, patamares inferior e superior e alternativas de sentido e lado. A porta e o guarda-corpo se ajustam à conexão com o pavimento. O visor indica quando o trajeto inicial encontra um obstáculo.
- A fachada detalhada passou a consultar altura e profundidade das reservas. As esquadrias usam molduras contínuas com arestas chanfradas. **Ver encaixes** explica também os ajustes de janelas comuns, vidro de canto e ripados.
- Adicionado o telhado **Com chanfros**, com contorno poligonal convexo e apoios sobre a superfície inclinada. Na laje, claraboia, climatização e jardim disputam espaço com as demais peças. As posições ajustadas aparecem em **Ver encaixes**.

- Adicionada a opção **Desgaste da fachada** com dois níveis de intensidade. A fachada detalhada ganha escorridos alinhados aos peitoris e marcas de umidade na base do térreo. O GLB incorpora o acabamento à textura.

- Os contornos de **Ver encaixes** podem ser inspecionados no visor ou por uma lista acessível pelo teclado. O editor identifica a origem das reservas e explica quais faixas interferiram na posição original da janela saliente.

- Adicionado **Ver encaixes** ao visor. A sobreposição mostra a distribuição das aberturas, as reservas da fachada e da cobertura e as posições rejeitadas de janelas salientes.

- Anexos passaram a reservar a fachada lateral que ocupam. As janelas se ajustam ao espaço livre e as esquadrias de canto dependem de espaço nas duas paredes.
- Colunas do alpendre se reposicionam para liberar a entrada. No térreo comercial, alpendre e toldo usam uma única cobertura.
- Atualizadas as referências OBJ dos quatro presets com uma verificação separada das peças preservadas desde a revisão anterior.

- A opção **Fachada detalhada com vãos reais** recorta janelas modernas, quadriculadas, panorâmicas, arqueadas e redondas e embute o vidro na parede. Pode ser ativada nos outros modelos.
- Torre de elevador, caixa d’água, antena independente e águas-furtadas passaram a reservar espaço na cobertura. Na laje, painéis solares podem buscar outras posições ao disputar espaço com esses equipamentos.

- A **Casa Terraço** ganhou paredes com recortes contínuos, porta da sacada recuada e revestimentos com escala fixa, mapas de normais e rugosidade. O editor explica quando a janela saliente é deslocada, reduzida ou omitida.
- Adicionada exportação em **GLB** com coordenadas de textura, normais e materiais Standard.

- Adicionada a **Casa Terraço** ao catálogo, com balanço, vidro de canto, sacada com porta de correr e pergolado.
- Janelas salientes passaram a reaproveitar o espaço livre ao lado de outras aberturas. Pergolados em cobertura plana passaram a reservar espaço para evitar interferência com os painéis solares e os elementos fixos já mapeados.

- Corrigidas a altura dos arcos largos, a interferência de janelas panorâmicas com o ripado e a largura e altura das passagens para sacadas.
- Painéis solares, águas-furtadas e equipamentos consultam a geometria da cobertura. Jardim e chaminé passam a ocupar áreas distintas. Registradas as mudanças intencionais no OBJ e a linha de base dos quatro presets.
- Fixada revisão v4 do laboratório experimental, com contorções suaves e restauração da simetria.

- Atualizada a revisão fixa da prévia Casa-cogumelo para v3, com controles decorativos e temas; editor principal permanece estável.

- Atualizada a revisão fixa do laboratório Casa-cogumelo no workflow Pages para v2; publicação isolada do editor principal.

- Configurado build separado de uma revisão fixa da Casa-cogumelo em `/mushroom-house/` no GitHub Pages. O editor principal continua vindo da main; a publicação experimental não incorpora o gerador à main.

- Configurado workflow de publicação no GitHub Pages, com testes e build obrigatórios antes do deploy do diretório `dist/`.

- Expandido o Realistic Low Poly com normal tangente e ORM (oclusão ambiente, rugosidade e metalicidade), UV secundária quando necessária, controle de intensidade e carregamento opcional de mapas locais com fallback procedural. Height não altera a malha. Os binários e a validação em WebGL ainda estão pendentes no repositório.

- Adicionado o modo **Realistic Low Poly** como alternativa PBR com microdetalhes de superfície e relevo reforçado. Preservados o modo padrão, as texturas originais e os contratos de exportação. Testes automatizados e build passaram no GitHub Actions; a validação visual permanece pendente.

- Documentado o plano de expansão procedural com 138 famílias e composições P0–P4, fichas de implementação, motores compartilhados, ranking, orçamentos LOD e diagramas originais. Integrado ao README e ao roadmap; nenhum gerador novo foi implementado nesta entrega.
- Adicionada a aba **Arquitetura** com anexo lateral em três usos, terraço, três configurações de portão, segundo andar em balanço, alpendre e escada metálica.
- Adicionado térreo comercial com vitrines, toldo e letreiro, além de revestimentos para o térreo, os andares superiores e andares individuais.
- Adicionadas janelas salientes e de canto, venezianas e portas de correr com vãos para as sacadas.
- Adicionadas águas-furtadas, pergolados, caixa d’água, torre de elevador, antenas e letreiro de neon.
- O reenquadramento da câmera considera os novos volumes. O JSON inclui as opções configuradas e as receitas dos presets originais continuam compatíveis.

- Reorganizado o painel em Modelos, Geometria e Aparência, com seções recolhíveis, foco visível, troca de abas por teclado e indicação da paleta em uso.
- Adicionado o menu de categorias e as miniaturas dos quatro modelos. Objetos de cena aparece como categoria planejada.
- Adicionados campos numéricos sincronizados com os controles deslizantes, com validação de limites e de valores inteiros.

- Dividido o HTML original em módulos TypeScript para o gerador 3D, os controles, os dados de configuração e os exportadores. Mantida a revisão r128 do Three.js.
- Transferidas as dependências do navegador para o build local. O projeto agora usa `npm run dev` para desenvolvimento e `npm run build` para publicação estática.
- Adicionadas regressões para a geometria OBJ e para os parâmetros JSON dos quatro presets originais.
- Adicionados estados de acessibilidade aos controles e fechamento do inspetor de shaders via Escape. Corrigidos o recorte das seções recolhidas e a sobreposição de controles em telas estreitas.
- Documentadas as responsabilidades dos módulos, as normas de código e as skills que acompanham o projeto.
