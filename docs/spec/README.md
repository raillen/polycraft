# PolyCraft — Especificação de refatoração e contratos técnicos

**Revisão documental v1.0 — proposta de implementação (02/12/2026).** Use este pacote junto do repositório, não como substituto das normas existentes. Escopo: assets procedurais para jogos; nenhuma garantia de engenharia civil. A auditoria é estática, sem execução de testes ou aplicação WebGL pelo autor da especificação. As fichas são propostas e não atestam disponibilidade dos 60 imóveis ou 45 estilos. Os limites novos são hipóteses e exigem validação.

## Ordem de leitura para o code agent

| Capítulo | Conteúdo |
|---|---|
| [00](00-auditoria-e-missao.md) | Missão, inventário, achados, regras de Clean Code |
| [01](01-contratos-arquitetura-e-receitas.md) | Receitas V2, IDs, schemas, parâmetros, migração |
| [02](02-superficies-espacos-e-geometria.md) | Plano arquitetônico, superfícies, 12 motores, interiores |
| [03](03-componentes-encaixes-e-colisoes.md) | Contratos, reservas, fitting, suporte, conflitos e movimento |
| [04](04-pilotos-e-personalizacao.md) | Casa Terraço, cogumelo, colmeia e taverna; edição por instância |
| [05](05-materiais-estilos-e-lod.md) | Materiais, bake, representação gráfica e LOD |
| [06](06-performance-api-integracao-exportacao.md) | Performance, API, MCP, CraftSuite, exportação |
| [07](07-catalogo-imoveis.md) | Índice das 60 fichas individuais, A/O/F/S |
| [08](08-catalogo-estilos.md) | Índice dos 45 contratos de estilos |
| [09](09-componentes-parametricos.md) | Dicionário de componentes, parâmetros e reutilização |
| [10](10-roadmap-testes-e-aceite.md) | R0–R22, gates G1–G9, fixtures e relatório |
| [11](11-referencias-tecnicas-e-visuais.md) | Links de fontes, buscas visuais, pranchas |

Leia inicialmente 00, 01 e 10. Para uma tarefa de fitting leia 02–04 e 09. Para um imóvel leia a ficha individual em `imoveis/`, os contratos de estilo relevantes em `estilos/`, os motores e componentes requeridos. Evite carregar todas as fichas em cada contexto. O Markdown consolidado é útil para leitura integral; o ZIP é recomendado para implementação por agentes. Consulte também o AGENTS.md e as skills normativas do repositório.

## Prompt de execução para o code agent

Leia os documentos acima e examine o código atual de https://github.com/raillen/polycraft. Reconcilie divergências da revisão auditada com a atual. Comece R0: preserve os dez presets, receitas, materiais, shaders, exportações e comandos existentes; estabeleça baseline e fixtures. Implemente incrementalmente R1–R22, com pequenas mudanças reversíveis, respeitando a ordem de dependências e os gates G1–G9. Não faça reescrita integral. Separe tipologia, arquétipo, estilo e representação; gere um plano intermediário serializável, utilize superfícies compartilhadas, componentes tipados, encaixes, reservas e grafo de suporte. Permita parâmetros globais e locais independentes, atualização em tempo real, randomização determinística, validação de entradas externas e preservação de IDs. Corrija interseções pela causa, incluindo movimentos, e não por offsets arbitrários ou ocultação. Preserve os eixos e a geometria frontal da colmeia; preserve parâmetros autorais e peças rígidas na deformação do cogumelo. Valide os pilotos antes de expandir catálogo. Toda função e menu deve ser acessível por comando, testável headless; UI e MCP usam a mesma lógica. Siga AGENTS.md: TypeScript estrito, nomes descritivos em inglês, responsabilidade única, dados separados de comportamento, comentários necessários. Não invente controles inertes ou suporte não testado. Rode npm test, npm run build e WebGL conforme a tarefa; registre os resultados e as limitações, atualize README/ROADMAP/CHANGELOG. Use as imagens e fontes vinculadas como estudo de forma, não copie ativos. Não declare sucesso sem evidência. Não altere os outros repositórios sem autorização.
