# Roadmap

> Backlog acionável e priorizado: [Pendências ativas](docs/pendencias.md).

## Entregue

- Adicionar o botão **?** no cabeçalho para consultar o roadmap e o changelog completos dentro do editor, com abas e navegação por teclado.
- Adicionar semente copiável e aplicável em **Modelos → Semente da geração**, com histórico das últimas seis seeds no navegador e reconstrução determinística da variação.
- Exibir a versão alpha no cabeçalho. A versão atual é `0.2.0-alpha.3`.
- Centralizar o backlog acionável em [Pendências ativas](docs/pendencias.md), apontado pelo README e por este roadmap.
- Separar o protótipo HTML em módulos TypeScript para estado, geração, renderização, controles e exportação.
- Empacotar bibliotecas, fontes, estilos e ícones localmente com Vite.
- Documentar a estrutura e as normas de implementação. Incluir no projeto as skills instaladas que se aplicam à manutenção.
- Acompanhar a compatibilidade dos quatro presets com regressões de geometria e receita.
- Organizar a edição em abas e reunir os modelos em um catálogo com seletor de categorias.
- Adicionar a aba Arquitetura com anexos, balanços, comércio, revestimentos por andar, aberturas, coberturas e acessos externos.
- Integrar o laboratório Casa-cogumelo v9 ao catálogo e às abas atuais, com controles orgânicos, materiais PBR, receita própria e GLB compacto.
- Registrar a linha de base visual e corrigir arcos, panorâmicas, apoios solares, conflito de chaminé com jardim e acesso a sacadas. Consulte a [validação geométrica](docs/geometria-fase-1.md).
- Validar as regras de encaixe em um edifício de referência editável. A [Casa Terraço](docs/casa-terraco.md) combina aberturas na fachada e acessórios na cobertura.
- Validar na [Casa Terraço](docs/casa-terraco.md) paredes com recortes e revestimento contínuo, diagnóstico da janela saliente e reimportação do GLB.
- Estender os vãos a janelas retangulares, panorâmicas, arqueadas e redondas. Permitir ativar a fachada detalhada nos outros modelos.
- Reservar espaço para equipamentos da cobertura, incluindo torre, caixa d’água, antena independente e águas-furtadas.
- Reservar o volume lateral do anexo e as extremidades do terraço. Adaptar as colunas do alpendre à entrada e compartilhar a cobertura com a vitrine.
- Comparar os encaixes acumulados com a geometria histórica. Registrar a malha completa e as peças preservadas dos quatro modelos. Consulte a [linha de base](docs/geometria-fase-1.md).
- Mostrar no visor vãos planejados, reservas da fachada e da cobertura e a posição rejeitada da janela saliente.
- Selecionar contornos por ponteiro ou teclado, identificar a origem das reservas e explicar os bloqueios da janela saliente.
- Adicionar desgaste opcional às faces externas da fachada detalhada, com marcas sob os peitoris e junto à base do térreo. Incorporar o acabamento à textura do GLB.
- Registrar uma linha de base para o custo de reconstrução ao mudar a largura da [Casa Terraço](docs/casa-terraco.md#linha-de-base-de-reconstrução).
- Considerar a altura e a profundidade das reservas na fachada detalhada. Mostrar os obstáculos que deslocaram, estreitaram ou impediram janelas e acessórios.
- Planejar a escada reta por volumes, patamares e sentido do lance. Usar o mesmo encaixe na porta, na sacada e no guarda-corpo do terraço recuado.
- Gerar telhados de contorno convexo com chanfros, molduras contínuas com bisel e apoios que consultam a superfície da cobertura. [Regras e verificação geométrica](docs/geometria-fase-1.md#encaixes-em-três-dimensões)
- Cobrir as opções do modelo, da arquitetura e da aparência no sorteio, com regras para combinações aplicáveis. O shader selecionado é preservado.
- Reorganizar a personalização, abrir seções com foco no primeiro controle e oferecer uma gaveta sobre o visor em telas estreitas.
- Reunir os formatos em um menu e gerar uma apresentação HTML que funcione offline com a câmera, os materiais e as estatísticas da cena.
- Permitir definir a quantidade de janelas por fachada e vincular as laterais. Redistribuir as janelas pelos trechos livres e registrar a configuração no sorteio e nas exportações.
- Organizar os controles de arquitetura em cartões com ícones e corrigir o corte dos campos em painéis estreitos.
- Configurar venezianas, floreiras e luz interna das janelas comuns por fachada, com opção de herdar os controles gerais e participação no sorteio.
- Refinar a janela em arco com vidro recuado e travessas radiais. Gerar venezianas a partir do perfil de cada janela e reservar espaço para as folhas abertas.
- Recortar frisos, estrados de terraço e a borda da fundação em torno dos interiores expostos. Separar o piso de acabamento das superfícies estruturais na mesma altura.
- Selecionar as fachadas que recebem sacadas, incluindo a lateral esquerda e os fundos. Usar o mesmo piso para planejar portas, retornos do guarda-corpo e conexão com a escada. Explicar em **Ver encaixes** os ajustes causados por anexos.
- Verificar o percurso de cada folha de veneziana com volumes orientados. Compartilhar as medidas e os trechos dos guarda-corpos entre a geração e o cálculo de colisão. Mostrar o giro bloqueado e o ângulo aplicado no visor.
- Concluir os encaixes previstos para os componentes do catálogo atual. Verificar o giro de portas, portões e venezianas, cruzar reservas entre fachadas e compartilhar os volumes de escadas com os acessos, guarda-corpos e portões. Usar uma grade espacial nas fachadas com mais reservas.
- Gerar telhados côncavos em L, T e U com rincões, perfis de porta em arco e ogiva e corrimãos com quinas chanfradas. Incluir escadas em L, U, helicoidais e com degraus em balanço.
- Adicionar o modo Realistic Low Poly com mapas PBR procedurais, carregamento opcional de imagens e integração com o desgaste da fachada.
- Ampliar o desgaste para paredes, portas, caixilhos e peitoris, com intensidade, musgo e semente configuráveis.
- Versionar receitas e projetos JSON, persistir seeds e validar arquivos e geometria antes de substituir a cena.
- Adicionar carregamento local de receitas e projetos, com migração do formato legado.
- Medir a reconstrução dos cinco presets com uma linha de base reproduzível.
- Abrir a personalização mobile em uma gaveta lateral que preserva parte da viewport.
- Configurar a publicação do build da main no GitHub Pages por GitHub Actions.
- Documentar a auditoria dos shaders e concluir os planos P0, P1 e P2, registrando a cobertura do sorteio.
- Adicionar o pipeline linear/HDR com SSAO, ACES, saída sRGB e FXAA, além de três perfis de qualidade.
- Ampliar o PBR para onze superfícies, incluir desgaste com normal, ORM e AO em cobertura e equipamentos e oferecer quatro perfis artísticos.
- Exportar o Triplanar para GLB por um bake aproximado de UV dominante, preservando materiais Standard, cores e mapas PBR.
- Adicionar placa personalizada com texto adaptativo, materiais Neon, Madeira e Metal, posição em cobertura, fachada ou pendurada e reservas de colisão.
- Incorporar os 63 mapas PBR binários das 21 superfícies convencionais e orgânicas, mantendo o fallback procedural e o carregamento por conjunto completo.

## O que falta na pesquisa técnica

| Frente | Pendente |
| --- | --- |
| Fundação e validação | Medir a fluidez durante o arraste e ampliar a linha de base para outros navegadores e telas de toque. Planejar a atualização do Three.js. |
| Materiais | Revisar visualmente os mapas binários nos presets e expor uma escala de textura comum aos modos. |
| Renderização e exportação | Adicionar HDRI, sombras de contato, captura PNG e conversão dos demais shaders personalizados em texturas exportáveis. O bake Triplanar atual é aproximado. |
| Desempenho e catálogo | Implementar invalidação incremental, uso de workers quando medido, instâncias, níveis de detalhe, objetos de cena e um modo experimental de renderização com path tracing. |

## Pacote de expansão planejado

As famílias do pacote entram no catálogo em ondas. Cada modelo deve reutilizar encaixes, materiais e regras de colocação. As combinações devem respeitar as áreas livres e manter a variação reproduzível quando a receita usar uma semente.

| Família | O que falta no pacote |
| --- | --- |
| Energia solar | Campo para informar a quantidade de placas e modo aleatório. A quantidade pedida serve de alvo. O gerador ajusta a quantidade instalada à área disponível, à inclinação e às colisões com outros objetos. Mostrar os totais pedido e instalado. |
| Piscinas de terraço | Modelos retangulares, redondos, ovais e compactos, incluindo piscinas elevadas e embutidas. Prever bordas, entrada, faixa de circulação e espaço livre junto a parapeitos, acessos e outros equipamentos. |
| Persianas e venezianas do pacote | Persianas de rolo, horizontais e verticais. Venezianas de correr e dobráveis. Reutilizar perfis de esquadria e testar os volumes de movimento das novas famílias. |
| Reservatórios | Caixas d’água cilíndricas com tampa baixa ou cônica, poligonais, horizontais, retangulares e elevadas sobre cavalete. Variar capacidade visual, materiais e formas de apoio. |
| Acessórios e sacadas | Chaminés de tijolo, metálicas, duplas ou com chapéus intercambiáveis, vasos e jardineiras de sacada, pérgolas, toldos, luminárias, bancos, espreguiçadeiras, painéis de privacidade, grades, floreiras suspensas, varais, antenas, letreiros e coletores de chuva. Sacadas retas, de canto, em balanço, semicirculares e varandas corridas com guarda-corpos modulares. |
| Estilos de casa | Vitoriana, barracão improvisado, casa de praia, casa ribeirinha suspensa sobre a água, castelo e casa futurista. Explorar também chalé alpino, sobrado colonial, casa mediterrânea, casa com pátio, galpão industrial adaptado e casa brutalista. Definir regras de volumes, telhados, vãos e materiais para cada estilo. |

| Onda | Conteúdo para iterar entre versões |
| --- | --- |
| Componentes reutilizáveis | Criar kits de molduras, apoios, grades, perfis, revestimentos e peças de acabamento. Definir superfícies de colocação, conectores, folgas e combinações compatíveis. |
| Fachadas e terraços | Combinar acessórios, reservatórios, sacadas, proteções solares, placas e piscinas com reservas compartilhadas. Incluir cenas estreitas, terraços em L e coberturas com vários usos. |
| Tipologias e catálogo | Lançar estilos em grupos pequenos com presets editáveis, variações com semente, miniaturas e cenas de referência. Expandir o mesmo catálogo para props avulsos, com verificação de geometria, materiais e exportação. |

As mudanças entregues estão no [changelog](CHANGELOG.md). O [HTML da pesquisa](docs/polycraft_pesquisa_tecnica.html#secao-17) descreve o plano original.

## Animação, exportação e interiores (planejado)

**Estado: propostas para análise.** Nada nesta seção está implementado. Cada frente precisa de contrato de dados, protótipo, critérios de aceite, testes e uma decisão sobre o que entra no editor antes de virar entrega.

| Frente | Escopo inicial | Dependências | Primeiro marco |
| --- | --- | --- | --- |
| Animação de componentes | Portas, portões, janelas, venezianas, persianas e tampas com clipes nomeados. | Pivôs, hierarquia, colisão e pipeline de exportação. | Porta e veneziana abrindo no visor, no GLB e em Three.js. |
| Exportação game-ready | GLB com LODs, colisão, pivôs, escala, materiais e animações para engines. | LODs, atlas, materiais por elemento e animação. | Pacote importado e validado em pelo menos uma engine externa. |
| Exportação Three.js | GLB + módulo TypeScript + loader, materiais, LODs e clipes. | Formato game-ready e materiais. | Exemplo que carrega o pacote, troca material e toca animação. |
| Estúdio de sprites | Vistas isométrica, top-down, side-scroll, frontal e 8 direções. | Câmera ortográfica, atlas e metadados de frames. | Sprite sheet + JSON com pivô e frames consistentes. |
| Materiais por elemento | Sobrescrever material de parede, piso, porta, janela, telhado e mobiliário. | Slots de material, persistência e mapeamento GLB. | Porta com material próprio, salvo na receita e exportado. |
| Personalização de interiores | Paredes internas, cômodos, móveis, eletrônicos, cores e pisos por cômodo. | Materiais por elemento, catálogo de props e iluminação. | Dois cômodos com acabamentos distintos, móveis e exportação. |

### Animação de componentes

- Cobrir portas, portões, janelas, venezianas, persianas, gavetas e tampas.
- Modelo de dados com pivô, eixo, limites, estados, clipes nomeados, velocidade, loop e colisão durante o movimento.
- No editor: prévia aberto/fechado, reprodução, pausa e escolha do clipe a exportar.
- Decidir entre animação procedural por parâmetros e keyframes autorados; definir se a animação existe só na exportação ou também no visor.
- Aceite inicial: uma porta e uma veneziana com clipes `open` e `close` reproduzidos no visor, no GLB e em Three.js.

### Exportação game-ready

- Alvo inicial em GLB; FBX ou outro formato apenas se uma engine exigir.
- Incluir LODs, colisão, pivôs, escala em metros, eixos, nomes estáveis, meshes separadas por material, atlas, animações e materiais sem shaders personalizados.
- Decidir engines-alvo, tipo de colisão (caixa ou convexa), compressão de textura, orçamento de triângulos e política de LODs.
- Aceite inicial: GLB com LOD0/LOD1, colisão, pivôs e animações, importado e conferido em pelo menos uma engine externa.

### Exportação Three.js

- Pacote com GLB, módulo TypeScript, loader, configuração de materiais e luz, LODs e clipes.
- API sugerida: `createBuilding({ url, animations, lod })`, com tipos e exemplo executável.
- Decidir entre módulo vanilla, wrapper para framework, distribuição por npm ou CDN, texturas embutidas e ambiente padrão.
- Aceite inicial: página de exemplo carrega o pacote, troca o material de um elemento e reproduz uma animação.

### Estúdio de sprites

- Vistas isométrica, top-down, side-scroll, frontal/traseira e oito direções.
- Saída em PNG transparente, sprite sheet com JSON de pivô, frame e duração, frames de animação e opção pixel-perfect.
- Decidir câmera ortográfica ou perspectiva, contorno, iluminação fixa, resolução, anti-aliasing e convenção de nomes.
- Aceite inicial: um modelo exportado em quatro vistas e quatro direções, com atlas e metadados consistentes.

### Materiais por elemento

- Slots para parede, piso, porta, janela, veneziana, persiana, telhado, estrutura e mobiliário.
- Herança global → cômodo → elemento, com reset, persistência na receita e mapas PBR por slot.
- Decidir a taxonomia dos slots, texturas compartilhadas, limite de materiais no GLB e controles da interface.
- Aceite inicial: trocar o material de uma porta sem afetar as demais, persistir e exportar corretamente.

### Personalização de interiores

- Planta com paredes internas, divisões de cômodos, portas, vãos e detecção de ambientes.
- Catálogo de móveis, eletrônicos, luminárias e decoração, reutilizando as famílias P0–P4.
- Acabamentos por cômodo: cor de parede, piso, azulejo, rodapé e teto.
- Decidir entre editor 2D de planta e edição 3D direta; definir dados por cômodo, colisão, navegação, visibilidade, LOD e se o interior será exportado separado ou combinado.
- Dependências: materiais por elemento, catálogo de props, paredes internas e iluminação.
- Aceite inicial: dois cômodos com cores e pisos diferentes, móveis e eletrônicos, salvos na receita e exportados.

### Ordem sugerida de análise

1. Materiais por elemento, porque sustentam interiores e a exportação.
2. Animação de componentes.
3. Exportação game-ready.
4. Exportação Three.js.
5. Estúdio de sprites.
6. Personalização de interiores.

A ordem é uma hipótese de planejamento, não um cronograma. As frentes de animação e exportação podem avançar em paralelo depois do contrato de materiais.

### Pontos de atenção

- Contagem de materiais e draw calls ao permitir sobrescritas por elemento e por cômodo.
- Pivôs, hierarquia e colisão precisam ser definidos antes de animar e exportar.
- Interiores aumentam a complexidade de geometria, oclusão, navegação e LOD.
- Atlas e compressão de textura precisam caber no orçamento de cada engine.
- O mesmo pacote deve manter aparência e escala entre editor, GLB, Three.js e sprites.

## Próximos pontos de manutenção

O backlog acionável, com prioridades e links para as fichas, fica em [Pendências ativas](docs/pendencias.md). As frentes de pesquisa e o pacote de expansão continuam nas seções abaixo.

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

- [x] Integrar a v9 ao editor, com categoria própria, controles orgânicos, materiais PBR e GLB compacto.
- [ ] Revisar desempenho real, máscaras PBR contínuas, colisões e compatibilidade GLB em outros motores.
- [ ] Revisar circulação, divisórias, anexo habitável e encaixes universais.
- [ ] Registrar miniatura real e manter a composição de cenário fora do escopo do gerador.

## Expansão arquitetônica (planejada)

O [catálogo arquitetônico](docs/architecture/README.md) documenta 60 arquétipos (30 convencionais e 30 experimentais), com sobreposição parcial ao catálogo P0–P4. Não somar os números como famílias únicas. A ordem é proposta, não cronograma.

- [ ] A0: reconciliar Casa Terraço, encaixes, GLB e vegetação das branches existentes com a main e Realistic Low Poly.
- [ ] A1: chalé, cafeteria, celeiro e taverna; validar reutilização do gerador atual.
- [ ] A2: mansão, casa medieval, galpão e arranha-céu; layout e LOD modular.
- [ ] A3: casa-cogumelo, casa-colmeia e cápsula futurista; validar motores de forma e conectores.
- [ ] A4: casa enterrada, concha, biodomo e base marciana; validar cascas e terreno.
- [ ] A5: catedral, castelo flutuante, base submarina e estação orbital; validar composição complexa.

As demais famílias seguem as fichas [convencionais](docs/architecture/CONVENCIONAL.md) e [experimentais](docs/architecture/EXPERIMENTAL.md). A [fundação](docs/architecture/FUNDACAO.md) define qualidade, compatibilidade e exportação; [referências](docs/architecture/REFERENCIAS.md) orientam arte sem copiar assets. Nenhum novo gerador nesta entrega documental.
