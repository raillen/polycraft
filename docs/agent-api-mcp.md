# Prioridade 0 — Controle por code agent, API pública e MCP

[README](../README.md) · [Roadmap](../ROADMAP.md) · [Pendências ativas](pendencias.md) · [Changelog](../CHANGELOG.md)

**Estado:** planejado · **Prioridade máxima.**

## Problema

Hoje o code agent só enxerga o modelo por **screenshot** e só controla a UI por **cliques simulados**. Isso torna correção de bugs e refatoração lentas e frágeis:

- Bugs geométricos (postes flutuando, peças atravessando telhado) exigem inspeção visual repetida.
- Cada opção nova precisa de markup + binder manual; não há contrato único.
- Não há como afirmar geometricamente um invariant (apoio, interseção, bounds) em teste de agente.
- A UI e a geração divergem com facilidade porque não compartilham um registro de comandos.

## Objetivo

1. **Toda opção, função, funcionalidade e menu vira um comando tipado**, utilizável pelo code agent.
2. **O modelo é observável por código**: grafo de peças, bounds, transformações, materiais, métricas, apoios, colisões e raycast — sem depender de print.
3. **API pública futura** e **MCP** nascem do mesmo registro de comandos, não de uma camada paralela.

## Arquitetura proposta

### 1. Registro de comandos (fonte única)

Cada comando tem `id`, schema de entrada (JSON Schema), schema de saída, efeitos colaterais declarados e diagnósticos. A UI passa a ser um cliente fino que despacha comandos; o gerador e o estado são os únicos donos da verdade.

Exemplos de ids:

- `preset.load`, `parameters.set`, `architecture.set`, `chalet.set`, `mushroom.set`
- `roof.set`, `balcony.set`, `window.set`, `door.set`, `material.set`
- `shader.select`, `shader.set`, `viewport.toggle`, `viewport.set`
- `seed.apply`, `seed.randomize`, `recipe.serialize`, `project.load`
- `file.export`, `scene.validate`, `diagnostics.toggle`
- `inspector.tab`, `inspector.section`, `menu.open`

Comandos são funções puras de transição de estado sempre que possível; efeitos de DOM/render ficam nas bordas.

### 2. Introspecção geométrica por código

API de consulta sobre o `buildingGroup` e o estado:

- `scene.graph()` — árvore de peças com nome, tipo, transform, material, tris.
- `scene.part(name)` — bounds, bbox local/world, vértices, normais, UVs, material.
- `scene.query({ namePrefix, material, minTris, bounds })` — filtro de peças.
- `scene.supports(name)` — superfícies abaixo/acima, contato, folga.
- `scene.intersections(nameA, nameB)` — caixas orientadas (OBB), sem falso positivo de peça rotacionada; mesma regra do gerador em `src/building/obb.ts`. / `scene.raycast(origin, direction)` / `scene.section(plane)`.
- `scene.metrics()` — tris, peças, bytes, draw calls estimados, materiais únicos.
- `scene.validate()` — issues geométricos tipados (apoio, interseção, normal, UV).

Isso permite ao agente **detectar o bug dos postes geometricamente**, sem screenshot.

### 3. Camadas de transporte

| Fase | Transporte | Público |
| --- | --- | --- |
| P0 | API TypeScript em processo + testes headless | Code agent interno |
| P1 | Ponte WebSocket/HTTP no dev server | Agentes locais e CI |
| P2 | MCP server (tools + resources) | Agentes compatíveis com MCP |
| P3 | API pública versionada (REST/npm) | Usuários e integrações |

### 4. MCP

Tools sugeridas: `polycraft.get_state`, `polycraft.set_parameter`, `polycraft.load_preset`, `polycraft.apply_seed`, `polycraft.generate`, `polycraft.inspect_part`, `polycraft.query_geometry`, `polycraft.validate`, `polycraft.export`, `polycraft.screenshot`.

Resources sugeridos: `polycraft://state`, `polycraft://parts`, `polycraft://metrics`, `polycraft://roadmap`, `polycraft://changelog`.

O MCP é um adaptador fino sobre o registro de comandos; não reimplementa lógica.

### 5. API pública futura

- Contrato versionado (`schemaVersion`), validação de schema na borda.
- Determinismo por seed; mesmos parâmetros → mesma geometria.
- Formatos de exportação estáveis (GLB/OBJ/JSON/HTML).
- Autenticação, rate limit, quotas e telemetria opt-in.
- SDK npm gerado a partir dos schemas dos comandos.

## Relação com a refatoração por famílias

O registro de comandos deve ser **composto por família de arquétipo**: núcleo compartilhado + schema de cada família. Isso alinha a Prioridade 0 com a refatoração recomendada (geradores por família) e evita um registro monolítico que reproduza o god module atual.

## Incremento P0 headless concluído

- `src/core/agent-api.ts`: registro de comandos tipados + `createAgentStudio()` headless.
- Introspecção geométrica por código: grafo, peça, query, apoios, interseções, raycast, métricas e validação.
- Comandos de estado: preset, parâmetros, arquitetura, chalé, orgânico, colmeia (`hive.set`), seed e export recipe/OBJ.
- `tests/agent-api.test.ts` prova o aceite headless: carregar, alterar, inspecionar apoio e exportar sem print.
- Obrigação de comandos para LLMs registrada no [AGENTS.md](../AGENTS.md).
- Fases P1 (ponte local), P2 (MCP) e P3 (API pública) seguem pendentes.

## P0 completo

- **Ponte local:** `npm run agent:bridge` (HTTP JSON + SSE, token opcional, rate limit).
- **MCP:** `npm run agent:mcp` (stdio, tools/resources sobre o registro de comandos).
- **API pública:** contrato versionado `src/agent/protocol.ts`; autenticação e limites na ponte. Hospedagem pública é decisão de infraestrutura, não de código.
- **Alinhamento com famílias:** `schema.list` e `family.control.set`.
- Testes: `tests/agent-bridge.test.ts` e `tests/agent-mcp.test.ts`.

## Fases e aceite

- [ ] **P0 — Registro + introspecção headless.** Aceite: agente carrega preset, altera todas as opções por comando, consulta bounds/apoios, detecta bug de suporte e exporta, sem print.
- [ ] **P1 — Ponte local.** Aceite: agente externo controla o estúdio via WebSocket/HTTP e recebe diagnósticos tipados.
- [ ] **P2 — MCP.** Aceite: cliente MCP lista tools/resources e executa o fluxo do P0.
- [ ] **P3 — API pública.** Aceite: contrato versionado, SDK e exemplo externo funcionando.

## Riscos e mitigação

- **Duplicação UI/comandos:** mitigar tornando a UI cliente do registro desde o P0.
- **Superfície grande demais:** começar pelos comandos já usados pelos testes e pela UI; expandir por família.
- **Segurança da API pública:** autenticação, validação estrita, limites e sandbox de geração.
- **Acoplamento ao Three.js:** introspecção retorna DTOs serializáveis, não objetos Three.
