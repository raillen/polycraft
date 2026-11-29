# Roadmap de props, vegetação, ambientes e afins

[README principal](../README.md) · [Roadmap de construções](../ROADMAP.md) · [Catálogo de props](props/README.md) · [Arquivo do roadmap anterior](roadmap-arquivo-2026-11-29.md)

**Escopo:** este documento reúne o que não é uma casa, prédio ou imóvel: props, mobiliário, vegetação, fauna, terreno, infraestrutura urbana, veículos e composições de ambiente. O roadmap principal cobre apenas construções e suas features.

As listas abaixo são propostas. Marque um item concluído somente após implementação, revisão visual, testes e validação dos formatos de exportação.

## Expansão procedural de assets e ambientes (planejada)

138 famílias e composições. O [catálogo de expansão](docs/props/README.md) contém a fila de 25 prioridades, a distribuição e os guias. A [fundação técnica](docs/props/FUNDACAO_TECNICA.md) descreve contratos, seed, motores, LOD, exportação e critérios de validação; as [referências visuais](docs/props/REFERENCIAS_VISUAIS.md) orientam a qualidade artística. Todos os itens abaixo são propostas, não funcionalidades concluídas. Variantes são detalhadas nos guias.

### Fundação mínima (pré-requisito)

- [ ] Contrato de asset, PRNG determinístico e receitas versionadas.
- [ ] Motores geométricos necessários à primeira família, materiais compartilhados, conectores e superfícies de suporte.
- [ ] Baseline visual, testes de geometria, LOD, desempenho e exportação.

### P0 — Essencial (18)

[Instruções por gerador](docs/props/P0_ESSENCIAIS.md)

- [ ] Árvores frondosas
- [ ] Coníferas
- [ ] Arbustos
- [ ] Flores
- [ ] Gramíneas
- [ ] Pedras
- [ ] Cercas vivas
- [ ] Vasos e jardineiras
- [ ] Cercas
- [ ] Muros
- [ ] Portões
- [ ] Calçadas
- [ ] Ruas
- [ ] Escadas
- [ ] Rampas
- [ ] Pisos modulares
- [ ] Plataformas
- [ ] Postes de iluminação

### P1 — Alta reutilização (34)

[Instruções por gerador](docs/props/P1_ALTA.md)

- [ ] Bancos
- [ ] Lixeiras
- [ ] Placas
- [ ] Hidrantes
- [ ] Caixas de correio
- [ ] Floreiras
- [ ] Balizadores
- [ ] Bicicletários
- [ ] Pontos de ônibus
- [ ] Fontes decorativas
- [ ] Quiosques
- [ ] Toldos
- [ ] Caixas
- [ ] Barris
- [ ] Baús
- [ ] Sacos
- [ ] Cestos
- [ ] Garrafas
- [ ] Potes e frascos
- [ ] Paletes
- [ ] Contêineres
- [ ] Baldes
- [ ] Cordas e correntes
- [ ] Carrinhos de mão
- [ ] Cogumelos
- [ ] Samambaias
- [ ] Cactos
- [ ] Palmeiras
- [ ] Trepadeiras
- [ ] Troncos caídos
- [ ] Tocos
- [ ] Galhos
- [ ] Folhas caídas
- [ ] Plantas aquáticas

### P2 — Temáticos (51)

[Instruções por gerador](docs/props/P2_TEMATICOS.md)

- [ ] Mesas
- [ ] Cadeiras
- [ ] Bancos e banquetas
- [ ] Sofás
- [ ] Camas
- [ ] Estantes
- [ ] Armários
- [ ] Cômodas
- [ ] Balcões
- [ ] Luminárias
- [ ] Tapetes
- [ ] Cortinas
- [ ] Quadros e espelhos
- [ ] Livros
- [ ] Almofadas
- [ ] Eletrodomésticos
- [ ] Plantações
- [ ] Hortaliças
- [ ] Frutas
- [ ] Árvores frutíferas
- [ ] Abóboras
- [ ] Canteiros
- [ ] Fardos de feno
- [ ] Espantalhos
- [ ] Poços
- [ ] Bebedouros
- [ ] Carroças
- [ ] Moinhos
- [ ] Tochas e lanternas
- [ ] Barracas de mercado
- [ ] Placas medievais
- [ ] Pilares
- [ ] Arcos
- [ ] Ruínas
- [ ] Cristais
- [ ] Altares
- [ ] Lápides
- [ ] Bandeiras e estandartes
- [ ] Fogueiras
- [ ] Pontes rústicas
- [ ] Tendas
- [ ] Máquinas de venda
- [ ] Expositores
- [ ] Letreiros
- [ ] Tubulações
- [ ] Dutos de ventilação
- [ ] Tanques
- [ ] Transformadores
- [ ] Equipamentos de climatização
- [ ] Andaimes
- [ ] Barreiras

### P3 — Complexos (20)

[Instruções por gerador](docs/props/P3_COMPLEXOS.md)

- [ ] Terrenos
- [ ] Montanhas
- [ ] Penhascos
- [ ] Cavernas
- [ ] Ilhas
- [ ] Rios
- [ ] Lagos
- [ ] Cachoeiras
- [ ] Praias
- [ ] Pontes
- [ ] Trilhos
- [ ] Túneis
- [ ] Redes de cabos
- [ ] Automóveis
- [ ] Caminhões
- [ ] Motocicletas
- [ ] Bicicletas
- [ ] Barcos
- [ ] Aeronaves
- [ ] Robôs e drones

### P4 — Composição de ambientes (15)

[Instruções por gerador](docs/props/P4_AMBIENTES.md)

- [ ] Jardins
- [ ] Praças
- [ ] Florestas
- [ ] Fazendas
- [ ] Acampamentos
- [ ] Mercados
- [ ] Vilas medievais
- [ ] Quarteirões urbanos
- [ ] Cidades
- [ ] Masmorras
- [ ] Castelos
- [ ] Portos
- [ ] Parques
- [ ] Interiores completos
- [ ] Dioramas

A primeira entrega proposta é a árvore frondosa. A ordem artística das primeiras 25 famílias e as ondas de entrega estão no [índice do catálogo](docs/props/README.md). Marque um item concluído somente após implementação, revisão visual, testes e validação dos formatos de exportação.

## Fauna (a planejar)

- [ ] Catálogo próprio de animais, com silhuetas, proporções e animações simples.
- [ ] Fauna doméstica e de fazenda: cães, gatos, galinhas, cavalos, gado e ovelhas.
- [ ] Fauna selvagem: pássaros, insetos, peixes e pequenos mamíferos.
- [ ] Regras de colocação por bioma, densidade e LOD.
- [ ] Exportação game-ready e sprite sheets quando o pipeline existir.

## Relação com o roadmap de construções

Os props de mobiliário, vegetação e iluminação serão consumidos pelo modo de interiores e pelos jardins das construções. O contrato de asset e a fundação técnica continuam em [FUNDACAO_TECNICA](props/FUNDACAO_TECNICA.md).
