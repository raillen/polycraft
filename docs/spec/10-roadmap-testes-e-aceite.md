# 10 — Roadmap R0–R22, critérios de aceite e governança

Cada fase é uma entrega pequena e reversível. A ordem indica dependências e prioridade, não prazo. O agente não deve implementar todos os 60 imóveis e 45 estilos antes de validar os pilotos. Se encontrar divergência entre especificação e código, registrar decisão local e justificar. Alterações incompatíveis ou perda de dados exigem aprovação do mantenedor conforme AGENTS.md.

| Fase | Prioridade | Entrega executável | Gate de saída |
|---|---|---|---|
| R0 | P0 | Reconciliar docs; capturar fixtures, hashes, métricas e imagens dos dez presets | Baseline repetível, comandos/test/build registrados; bugs reproduzidos quando possível |
| R1 | P0 | Receita V2 discriminada, versionamento e migrações | V1 roundtrip sem perda e rejeição de ambiguidade |
| R2 | P0 | Registries de tipologia, arquétipo, estilo e perfil artístico | Troca de estilo preserva parâmetros compatíveis; nenhum fallback silencioso |
| R3 | P0 | Schema efetivo, randomização, locks e metadados | UI/API/validator concordam; nenhum controle sem efeito |
| R4 | P0 | BuildingPlan serializável e adaptador retangular | Fixtures preservadas; planos inspecionáveis headless |
| R5 | P0 | Superfície plana/curva, frames e contornos | Vãos e marcos usam mesma fronteira; testes seam/normal |
| R6 | P0 | Contratos de componentes e IDs estáveis | Componentes reutilizáveis sem importar famílias; resultados tipados |
| R7 | P0 | Sockets, apoios, ocupação e reservas | Grafo de suporte, conexões e intervalos válidos |
| R8 | P0 | Broad/narrow phase, política de contato e resolver | Testes de falsos positivos, flutuação e movimento; rollback |
| R9 | P0 | Extrair paredes, vãos, telhado, escadas e varandas | Reuso em duas famílias sem duplicação; regressão |
| R10 | P0 | Casa Terraço piloto | Todos os acessos, anexos, escadas e varandas coerentes |
| R11 | P0 | Casa-cogumelo piloto | Deformação sem quebrar fitting; detalhes rígidos e base preservados |
| R12 | P0 | Casa-colmeia piloto | Células/face/conectores e suporte; edição por célula |
| R13 | P1 | Overrides por pavimento/superfície/instância | Persistência, undo, reset, locks, seed, IDs estáveis |
| R14 | P1 | Interiores e circulação por modo | Layout transitável verificável ou parcial declarado |
| R15 | P1 | Materiais por slot, padrões, desgaste, triplanar | Preserva autoria; manifesto de fidelidade e roundtrip |
| R16 | P1 | Invalidação incremental, instâncias, cache, workers se necessário | Métricas comparáveis; ausência de crescimento de recursos não explicado |
| R17 | P1 | Atualizar Three em PR separado | Test/build, WebGL, shaders e exports preservados |
| R18 | P1 | Implementar estilos pilotos (medieval, solarpunk, atompunk, art nouveau) | Identidade reconhecível sem shader; parâmetros próprios e reuso |
| R19 | P1 | F08 taverna e expansão A/O/F/S por ondas | Um imóvel por gate; catálogo só disponível após evidências |
| R20 | P1 | Integração CraftSuite e revisar catálogo de 138 props | Manifesto, mocks e fallback offline; ownership documentado |
| R21 | P2 | Pacote game-ready, sprites e animações | Reimportação, pivôs, colisores e manifesto de perdas |
| R22 | P2 | Composição de vilas, bairros e cidades | Grafos de lotes, caminhos, LOD de cena e orçamento |

## Ondas de expansão após pilotos

A1 F08 + A02/A07/A19 consolidados; A2 A01/A04/A20/A09 (polígonos, repetição, encaixes); A3 O04/O06 + S01 (módulos/cascas); A4 O02/O01/S05/S04 (terreno, loft, geodésico); A5 A25/F05/S06/S09 (composições e conectores complexos). Demais fichas por disponibilidade dos motores, não por ordem alfabética. Não implementar motor complexo sem protótipo de família consumidora. Cada novo imóvel inclui contrato, preset, schema, randomização, comandos, testes, capturas, export e documentação.

## Matriz de validação

| Grupo | Testes mínimos | Resultado esperado |
|---|---|---|
| G1 — Receita | fixtures V1/V2, valores inválidos, versões, múltiplas famílias, roundtrip, locks | Rejeição explicativa; sem perda de dados |
| G2 — Determinismo | 5 seeds fixas por família, mesma seed duas vezes, sub-seeds, ordem estável | Geometria/metadados reproduzíveis dentro de tolerância |
| G3 — Geometria | finite, índices, área de triângulo, normal, UV, winding, bounds, seams | Sem defeitos inesperados; superfícies abertas apenas quando declaradas |
| G4 — Montagem | suporte, sockets, aberturas, overlaps, movimento, reservas, circulação | Nenhum conflito crítico não resolvido em casos aceitos |
| G5 — Visual | clay, realista, estilizado, PS1, dia/noite, ortográficas, detalhe, LOD | Silhueta/identidade e construção coerentes; evidência real |
| G6 — Controles | schema, visible/editable, overrides, reset, undo, randomização, comando | Mudança com efeito observável; estado inválido não aplicado |
| G7 — Performance | baseline, P50/P95, memória, draw calls, drag, cancelamento | Orçamento acordado e comparação; sem regressão inexplicada |
| G8 — Export | GLB/OBJ/JSON, reimportação, materiais, pivôs, poses, LOD, manifesto | Escala, geometria, identidade e capacidades preservadas ou perdas explícitas |
| G9 — Manutenção | typecheck, test, build, docs, API e MCP, lint conforme repo | Código legível e docs consistentes; sem funções duplicadas |

Não usar contagem de triângulos isolada como qualidade. Testar triângulos degenerados com tolerância de área relativa à escala; verificar índices inteiros e contagem múltipla de 3. Malha não manifold pode ser válida em painel ou peça aberta intencional, mas casca fechada exige critérios de orientação/bordas. Para contato medir distância e/ou interseção real conforme classe. AABB é teste preliminar. Para interior, validar cada ambiente declarado alcançável em grafo e espaço transitável; não inferir conectividade somente da vizinhança de volumes. Testar movimento completo com amostragem adaptativa e limites conservadores; informar se apenas poses discretas foram avaliadas.

## Fixtures obrigatórias

- Dez presets legados, hashes antes/depois, receita JSON original, versão e parâmetros normalizados. Capturas clay e shader em câmera fixa.
- Casa Terraço: anexo dos dois lados, sacadas independentes, janela de canto, fachada comercial, escada em todas as variantes e portas abertas.
- Cogumelo: extremos de raio/altura, bend/twist, cap assimétrico, anexo/ponte, lanterna, chaminé, porta e janela, base fixa.
- Colmeia: 1, 7 e 20 células, três variantes, vizinhos e faces compartilhadas, passagem, mezanino, varandas, squash/stretch, overrides e remoção de célula.
- Taverna: três variantes, dois estilos artísticos, mobiliário opcional, entrada desobstruída e pelo menos cinco seeds.
- Testes sintéticos de colisão, suporte e recorte: caixas tangentes, falsa interseção AABB, cadeia flutuante, porta bloqueada, abertura curva, pilar dentro de corredor, superfície fina com UV seam.
- Export: compare bounds, metadados de IDs, transforms, materiais, texturas, três poses por articulação, e reimportação dos pilotos.

Testes combinatórios devem usar casos de limite, pairwise e propriedades, não produto cartesiano completo 60×45×perfis×LOD×seeds. A matriz conceitual de compatibilidade se torna dados apenas após validação. Estados `planned`, `experimental`, `available`, `unsupported`; toda combinação disponível precisa de evidência. Adicionar novos estilos sem declarar suporte universal.

## Relatório obrigatório por fase

```
Fase / revisão / agente:
Arquivos modificados:
Contratos preservados e alterações intencionais:
Comandos executados e resultados (incl. npm test, npm run build):
Fixtures / seeds / modo gráfico / métricas:
Capturas reais e exportações verificadas:
Critérios G1–G9 aplicáveis (pass/fail/not-tested):
Limitações, diagnósticos e decisões arquiteturais:
Próxima tarefa pequena e dependências:
README / ROADMAP / CHANGELOG revisados:
```

Não marcar como concluído se testes falharem ou não forem executados. Diferenciar análise estática, execução headless e WebGL. Não mascarar problemas com câmera, shader ou escondendo peças. Se uma atualização proposital alterar hash, registrar diferença e atualizar fixture apenas depois de aceite visual e semântico. Preservar histórico do repositório e não sobrescrever trabalho não relacionado.
