# Prioridade 1 — Arquitetura por camadas: núcleo, componentes e famílias

[README](../README.md) · [Roadmap](../ROADMAP.md) · [Pendências ativas](pendencias.md) · [Agent control, API e MCP](agent-api-mcp.md) · [Changelog](../CHANGELOG.md)

**Estado:** planejado · **Próximo tópico de desenvolvimento.**

## Decisão

Prosseguir, mas **refatorar para geradores por família com núcleo e componentes compartilhados — antes de adicionar mais arquétipos**. Não é uma reescrita; é uma extração de interfaces. A migração é incremental (strangler fig) e preserva hashes, receitas e exports dos presets atuais.

## Evidência que motivou a decisão

- O chalé exigiu alargar ranges globais (largura, altura de telhado, beiral) que afetam todos os modelos.
- O sorteio já tem branches por arquétipo (mushroom, chalet); cada nova família adicionaria mais um.
- O bug dos postes nasceu em código compartilhado (`balconies.ts`) e exigiu um passe separado por raycast.
- A Casa-cogumelo já precisou de gerador próprio porque a forma orgânica não cabe no envelope retangular.
- O catálogo tem 58 fichas pendentes; a maioria não é expressável pelo pipeline genérico atual.

## Camadas

### 1. Núcleo compartilhado (estável)

Não muda por família:

- Unidades (metros), eixo Y para cima, pivô central inferior.
- Seed e derivação determinística de streams.
- Schema de receita/projeto (`schemaVersion`, validação, migração).
- Slots de material e mapeamento PBR.
- Export GLB/OBJ/HTML e serialização.
- Validação geométrica e diagnósticos tipados.

Contrato sugerido: `CoreContext` + `AssetRecipe` + `ValidationReport` + `ExportTarget`.

### 2. Biblioteca de componentes (reutilizável)

Cada componente recebe **parâmetros explícitos** e devolve **geometria + metadados de encaixe**:

- Janelas, portas, guarda-corpos, escadas.
- Telhados primitivos (plano, duas águas, A-frame, hip, shed).
- Postes, terreno, chaminé, floreiras, venezianas.

Contrato sugerido: `ComponentSpec` → `{ geometry, anchors, reservations, diagnostics }`. Componentes não conhecem famílias; famílias compõem componentes.

### 3. Famílias de arquétipo (isoladas)

Cada família tem:

- Schema tipado próprio: parâmetros, ranges, defaults, randomizador, UI schema.
- `generate(params, context)` que compõe componentes e devolve o edifício + diagnósticos.
- Presets como instâncias do schema da família.

Famílias iniciais:

- `rectangularBuilding` — gerador retangular atual, envolvendo os 5 presets.
- `mushroomHouse` — gerador orgânico atual.
- `chalet` — chalé de montanha, incluindo o passe de postes.

Novas famílias do catálogo entram aqui sem tocar no núcleo nem nas outras famílias.

### 4. Aleatoriedade por família com sub-seeds

A seed global deriva streams por subsistema:

- `structure`, `facade`, `roof`, `props`, `wear`.

Cada família consome apenas os streams que usa. Isso permite reproduzir e ajustar um subsistema sem re-sortear o resto — ajuste fino e correção de bugs localizados.

### 5. UI data-driven

Controles renderizados a partir do schema da família, não de markup fixo:

- Sliders “universais” (largura/profundidade/pisos) só onde a semântica é idêntica.
- O resto é controle declarado pela família.
- O registro de comandos da Prioridade 0 é gerado a partir dos mesmos schemas.

## Incremento 1 concluído

- Contratos `AssetFamily`, `FamilyContext` e `AssemblyResult` em `src/core/asset-family.ts`.
- Registro de famílias com `mushroomHouse`, `chalet` e `rectangularBuilding`; `generateBuilding` despacha pelo registro.
- Utilitário `deriveSubSeeds(seed)` com streams por subsistema (estrutura, fachada, cobertura, props, desgaste).
- Testes de registro e sub-seeds; hashes e receitas dos presets preservados.

## Incrementos 2–5 concluídos

- Núcleo estável separado da montagem; `generate.ts` reduzido a contexto, dispatch, estatísticas e descarte.
- Biblioteca de componentes em `src/components` (terreno, telhado, postes, sacada, porta, janelas) usada pela família retangular.
- Gerador retangular em `src/families/rectangular.ts`; mushroom e chalet em famílias próprias.
- Sub-seeds ligados aos randomizadores: estrutura, fachada, cobertura, props e desgaste.
- UI data-driven: `src/families/schemas.ts` + `src/ui/schema-controls.ts`; chalé e cogumelo renderizados por schema.
- Schemas prontos para alimentar o registro de comandos da P0.

## Migração incremental (strangler fig)

1. Extrair interfaces do núcleo sem mudar comportamento.
2. Extrair componentes um a um, com testes de caracterização.
3. Criar o registro de famílias e envolver o gerador retangular como `rectangularBuilding`.
4. Verificar hashes/receitas dos 5 presets antes e depois.
5. Migrar mushroom e chalet para famílias próprias.
6. Introduzir sub-seeds por subsistema.
7. Tornar a UI data-driven por schema.
8. Alinhar o registro de comandos/MCP aos schemas de família.

Cada passo é pequeno, verificável e reversível. Nenhum passo altera a geometria dos presets existentes.

## Aceite

- Os 6 modelos atuais geram geometria idêntica (hashes preservados) através de famílias.
- Uma família nova pode ser adicionada sem tocar no núcleo nem nas outras famílias.
- A UI de uma família é renderizada a partir do schema.
- Um subsistema pode ser re-sorteado isoladamente por sub-seed.
- O registro de comandos da Prioridade 0 expõe os schemas de família.

## Riscos e mitigação

- **Duplicação entre famílias:** mitigar com biblioteca de componentes e núcleo estável.
- **Regressão silenciosa:** hashes de geometria e receitas como testes de caracterização em cada passo.
- **Acoplamento UI/schema:** schemas versionados e validação na borda.
- **Migração longa:** passos pequenos e reversíveis; o gerador antigo continua funcionando até a família substituí-lo.

## Relação com as outras prioridades

- **Prioridade 0 (agent/API/MCP):** o registro de comandos e a introspecção geométrica nascem dos schemas de família e dos contratos de componentes.
- **Catálogo de 60 arquétipos:** cada ficha vira uma família; o custo marginal de um novo arquétipo deixa de crescer com o tamanho do pipeline genérico.
- **Interiores, animação e exportação:** entram como componentes/camadas do núcleo, reutilizados por todas as famílias.