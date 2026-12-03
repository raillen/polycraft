# 00 — Missão, auditoria e regras normativas

**Projeto:** [PolyCraft Studio](https://github.com/raillen/polycraft) · **Referência:** árvore Git `0bfb15c08ed68e3b85726e675fdb603a06c9ec17`, branch `main` · **Versão declarada:** 0.2.0-alpha.24 · **Data:** 02/12/2026.

Este documento complementa, não substitui, AGENTS.md e as decisões já consolidadas. O agente deve confrontar a revisão atual com a auditada antes de editar. Requisitos aqui descritos como propostos não são funcionalidades existentes. O produto é um gerador de assets 3D para jogos, não um sistema de cálculo estrutural ou de conformidade construtiva real.

## Missão

Evoluir o gerador de imóveis para um compositor arquitetônico procedural: tipologias funcionais, motores estruturais, regras de composição, superfícies, vãos, componentes, estilos e materiais independentes, com personalização local, geometria coerente e exportação interoperável. Não depender de Blender, malhas externas obrigatórias ou geração por IA para produzir a geometria. Permitir materiais autorais e referências externas licenciadas opcionalmente.

- Preservar os dez presets, suas receitas antigas, os modos gráficos e as funções de exportação. Não degradar a linguagem visual já consolidada: silhuetas claras, cores expressivas quando pertinentes, detalhes seletivos e ausência de excesso de ornamentação.
- Corrigir bugs de encaixe pela origem: plano, superfície, reserva, contato, orientação e relação de suporte, não por offsets arbitrários em cada preset.
- Distinguir tipologia (uso), arquétipo (construção), estilo arquitetônico (linguagem de forma), perfil artístico (tratamento visual), condição (desgaste) e LOD (orçamento). Uma combinação não precisa ser suportada só porque os seletores existem.
- Todos os controles e inspeções devem ser acionáveis por comandos. UI, bridge e MCP são clientes da mesma lógica. Preservar ergonomia e edição em tempo real, com preview progressivo quando pesado.
- Primeiro caracterizar, depois extrair; preservar hashes quando o objetivo for apenas refatoração. Alterações geométricas intencionais exigem versão, fixtures e justificativa. Não fazer reescrita integral.

## Inventário observado

| Dado | Evidência |
|---|---|
| 10 presets | modernHouse, cartoonTownhouse, urbanBuilding, minimalLoft, terraceHouse, mountainChalet, cafeRestaurant, barn, mushroomHouse, hiveHouse |
| 6 famílias registradas | rectangularBuilding, chalet, cafe, barn, mushroomHouse, hiveHouse |
| 60 fichas de expansão | 30 A, 10 O, 10 F, 10 S; cinco delas correspondem a presets presentes (A02/A07/A19/O04/O06), não 60 novos geradores |
| 138 famílias de props/ambientes no planejamento | Sobreposição com os 60 imóveis; não somar os catálogos |
| Stack declarada | TypeScript 6.0.3, Three.js 0.128.0, Vite 8.4.0, Tailwind 3.4.19, polygon-clipping 0.15.7; Node ^20.19.0 ou >=22.12.0 |
| Comandos | Registro, bridge local e MCP existentes; schemas de cinco famílias especializadas |
| Testes e exportações | npm test, npm run build, scripts de browser e roundtrip GLB, JSON, OBJ, apresentações HTML |

## Achados e ações verificáveis

| ID | Evidência de código | Risco | Ação e prova |
|---|---|---|---|
| AU01 | `src/model/parameters.ts`: envelope comum com blocos opcionais de cinco famílias | Parâmetros retangulares sem semântica em cascas; múltiplas famílias simultâneas | Receita discriminada, teste de exclusividade e migração V1 |
| AU02 | `src/families/index.ts`: primeiro `matches` vence; fallback retangular sempre verdadeiro | Ambiguidade silenciosa | Registro por ID explícito; rejeitar receitas ambíguas, fixtures de legado |
| AU03 | `src/core/asset-family.ts`: FamilyContext depende de BuildingContext e materiais Three | Headless depende de objetos Three; não equivale a independência do renderizador | Introduzir plano serializável e adaptador gradualmente; preservar render e comandos |
| AU04 | `src/components/contracts.ts`: apply muta contexto; reservas e diagnósticos `unknown[]` | Encaixes não uniformes | Resultados tipados com IDs, sockets, ocupação e diagnósticos |
| AU05 | `src/families/schemas.ts`: controles read/write por família; API mantém mapa próprio | Divergências entre schema, UI, comando e validação | Definições únicas; serialização dos metadados sem funções; testes de paridade |
| AU06 | `src/model/recipe-document.ts` (748 linhas): versão 1, generatorId específico apenas para mushroom e versão 9 | Migração independente de hive e demais famílias limitada | Envelope versionado por família; preservação do significado histórico da versão 9 |
| AU07 | `src/building/spatial-reservations.ts`, `wall-layout.ts`, `obb.ts`: reservas e SAT horizontal | Bons recursos localizados; sem política geral de contatos | Extrair contratos de reservas e tipos de contato; reaproveitar os algoritmos |
| AU08 | `src/core/export-diagnostics.ts`, findDisconnectedFloatingParts: AABB expandida, ignora min.y <= 0.35, pares quadráticos | Falso apoio, cadeias flutuantes, falsos positivos, escala ruim | Grafo de suporte com raiz autorizada; teste de contato real; broad phase indexado |
| AU09 | `src/core/validation.ts`: finitude, índices, bounds, geometria vazia | Não garante orientação, área, manfold, conectividade ou ausência de colisões | Validação de malha por classe e validação semântica do plano |
| AU10 | `src/building/mushroom-deformation.ts`: deformação pós-montagem, ordem dos filhos para fixar base, visita limitada | Peças rígidas deformadas ou hierarquia omitida | Superfície deformada antes de ancorar; políticas explícitas, regressão de nested transforms |
| AU11 | `src/building/hive-layout.ts`: células axiais, vizinhos, conectividade | Ótima fundação mas parâmetros globais limitam edição de célula | Grafo por instância, faces canônicas, continuidade de passagem |
| AU12 | `src/main.ts`, `src/rendering/viewport.ts`: rebuild completo em alteração paramétrica; caminho específico de uniforms | Custo de arraste e regeneração | Grafo de invalidação, preview e medição de P95; manter rollback existente |
| AU13 | `src/rendering/triplanar-bake.ts`: eixo dominante e UV por face | Divergência de blends entre viewport e GLB | Bake por UV atlas com amostragem tri-planar real ou declarar aproximação; roundtrip |
| AU14 | `package.json`: r128 | Compatibilidade de bibliotecas modernas e migração de shaders | Atualização em PR isolado, baseline e testes de materiais/GLB |
| AU15 | `docs/architecture/FUNDACAO.md`, `docs/pendencias.md` e `docs/arquitetura-camadas.md` têm trechos históricos sobre branches/famílias já incorporadas | Agente pode repetir trabalho concluído | Reconciliar README/ROADMAP/CHANGELOG e fichas com evidências da revisão atual |

## Normas de implementação (AGENTS.md)

TypeScript estrito, verificação de índices e nulos. Nomes completos e descritivos em inglês, exceto símbolos impostos por formatos/API e coordenadas convencionais. Nenhum `any` para ignorar validação. Entradas externas como `unknown`, validar antes de converter. Uma responsabilidade por função, retornos antecipados, comentários sobre razões e contratos, sem código comentado. Dados declarativos separados de operações; evitar dependências circulares e abstrações sem consumidor concreto. DOM e downloads na borda. Toda nova capacidade nasce como comando tipado e recebe testes headless. Ler skills de clean-code, architecture-quality, refactoring, lang-typescript, testing-quality, docs-governance e nd-explain conforme tarefa. Atualizar README, ROADMAP, CHANGELOG; rodar npm test, npm run build e exercício WebGL com apenas uma sessão gráfica por vez. Registrar evidências e falhas.

## Evidências e limites

A auditoria foi estática. Nenhuma execução do PolyCraft, benchmark novo, screenshot da aplicação ou edição de repositório foi realizada. Os intervalos novos neste pacote são hipóteses para assets, não medidas reais validadas. A documentação possui links de fontes e buscas visuais; não é uma coleção de imagens licenciadas nem de capturas verificadas. Não tratar os diagramas de conceito como evidência de funcionamento.
