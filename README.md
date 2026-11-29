# PolyCraft Studio

Editor no navegador para gerar casas e edifícios modulares em 3D. Personalize o modelo e exporte em **GLB**, **OBJ**, **JSON** ou **HTML**.

## Rodar localmente

Use Node.js 20.19 ou superior na série 20, ou Node.js 22.12 ou superior na série 22 em diante. A visualização precisa de um navegador com WebGL.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Use o botão esquerdo para orbitar, Shift ou botão direito para deslocar e a roda para aproximar. Em telas de toque, arraste com um dedo para orbitar e use dois dedos para aproximar ou deslocar. Com o visor em foco, use as setas, Shift com as setas e as teclas + e −.

`npm test` roda as regressões da geração e dos formatos de exportação. `npm run build` confere os tipos e gera o site estático em `dist/`. Use `npm run preview` para verificar esse build pelo navegador. A aplicação carrega Three.js, estilos, fontes e ícones do próprio build.

## Publicação no GitHub Pages

O [workflow de publicação](.github/workflows/pages.yml) executa os testes,
compila o projeto e publica somente `dist/` a cada push na `main`. Também
pode ser executado manualmente na aba Actions. Em Settings → Pages, a fonte
de publicação deve ser GitHub Actions. O Vite mantém caminhos relativos,
compatíveis com a publicação em um subdiretório.

A [prévia experimental da Casa-cogumelo](https://raillen.github.io/polycraft/mushroom-house/) é publicada em um subdiretório separado, a partir de uma revisão fixa do protótipo. A revisão v4 traz materiais orgânicos, controles de bend, torção e escala, temas e decoração. O editor principal permanece compilado da main. O endereço depende da conclusão do workflow.

## Ajustar um modelo

- Em **Modelos**, abra o menu **Categoria** e escolha um modelo pelas miniaturas. As categorias planejadas aparecem como indisponíveis.
- Em **Geometria**, ajuste dimensões, telhado, janelas, porta de entrada e sacadas. Use **Arquitetura** para volumes anexos, acessos, fachada e equipamentos da cobertura. Em **Aparência**, escolha revestimentos, paleta, vidro e terreno.
- Em **Geometria → Janelas → Distribuição das janelas**, escolha **Por fachada** para definir de zero a seis janelas comuns por pavimento na frente, nos fundos e nas laterais. **Vincular laterais** usa a quantidade da esquerda nos dois lados e sincroniza as próximas alterações. Portas e encaixes podem reduzir o total que cabe em cada face.
- Em **Geometria → Janelas → Acessórios por fachada**, escolha um lado e ajuste venezianas, floreiras e luz interna das janelas comuns. **Usar padrão** segue os controles gerais. O controle geral de floreiras vale para a frente. No modo noturno, as janelas com luz no padrão acendem. Uma luz definida como **Desligada** fica apagada também à noite. Floreiras dependem de um peitoril e de espaço livre abaixo da janela.
- Em **Geometria → Sacadas → Por fachada**, marque os lados que recebem sacadas. Quando ativas, as portas acompanham o piso de cada lado. Em casas térreas, a frente pode receber um deck. O terraço recuado segue a configuração do recuo.
- Em **Geometria → Telhado**, escolha **Em L**, **Em T** ou **Em U** para gerar águas inclinadas com rincões. A laje inferior cobre o volume retangular na parte recuada.
- Em **Geometria → Porta de entrada**, escolha **Arqueada** ou **Arco ogival** e indique se a porta gira para dentro ou para fora. A parede usa o mesmo perfil que a moldura e a folha.
- Em **Arquitetura → Acessos e balanço**, ative a **Escada externa** e escolha o traçado. Em **Geometria → Sacadas**, escolha **Chanfrada** para unir os corrimãos nas quinas.
- A janela **Em arco** tem moldura chanfrada, vidro recuado e travessas radiais. As venezianas acompanham o formato e giram pelas dobradiças ao abrir.
- Ao escolher venezianas **Abertas**, cada folha gira até onde houver espaço. Em uma sacada rasa, por exemplo, o guarda-corpo pode limitar a abertura. **Ver encaixes** mostra qual folha foi afetada e o que bloqueou o giro.
- Em telas estreitas, use **Personalizar** para abrir a gaveta sobre o visor. Ao abrir uma seção, o foco passa para o primeiro controle disponível.
- Use **Ver encaixes** na barra do visor. Clique ou toque em um contorno, ou use a lista **Inspecionar encaixe**, para ver as reservas e entender ajustes de janelas, da escada externa e dos acessórios da cobertura.
- Arraste o controle deslizante ou digite um valor no campo ao lado. Pressione **Enter** para aplicar ou **Esc** para voltar ao último valor aplicado.
- Use **Aleatório** para sortear dimensões, opções modulares, acabamentos, iluminação e estilo de renderização. Use **Restaurar** para recuperar os parâmetros do modelo em uso.
- Abra **Exportar** para escolher **GLB** com materiais Standard e texturas, **OBJ** para a malha, **JSON** para a receita ou **HTML** para apresentar a cena 3D.

O **HTML** abre diretamente em um navegador com WebGL, inclusive sem conexão. O arquivo inclui o modelo, o enquadramento, o estilo de renderização e a iluminação do visor. As informações no topo mostram triângulos, peças e a marca PolyCraft Studio. A barra oferece órbita, deslocamento, zoom, reenquadramento e rotação automática.

Em **Casas e prédios**, abra **Casa Terraço** para explorar o edifício de referência. Ele reúne balanço, vidro de canto, acesso à sacada e pergolado na cobertura. [Como os encaixes funcionam](docs/casa-terraco.md)

## Shaders

O menu de shaders inclui **Realistic Low Poly**, uma alternativa ao PBR Studio com
base color, normal tangente OpenGL (+Y), ambient occlusion, roughness e metalness
nas oito superfícies existentes. Mantém a geometria, as cores configuráveis, o
vidro físico e a iluminação do estúdio. O PBR Studio continua como padrão.
Os mapas procedurais são gerados na primeira seleção e reutilizados durante a sessão. O desgaste da fachada também é incorporado aos mapas PBR nesse modo.

Para usar mapas de imagem, coloque os arquivos em `src/assets/realistic/<material>/`
conforme o [contrato dos assets](src/assets/realistic/README.md). Vite incorpora
os mapas no build e o editor troca cada conjunto completo após seu carregamento.
Na ausência de arquivos ou em caso de erro de carga, usa o conjunto procedural.
O height é uma referência para derivar a normal, não desloca a geometria.

O OBJ continua exportando somente a geometria; a receita JSON registra o modo
selecionado, sem incorporar mapas de textura.

## Opções de arquitetura

| Seção | Opções |
| --- | --- |
| Anexos | Escolha o lado e o tipo do anexo. Ao selecionar uma garagem, aparecem as opções de portão. |
| Acessos e balanço | Alpendre frontal, escada externa e avanço do segundo andar. |
| Fachada | Vãos reais, térreo comercial, frisos, pilares, ripado, calhas e luzes. |
| Janelas e sacadas | Janelas salientes e de canto, venezianas e portas de correr para sacadas. |
| Materiais da fachada | Escolha revestimentos para o térreo, os andares superiores ou um andar específico. |
| Cobertura e terraço | Águas-furtadas em telhados de duas águas, quatro águas e com chanfros. Pergolado no quintal, em cobertura plana ou sobre o anexo. Caixa d’água, torre de elevador, antenas e letreiro de neon. |

O material de um andar específico tem prioridade sobre o material do grupo. As aberturas se ajustam ao espaço disponível na fachada. O botão de reenquadrar a câmera considera os novos volumes.

A fachada detalhada recorta o contorno das janelas e instala o vidro dentro da parede. A opção vem ativa na Casa Terraço e pode ser ativada nos outros modelos.

Em **Aparência → Materiais da fachada → Desgaste da fachada**, escolha **Leve** ou **Marcado** para adicionar marcas abaixo das janelas e junto à base do térreo. As marcas acompanham as aberturas que couberem no modelo e vão incorporadas na textura do GLB.

Ao adicionar um anexo, as janelas respeitam o volume lateral. As colunas do alpendre liberam a passagem da entrada. No térreo comercial, o alpendre assume a função do toldo.

A escada externa tenta mudar o sentido do lance ou o lado da casa quando há interferência. Os patamares, a porta e a abertura do guarda-corpo usam o mesmo encaixe. Em **Geometria → Telhado**, escolha **Com chanfros** para gerar um telhado inclinado com cantos cortados. O ajuste de **Beiral** controla o espaço disponível para os chanfros. [Regras e casos de verificação](docs/geometria-fase-1.md#encaixes-em-três-dimensões)

Quando um anexo ocupa parte da fachada, a sacada busca espaço livre no mesmo lado. **Ver encaixes** explica quando foi preciso mover, estreitar ou omitir o piso.

O giro da porta de entrada, do portão basculante e das venezianas consulta os obstáculos no percurso. A escada usa o patamar para alinhar a soleira e a passagem no guarda-corpo. As folhas das venezianas consultam também as reservas das fachadas vizinhas.

A receita JSON registra as opções de arquitetura, os revestimentos por andar e a distribuição das janelas e sacadas por fachada. **Aleatório** também pode sortear essas distribuições. A opção **Automática** das janelas calcula as colunas a partir da referência e das dimensões do edifício.

## Onde alterar

| Área | Caminho |
| --- | --- |
| Marcação e estilos | [index.html](index.html), [src/styles.css](src/styles.css), [estilos do painel](src/ui/inspector.css) |
| Estado, parâmetros, presets e variações | [src/model](src/model/) |
| Geometria e montagem procedural | [src/building](src/building/) |
| Cena, câmera, materiais e shaders | [src/rendering](src/rendering/) |
| Controles, exportação e downloads | [src/ui](src/ui/), [src/export](src/export/) |

[src/main.ts](src/main.ts) conecta as partes e mantém o estado da sessão. Uma alteração na interface produz novos parâmetros ou ajustes. A cena gera a malha a partir desses dados. O exportador usa a malha ativa ou os parâmetros da sessão.

O núcleo em [src/model](src/model/) independe do navegador e do Three.js. A geração em [src/building](src/building/) depende dos parâmetros e das primitivas do Three.js. Ela recebe a criação de materiais como entrada. O DOM fica nos controles, na inicialização da cena, nas texturas de Canvas e na entrega de downloads.

As categorias, os nomes e os modelos disponíveis são definidos no [catálogo](src/model/catalog.ts). Use `planned` enquanto a categoria estiver em desenvolvimento. Ao disponibilizá-la, use `available` e informe seus modelos. As miniaturas mostram a geometria renderizada em WebGL e ficam em [src/assets/presets](src/assets/presets/).

## Documentação

- [Linha de base geométrica](docs/geometria-fase-1.md) registra as correções verificadas, as métricas de referência e a compatibilidade dos presets.
- [AGENTS.md](AGENTS.md) contém as normas de implementação e o catálogo de skills locais.
- [ROADMAP.md](ROADMAP.md) registra o que falta na pesquisa técnica e o pacote de expansão planejado para componentes, terraços e estilos de casa.
- [CHANGELOG.md](CHANGELOG.md) registra alterações entregues.
- [Catálogo de expansão procedural](docs/props/README.md) reúne 138 famílias planejadas de natureza, props, infraestrutura, mobiliário, veículos e ambientes, com prioridades, instruções, diagramas e referências. A lista de acompanhamento está no roadmap; não representa categorias já disponíveis no editor.

- [Catálogo de expansão arquitetônica](docs/architecture/README.md): 60 fichas propostas de edifícios convencionais, orgânicos, fantásticos e de ficção científica, com controles, motores, materiais, critérios de aceite e referências pesquisadas. Complementa P0–P4; não indica modelos implementados.

O [laboratório Casa-cogumelo v9](https://raillen.github.io/polycraft/mushroom-house/) inclui a primeira passagem pelas oito fases de decoração; consulte a [especificação e matriz de pendências](https://github.com/raillen/polycraft/blob/feature/mushroom-house/docs/mushroom-decoration.md). A versão estável permanece separada.

A prévia v4 reduz as contorções e preserva dimensões manuais, com sorteio mais conservador e botão Zerar contorções.

A prévia v5 prioriza o asset isolado e inclui paletas, materiais procedurais, vãos editáveis, claraboia, anexos e segundo pavimento opcional. O cenário é opcional. Consulte a documentação experimental para limitações.

A v6 inclui exportação GLB PBR, mansarda, escada interna e pátina por vértice. A construção continua em revisão experimental.

A v7 acrescenta vitrais geométricos, ferragens configuráveis e materiais PBR regionais de musgo/desgaste. O laboratório continua separado da versão estável.

A prévia v8 acrescenta anexo oco, passagem com ponte e divisórias internas opcionais. Consulte as limitações e critérios de revisão na documentação experimental.

A prévia v9 oferece três níveis de detalhe e compactação sem perda de faces no GLB; a validação de reimportação é exercitada pelo workflow experimental.

## Especificações da expansão arquitetônica

- [Catálogo detalhado de imóveis planejados](docs/architecture/ESPECIFICACAO.md): 59 famílias inéditas e dois kits arquitetônicos complementares; [contrato de edição, materiais, encaixes e exportação](docs/architecture/CONTRATO.md). A Casa-cogumelo mantém a ficha experimental própria. O escopo é asset arquitetônico isolado, não composição de cenários.
