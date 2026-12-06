# PolyCraft Studio

Editor no navegador para gerar casas e edifícios modulares em 3D. Personalize o modelo e exporte em **GLB**, **OBJ**, **JSON** ou **HTML**. O projeto está em **alpha**; a versão atual aparece no cabeçalho. O botão **?** abre o roadmap e o changelog completos.

## Rodar localmente

Use Node.js 20.19 ou superior na série 20, ou Node.js 22.12 ou superior na série 22 em diante. A visualização precisa de um navegador com WebGL.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Use o botão esquerdo para orbitar, Shift ou botão direito para deslocar e a roda para aproximar. Em telas de toque, arraste com um dedo para orbitar e use dois dedos para aproximar ou deslocar. Com o visor em foco, use as setas, Shift com as setas e as teclas + e −.

`npm test` roda as regressões da geração, dos materiais, da validação e dos formatos de exportação. `npm run build` confere os tipos e gera o site estático em `dist/`. `npm run measure:performance` mede a reconstrução dos cinco presets. Use `npm run preview` para verificar esse build pelo navegador. A aplicação carrega Three.js, estilos, fontes e ícones do próprio build.

Para code agents: `npm run agent:bridge` expõe o estúdio por HTTP+SSE em `127.0.0.1:8787` (token opcional via `AGENT_TOKEN`); `npm run agent:mcp` expõe o mesmo registro como MCP stdio. Toda implementação nova deve nascer como comando utilizável por LLMs — ver [AGENTS.md](AGENTS.md).

## Publicação no GitHub Pages

O [workflow de publicação](.github/workflows/pages.yml) executa os testes,
compila o projeto e publica somente `dist/` a cada push na `main`. Também
pode ser executado manualmente na aba Actions. Em Settings → Pages, a fonte
de publicação deve ser GitHub Actions. O Vite mantém caminhos relativos,
compatíveis com a publicação em um subdiretório.

Além do editor, a [prévia da Casa-cogumelo](https://raillen.github.io/polycraft/mushroom-house/) continua publicada em um subdiretório separado. A revisão v9 inclui materiais orgânicos, controles de bend, torção e escala, temas, decoração, níveis de detalhe e GLB compacto. O endereço depende da conclusão do workflow.

## Ajustar um modelo

- Em **Modelos**, abra o menu **Categoria** e escolha um modelo pelas miniaturas. As categorias planejadas aparecem como indisponíveis.
- O topo do visor mostra triângulos, peças e o tamanho aproximado da malha em MB. O valor soma apenas a geometria exportada, sem texturas.
- Em **Modelos → Semente da geração**, copie a semente atual ou aplique um número para repetir uma variação. As últimas sementes ficam salvas no navegador; a receita JSON também registra o valor.
- O **Chalé de Montanha** tem controles próprios em **Arquitetura → Chalé de montanha**: variante alpina, A-frame ou refúgio, suportes do beiral, janela da cumeeira e fundação de pedra. A textura **Pedra** também está disponível para a fachada.
- A **Cafeteria & Restaurante** tem frente comercial com vitrine, toldo e letreiro próprio, além de mesas externas e guarda-sóis em **Arquitetura → Cafeteria & Restaurante**. As mesas preservam o corredor de acesso à porta.
- **Texto de placa é sempre personalizado:** a geração procedural não sorteia palavras. Deixe vazio para não gerar letreiro; o texto digitado em **Arquitetura → Placa personalizada** sobrevive ao sorteio e às seeds.
- O **Celeiro** tem cobertura gambrel, portão com travessas em X, porta do feno e silo anexo. Os controles ficam em **Arquitetura → Celeiro**.
- A **Taverna Fantástica (F08)** reúne três variantes estruturais (**Vila**, **Porto** e **Floresta**), estrutura de enxaimel 3D em madeira (vigas, pilares e mãos francesas no avanço superior), lanternas pendentes quentes, letreiro autoral pendurado e mesas externas que respeitam o corredor da entrada. Os controles ficam em **Estrutura → Taverna fantástica** e no comando `tavern.set`.
- Em **Geometria**, ajuste dimensões, formato da casa e fundação (**Retangular**, **Em L**, **Em T** ou **Em U**), telhado, janelas, porta de entrada e sacadas. Use **Estrutura** para volumes anexos, acessos, fachada e equipamentos da cobertura. Em **Aparência**, escolha revestimentos, paleta, vidro, materiais próprios e terreno.
- Em **Geometria → Janelas → Distribuição das janelas**, escolha **Por fachada** para definir de zero a seis janelas comuns por pavimento na frente, nos fundos e nas laterais. **Vincular laterais** usa a quantidade da esquerda nos dois lados e sincroniza as próximas alterações. Portas e encaixes podem reduzir o total que cabe em cada face.
- Em **Geometria → Janelas → Acessórios por fachada**, escolha um lado e ajuste venezianas, floreiras e luz interna das janelas comuns. **Usar padrão** segue os controles gerais. O controle geral de floreiras vale para a frente. No modo noturno, as janelas com luz no padrão acendem. Uma luz definida como **Desligada** fica apagada também à noite. Floreiras dependem de um peitoril e de espaço livre abaixo da janela.
- Em **Geometria → Sacadas → Por fachada**, marque os lados que recebem sacadas. Quando ativas, as portas acompanham o piso de cada lado. Em casas térreas, a frente pode receber um deck. O terraço recuado segue a configuração do recuo.
- Em **Geometria → Dimensões e planta**, escolha **Retangular**, **Em L**, **Em T** ou **Em U** para sincronizar automaticamente a planta da fundação, as alas da casa (paredes, janelas, frisos e pilares) e o telhado correspondente (incluindo águas inclinadas com rincões ou cobertura plana com platibanda no mesmo formato). Escolher um telhado **Em L**, **Em T** ou **Em U** também ajusta a fundação e o volume da casa.
- Em **Geometria → Porta de entrada**, escolha **Arqueada** ou **Arco ogival** e indique se a porta gira para dentro ou para fora. A parede usa o mesmo perfil que a moldura e a folha.
- Em **Estrutura → Acessos e balanço**, ative a **Escada externa** e escolha o traçado. Em **Geometria → Sacadas**, escolha **Chanfrada** para unir os corrimãos nas quinas.
- A janela **Em arco** tem moldura chanfrada, vidro recuado e travessas radiais. As venezianas acompanham o formato e giram pelas dobradiças ao abrir.
- Ao escolher venezianas **Abertas**, cada folha gira até onde houver espaço. Em uma sacada rasa, por exemplo, o guarda-corpo pode limitar a abertura. **Encaixes e apoios** (no menu de visualização da barra inferior) mostra qual folha foi afetada e o que bloqueou o giro.
- Em telas estreitas, use **Personalizar** para abrir a gaveta lateral da direita. A gaveta deixa uma faixa do visor visível e pode ser fechada pelo botão X, pela área externa ou por Escape. Ao abrir uma seção, o foco passa para o primeiro controle disponível.
- Use **Encaixes e apoios** no menu **👁** da barra inferior. Clique ou toque em um contorno, ou use a lista **Inspecionar encaixe**, para ver as reservas e entender ajustes de janelas, da escada externa e dos acessórios da cobertura.
- Arraste o controle deslizante ou digite um valor no campo ao lado. Pressione **Enter** para aplicar ou **Esc** para voltar ao último valor aplicado.
- Use **Desfazer / Refazer** (`Ctrl+Z` / `Ctrl+Shift+Z`) no topo do visor, o menu **👁** na barra inferior (**Ângulos de câmera**: 3/4, Frente, Lateral, Costas, Topo + **Overlays técnicos**) e o botão **Dia / Noite** (que sincroniza o tema claro/escuro da interface). Use **Aleatório** para sortear dimensões, opções modulares, acabamentos e iluminação dia/noite. O shader selecionado é preservado. Use **Restaurar** no topo do painel para recuperar os parâmetros do modelo em uso.
- Abra **Arquivo** para exportar **GLB 2.0**, **OBJ + MTL**, **receita JSON**, **Viewer 3D HTML** ou **imagem PNG**, importar/salvar projetos completos, validar a cena atual ou abrir o **Diagnóstico GLB / OBJ**.

O **HTML** abre diretamente em um navegador com WebGL, inclusive sem conexão. O arquivo inclui o modelo, o enquadramento, o estilo de renderização e a iluminação do visor. As informações no topo mostram triângulos, peças e a marca PolyCraft Studio. A barra oferece órbita, deslocamento, zoom, reenquadramento e rotação automática.

## Carregar e validar arquivos

O carregamento é local e não envia o arquivo para a internet. O editor aceita:

- **Receita JSON:** parâmetros, shader e seed. A viewport atual é preservada.
- **Projeto JSON:** receita, viewport, câmera e proporção da tela.
- **Receitas antigas:** o formato sem versão é migrado automaticamente.

O arquivo é limitado a 1 MB. Campos, tipos, faixas, enums e estruturas aninhadas são validados antes de substituir a cena. A geometria também é conferida após a geração. Se houver erro, a cena anterior é restaurada. Use **Arquivo → Validar cena** para conferir a sessão atual sem carregar outro arquivo. [Contrato das receitas](docs/receitas-json.md)

Em **Casas e prédios**, abra **Casa Terraço** para explorar o edifício de referência. Ele reúne balanço, vidro de canto, acesso à sacada e pergolado na cobertura. [Como os encaixes funcionam](docs/casa-terraco.md)

## Arquitetura orgânica

Em **Modelos → Arquitetura orgânica**, abra **Casa-cogumelo**. A aba **Geometria** mostra os controles de caule, chapéu, contorções, manchas, lamelas e nível de detalhe. A aba **Arquitetura** reúne portas, janelas, lanternas, chaminé, temas, jardim, anexo e circulação interna.

Os campos retangulares que não se aplicam ficam ocultos apenas para esse modelo. Cores, materiais, terreno e shaders continuam nas abas atuais. O menu **Exportar** mantém GLB, OBJ, JSON e HTML; o GLB orgânico usa materiais PBR e compactação sem perda de faces ou UVs.

Consulte a [ficha da Casa-cogumelo](docs/mushroom-house.md) e a [especificação das oito fases](docs/mushroom-decoration.md) para limites e pendências.

Na mesma categoria, **Casa-colmeia** monta módulos hexagonais **deitados**, com a face hexagonal voltada para a frente e a profundidade para trás, num favo vertical apoiado no solo. A abertura frontal recebe **vidro inteiro** com caixilhos, ripado, brise, jardim ou painel sólido, por célula; um aro de madeira contorna cada abertura. A entrada tem **porta de correr em vidro**, o vidro pode **recuar formando varanda** com extensão de deck e guarda-corpo, e a célula de entrada ganha **escada (reta/espiral) + mezanino**; as células se ligam por placas de junção e passagens. Os controles ficam na aba **Geometria**; o comando `hive.set` expõe as mesmas opções por código. Consulte a [ficha da Casa-colmeia](docs/hive-house.md).

## Shaders

O menu de shaders inclui **Retro PS1**, **Realistic Low Poly**, **Matcap Studio**, **X-Ray / Cutaway**, **Paper / Sketch**, **Pixel / Dither** e **Triplanar PBR**, além do PBR Studio e dos modos estilizados existentes. A auditoria e os planos estão em [Shaders e renderização](docs/shaders.md).

**Retro PS1** (idêntico ao pipeline do PropCraft) renderiza em framebuffer ~240p/256p com `image-rendering: pixelated`, aplica snapping GTE de vértices em clip space (`170×128`), mapeamento UV afim real (texture warping), iluminação Gouraud por vértice, névoa depth-cueing, dithering ordenado 4×4 da especificação PSX-SPX (`[-4..+3]`), quantização 15-bit RGB555 e texturas `64×64` em `NearestFilter`.

**PBR Studio** e **Realistic Low Poly** usam síntese procedural periódica fBM com mapas normais Sobel 3×3 e oclusão de cavidade (AO), mantendo geometria, cores configuráveis, vidro físico e iluminação do estúdio. Em **Aparência → Materiais e texturas próprias**, é possível personalizar cor, rugosidade, metalicidade, escala UV e enviar texturas próprias (Albedo, Normal e Roughness) por superfície, refletidas em tempo real no visor e no GLB exportado.

Os mapas procedurais são gerados na primeira seleção e reutilizados durante a sessão. O desgaste da fachada, da cobertura e dos equipamentos também altera normal e rugosidade nesse modo.

Com **Oclusão ambiente (SSAO)** ativa nos modos PBR compatíveis, o visor usa a sequência linear/HDR **SSAO → ACES → sRGB → FXAA**. O controle **Qualidade** ajusta a resolução e o custo do SSAO em **Desempenho**, **Equilibrada** e **Alta**.

Em **Aparência → Estilo artístico e desgaste**, o **Perfil artístico** altera paleta e acabamento (**Natural**, **Quente**, **Dramático** e **Monocromático**) sem sobrescrever as cores salvas na receita e controla os níveis de desgaste da fachada, portas, janelas e componentes. Via API de agentes, `design.apply` expõe estilos arquitetônicos piloto (`medieval`, `solarpunk`, `atompunk`, `art-nouveau`) e perfis artísticos (`stylized-hq`, `cartoon-cozy`, `studio-clay`, `retro-ps1`), enquanto `materials.manifest` e `export.fidelity` auditam slots PBR, desgaste e perdas explícitas de exportação em GLB, OBJ, HTML e JSON.

O projeto inclui mapas PBR 512 × 512 para as 21 superfícies convencionais e orgânicas em `src/assets/realistic/<material>/`, conforme o [contrato dos assets](src/assets/realistic/README.md). Vite incorpora os mapas no build; o editor baixa o pacote ao abrir o menu de shaders, cria cada conjunto sob demanda e mantém a carga inicial sem os PNGs. Para personalizar um material, substitua os três PNGs mantendo nomes, dimensões e canais. Na ausência de arquivos ou em caso de erro de carga, usa o conjunto procedural. O height é uma referência para derivar a normal, não desloca a geometria.

O OBJ continua exportando somente a geometria. A receita JSON registra o modo selecionado e os overrides de materiais personalizados. O GLB Triplanar usa um bake aproximado por UV dominante, sem o shader injetado. **Arquivo → Capturar imagem PNG** salva um print direto da viewport, e **Arquivo → Diagnóstico GLB / OBJ…** inspeciona triângulos, malhas, UVs, peças soltas, bordas abertas, tamanho real de GLB/OBJ e articulações prontas para animação. A auditoria completa e a cobertura do botão **Aleatório** estão em [Shaders e renderização](docs/shaders.md).

## Opções de arquitetura

| Seção | Opções |
| --- | --- |
| Anexos | Escolha o lado e o tipo do anexo (garagem, edícula, secundário, jardim de inverno ou garagem aberta). Ao selecionar uma garagem, aparecem as opções de portão articulado. |
| Acessos e balanço | Alpendre frontal, escada externa (reta, L, U, helicoidal ou em balanço) e avanço do segundo andar. |
| Fachada | Vãos reais, térreo comercial, arandelas externas, frisos, pilares, ripado, calhas e luzes. |
| Janelas, portas e sacadas | Novos modelos de janelas (folha dupla, guilhotina, industrial), portas (francesa, almofadada, holandesa, industrial) e guarda-corpos (madeira, ornamentado, cabos); condições articuladas (fechado, entreaberto, aberto) para portas, janelas, venezianas (palhetas, almofada, sanfonada), persianas (rolô, horizontal) e portas de sacada, além de molduras superiores e floreiras na sacada. |
| Materiais e texturas | Revestimentos procedurais fBM + Sobel PBR por grupo ou andar, além de upload de texturas próprias (Albedo, Normal, Roughness) e ajustes PBR por slot. |
| Cobertura e terraço | Águas-furtadas em telhados de duas águas, quatro águas e com chanfros. Pergolado no quintal, em cobertura plana ou sobre o anexo. Caixa d’água, torre de elevador e antenas. |
| Placa personalizada | Texto de até 24 caracteres, materiais Neon, Madeira ou Metal e posição na cobertura, fachada ou pendurada. A largura acompanha o texto e respeita os espaços livres. |

O material de um andar específico tem prioridade sobre o material do grupo. As aberturas se ajustam ao espaço disponível na fachada. O botão de reenquadrar a câmera considera os novos volumes.

A fachada detalhada recorta o contorno das janelas e instala o vidro dentro da parede. A opção vem ativa na Casa Terraço e pode ser ativada nos outros modelos.

Em **Arquitetura → Placa personalizada**, ative a placa e escreva o texto. O editor normaliza acentos e maiúsculas, aumenta a placa conforme o texto e reduz ou reposiciona o conjunto quando encontra janelas, portas, sacadas ou equipamentos. Placas penduradas avançam para fora da fachada com suportes próprios.

Em **Aparência → Materiais da fachada → Desgaste da fachada**, escolha **Leve** ou **Marcado** e ajuste intensidade, musgo e semente. Portas, janelas e cobertura/componentes têm níveis próprios e funcionam sem depender da fachada detalhada. O desgaste aparece em paredes, folhas de porta, caixilhos, peitoris, cobertura e equipamentos, sem atingir vidro ou ferragens. As marcas acompanham as aberturas e a base do térreo. O GLB Standard incorpora cores de vértice e mapas PBR de desgaste, incluindo normal, rugosidade e AO.

Ao adicionar um anexo, as janelas respeitam o volume lateral. As colunas do alpendre liberam a passagem da entrada. No térreo comercial, o alpendre assume a função do toldo.

A escada externa tenta mudar o sentido do lance ou o lado da casa quando há interferência. Os patamares, a porta e a abertura do guarda-corpo usam o mesmo encaixe. Em **Geometria → Telhado**, escolha **Com chanfros** para gerar um telhado inclinado com cantos cortados. O ajuste de **Beiral** controla o espaço disponível para os chanfros. [Regras e casos de verificação](docs/geometria-fase-1.md#encaixes-em-três-dimensões)

Quando um anexo ocupa parte da fachada, a sacada busca espaço livre no mesmo lado. **Ver encaixes** explica quando foi preciso mover, estreitar ou omitir o piso.

O giro da porta de entrada, do portão basculante e das venezianas consulta os obstáculos no percurso. A escada usa o patamar para alinhar a soleira e a passagem no guarda-corpo. As folhas das venezianas consultam também as reservas das fachadas vizinhas.

A receita JSON registra as opções de arquitetura, os revestimentos por andar, a distribuição das janelas e sacadas por fachada e a seed da variação. **Aleatório** também pode sortear essas distribuições. A opção **Automática** das janelas calcula as colunas a partir da referência e das dimensões do edifício.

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

- [Especificação arquitetônica modular (R0–R22)](docs/spec/README.md) reúne os 118 documentos técnicos (auditoria, contratos de receita V2, registries, BuildingPlan, catálogo de 60 imóveis, 45 estilos, componentes paramétricos e relatórios de fase em [docs/spec/relatorios/](docs/spec/relatorios/R0-baseline.md)).
- [Pendências ativas](docs/pendencias.md) reúne o backlog acionável, com a próxima construção, materiais, exportação, desempenho e validação.
- [Agent control, API e MCP](docs/agent-api-mcp.md) é o plano da Prioridade 0: comandos para code agent, introspecção geométrica, API pública e MCP (inclui `recipe.migrate`, `recipe.v2.export`, `family.describe`, `design.list`, `design.describe`, `design.apply`, `schema.effective`, `locks.list`, `locks.set`, `building.plan`, `surface.*`, `component.*`, `spatial.*`, `override.*`, `hive.cell.*` e `tavern.set`).
- [Arquitetura por camadas](docs/arquitetura-camadas.md) é o plano da Prioridade 1: núcleo, componentes, famílias, sub-seeds e UI data-driven.
- [Linha de base geométrica](docs/geometria-fase-1.md) registra as correções verificadas, as métricas de referência e a compatibilidade dos presets.
- [AGENTS.md](AGENTS.md) contém as normas de implementação e o catálogo de skills locais.
- [ROADMAP.md](ROADMAP.md) organiza casas, prédios e imóveis por categoria, com checkboxes por ficha para geometria, fachada, materiais, encaixes, receita, LOD e exportação. Também cobre animação, exportação, sprites e interiores.
- [Roadmap de props e ambientes](docs/roadmap-props-ambientes.md) reúne props, vegetação, fauna, terreno, veículos e composições fora do escopo das construções.
- [Arquivo do roadmap anterior](docs/roadmap-arquivo-2026-11-29.md) preserva a versão anterior do documento.
- [CHANGELOG.md](CHANGELOG.md) registra alterações entregues.
- [Contrato das receitas JSON](docs/receitas-json.md) descreve versões, migração, seed e validação.
- [Linha de base de desempenho](docs/performance-baseline.md) registra a medição de reconstrução dos 10 presets (Fase R0).
- [Catálogo de expansão procedural](docs/props/README.md) reúne 138 famílias planejadas de natureza, props, infraestrutura, mobiliário, veículos e ambientes, com prioridades, instruções, diagramas e referências. A lista de acompanhamento está no [roadmap de props e ambientes](docs/roadmap-props-ambientes.md); não representa categorias já disponíveis no editor.

- [Catálogo de expansão arquitetônica](docs/architecture/README.md): 60 fichas propostas de edifícios convencionais, orgânicos, fantásticos e de ficção científica, com controles, motores, materiais, critérios de aceite e referências pesquisadas. Complementa P0–P4; não indica modelos implementados.

- [Ficha da Casa-cogumelo](docs/mushroom-house.md) descreve controles, geometria, materiais, exportação e limites.
- [Especificação das oito fases](docs/mushroom-decoration.md) registra a implementação transversal e as pendências de decoração.

A v9 oferece três níveis de detalhe e compactação GLB sem perda de faces ou UVs. A reimportação é exercitada em uma cena Three.js independente; a validação em outros motores e a revisão visual continuam pendentes.
