# Especificação completa da expansão arquitetônica

[Catálogo](README.md) · [Contrato comum](CONTRATO.md) · [Fundação técnica](FUNDACAO.md)

**Resumo:** 59 famílias ainda não implementadas do catálogo original, detalhadas com variantes, faixas, valores padrão, componentes, materiais, interiores, algoritmos e testes. A Casa-cogumelo (O04) permanece documentada no seu PR experimental. Dois kits arquitetônicos complementares do P4 (castelo e masmorra) estão especificados à parte. A meta é gerar assets independentes, não cenários.

## Navegação por família

| Categoria | Fichas inéditas | Documento |
| --- | ---: | --- |
| Residenciais | 6 | [A01–A06](specs/RESIDENCIAIS.md) |
| Comerciais e urbanos | 6 | [A07–A12](specs/COMERCIAIS.md) |
| Institucionais | 6 | [A13–A18](specs/INSTITUCIONAIS.md) |
| Rurais e industriais | 6 | [A19–A24](specs/RURAIS-INDUSTRIAIS.md) |
| Históricas, religiosas e fantásticas | 6 | [A25–A30](specs/HISTORICAS.md) |
| Orgânicas e biomiméticas | 9 | [O01–O10, exceto O04](specs/ORGANICAS.md) |
| Fantasia | 10 | [F01–F10](specs/FANTASIA.md) |
| Futuristas e ficção científica | 10 | [S01–S10](specs/FUTURISTAS.md) |
| Complementares P4 | 2 | [X01–X02](specs/COMPLEMENTARES.md) |

## Escopo e evidência

Na revisão da main `8fd8e7a`, o catálogo em `src/model/catalog.ts` contém Casa Moderna, Sobrado Atual, Prédio Urbano, Loft Estúdio e Casa Terraço. O04 Casa-cogumelo está no [PR experimental #3](https://github.com/raillen/polycraft/pull/3), não no catálogo estável. Não repetir esses modelos como famílias inéditas. A Casa Terraço já está na main e o GLB também é suportado pelo editor estável; preservar os contratos vigentes.

As 59 fichas correspondem exatamente às outras famílias do catálogo de 60. A especificação X01 e X02 cobre estruturas arquitetônicas reaproveitáveis de castelo e masmorra do [P4](../props/P4_AMBIENTES.md). Não contar bairros, parques, cidades, florestas, fazendas de cenário ou objetos soltos como novos imóveis. F09 e S08 viram kits arquitetônicos e não geradores de cena. O P4 continua como referência de composição futura, sem implementação nesta proposta.

Cada ficha define defaults propostos para iniciar o protótipo; os passos e faixas comuns estão no [contrato](CONTRATO.md). Os nomes de materiais e opções são requisitos de produto, não chaves de API existentes. Revisar ranges e orçamento após prototipagem.

## Ordem de desenvolvimento recomendada

| Onda | Famílias prioritárias | Motivo |
| --- | --- | --- |
| 1 | O06, S01, A06 | Sockets modulares, grafo de células e conectores, reaproveitamento transversal |
| 2 | O03, F01, F02, A02, A04 | Componentes da Casa-cogumelo, vãos curvos, madeira, contorções suaves |
| 3 | O05, O01, O09, O10, S10 | Loft, cascas de espessura, fibras, membranas, curvas e novos materiais |
| 4 | A01, A03, A05, A07–A12, F08, S07 | Fachadas e plantas modulares, repetição, comércio e torres |
| 5 | A13–A24, O08 | Edifícios maiores, circulação e módulos repetidos, estruturas rurais e industriais |
| 6 | O02, O07, S02–S06 | Casca avançada, terreno local, geodésicas, túneis |
| 7 | A25–A30, F03–F07, F09–F10, X01–X02, S08–S09 | Complexidade composta, interiores e conexões avançadas |

A ordem é proposta, não compromisso de calendário. A Casa-cogumelo permanece em revisão própria; não duplicar seu backlog. Para cada nova família, siga P1–P7 do contrato e abra PR experimental por família. 
