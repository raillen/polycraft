# Catálogo de expansão arquitetônica

[README principal](../../README.md) · [Roadmap](../../ROADMAP.md) · [Catálogo de props](../props/README.md)

**60 fichas de construções propostas**, organizadas em 30 convencionais e 30 experimentais. Não somar 60 às 138 famílias P0–P4: há sobreposição de escopo (por exemplo mercados, ruínas, contêineres, fazendas e castelos). Aqui a unidade é um arquétipo de construção; no outro catálogo é a família de asset ou composição.

| Frente | Fichas | Guia |
| --- | ---: | --- |
| Residenciais | 6 | [Convencional](CONVENCIONAL.md#residenciais) |
| Comerciais e urbanos | 6 | [Convencional](CONVENCIONAL.md#comerciais-e-urbanos) |
| Institucionais | 6 | [Convencional](CONVENCIONAL.md#institucionais) |
| Rurais e industriais | 6 | [Convencional](CONVENCIONAL.md#rurais-e-industriais) |
| Históricas, religiosas e fantásticas | 6 | [Convencional](CONVENCIONAL.md#históricas-religiosas-e-fantásticas) |
| Orgânicas e biomiméticas | 10 | [Experimental](EXPERIMENTAL.md#orgânicas-e-biomiméticas) |
| Fantasia | 10 | [Experimental](EXPERIMENTAL.md#fantasia) |
| Futuristas e ficção científica | 10 | [Experimental](EXPERIMENTAL.md#futuristas-e-ficção-científica) |

## Especificações completas

Veja [59 fichas detalhadas e dois kits complementares](ESPECIFICACAO.md) e o [contrato comum de implementação](CONTRATO.md). Os resumos originais continuam como índice de arquétipos; as fichas detalhadas são a fonte de parâmetros e critérios de aceite propostos.

## Ordem inicial histórica (não cronograma)

A sequência atual sugerida está no [índice detalhado](ESPECIFICACAO.md#ordem-de-desenvolvimento-recomendada). A tabela abaixo registra o planejamento original.

| Onda | Famílias iniciais | Resultado técnico |
| --- | --- | --- |
| A0 | Casa Terraço (trabalho existente em outra branch) | Reconciliar encaixes, GLB, materiais e receitas antes de duplicar código |
| A1 | A02 chalé, A07 cafeteria, A19 celeiro, F08 taverna | Validar reutilização de volume, fachada e cobertura |
| A2 | A01 mansão, A04 medieval, A20 galpão, A09 torre | Layout modular, repetição, materiais e LOD |
| A3 | O04 cogumelo, O06 colmeia, S01 cápsula | Revolution/Loft e conectores; primeira expansão visual experimental |
| A4 | O02 casa enterrada, O01 concha, S05 biodomo, S04 base marciana | Casca espessa, recortes, topologia, terreno |
| A5 | A25 catedral, F05 castelo flutuante, S06 base submarina, S09 estação orbital | Composição, grafos, LOD e exportação complexa |

Demais fichas entram conforme motores e dependências disponíveis. Esta fila é complementar à expansão P0–P4, não substitui sua primeira entrega de vegetação.

## Como usar

1. Leia a ficha e [fundação técnica](FUNDACAO.md).
2. Escolha uma referência de forma em [REFERENCIAS.md](REFERENCIAS.md), sem copiar assets protegidos.
3. Prototipe uma família por PR, preserve os quatro presets originais e registre métricas e capturas.
4. Atualize roadmap/changelog apenas quando houver evidência; não marque o catálogo da UI como disponível antes dos testes.
