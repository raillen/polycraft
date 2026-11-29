# Roadmap

## Entregue

- Separar o protótipo HTML em módulos TypeScript para estado, geração, renderização, controles e exportação.
- Empacotar bibliotecas, fontes, estilos e ícones localmente com Vite.
- Documentar a estrutura e as normas de implementação. Incluir no projeto as skills instaladas que se aplicam à manutenção.
- Acompanhar a compatibilidade dos quatro presets com regressões de geometria e receita.
- Organizar a edição em abas e reunir os modelos em um catálogo com seletor de categorias.
- Adicionar a aba Arquitetura com anexos, balanços, comércio, revestimentos por andar, aberturas, coberturas e acessos externos.

- Configurar a publicação do build da main no GitHub Pages por GitHub Actions.

- Implementado o protótipo da Casa-cogumelo com forma radial, controles e exportação geométrica. Consulte [a ficha](docs/mushroom-house.md).

## Próximos pontos de manutenção

- Revisar capturas WebGL v2, especialmente deformações extremas, costuras e materiais orgânicos; manter a miniatura real e LOD como pendências.

- Revisar visualmente a Casa-cogumelo, registrar miniatura real, avaliar LODs, claraboia e varanda; desenvolver cápsula e colmeia em etapas futuras.

- Validar visualmente o Realistic Low Poly nos quatro presets em WebGL, incluindo repetição, força da textura e troca entre fallback procedural e os mapas de imagem. Incorporar o pacote binário de mapas após revisão.

- Disponibilizar Objetos de cena no catálogo quando o gerador dessa categoria estiver implementado.
- Expandir as verificações de interação em navegadores e telas de toque.
- Medir a frequência e o custo da reconstrução da cena durante o arraste de controles para identificar ajustes de desempenho.

As mudanças entregues estão no [changelog](CHANGELOG.md).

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


## Expansão Casa-cogumelo

Veja [especificação das oito fases](docs/mushroom-decoration.md): portas/janelas, lanternas/chaminés, natureza, props, sockets, ampliações, magia e temas. Acompanhar entrega e validação por fase.

- [ ] Completar as pendências da matriz v3 em [decoração da Casa-cogumelo](docs/mushroom-decoration.md#revisão-v3--primeira-implementação-transversal), com revisão artística e de encaixes antes do merge.

- Ajuste v4 de contorções: limites reduzidos e sorteio conservador. Próxima prioridade: revisão de encaixes, vãos individuais e acabamento PBR, antes de ampliações habitáveis. Consulte [pendências das oito fases](docs/mushroom-decoration.md).

- Casa-cogumelo v5: priorizar asset isolado, revisar janelas/claraboias e anexos, acabamento e encaixes. Composição de cenário fica fora do escopo de desenvolvimento atual.

- Revisar porta articulada e segundo pavimento; desenvolver circulação interna e interiores antes de declarar anexo habitável.

- Revisar visualmente a mansarda, circulação interna e GLB da v6; validar reimportação externa, colisões e máscaras de acabamento antes do aceite final.

- Casa-cogumelo v7: validar acabamento regional e vitrais, revisar encaixes, anexo e circulação. Máscaras contínuas e otimização permanecem pendentes.

- Revisar a circulação e proporções do anexo v8, divisórias e passagem, antes de ampliar o editor de interiores.

- v9: revisar desempenho e níveis de detalhe, reimportação GLB e máscaras contínuas; manter composição de cenário fora do escopo.
