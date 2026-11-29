# PolyCraft Studio

Editor no navegador para gerar casas e edifícios modulares em 3D. Escolha um modelo, ajuste as dimensões e exporte a malha em **OBJ** ou a receita em **JSON**.

## Rodar localmente

Use Node.js 20.19 ou superior na série 20, ou Node.js 22.12 ou superior na série 22 em diante. A visualização precisa de um navegador com WebGL.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Use o botão esquerdo para orbitar, Shift ou botão direito para deslocar e a roda para aproximar. Em telas de toque, arraste com um dedo para orbitar e use dois dedos para aproximar ou deslocar.

`npm test` roda as regressões da geração e dos formatos de exportação. `npm run build` confere os tipos e gera o site estático em `dist/`. Use `npm run preview` para verificar esse build pelo navegador. A aplicação carrega Three.js, estilos, fontes e ícones do próprio build.

## Publicação no GitHub Pages

O [workflow de publicação](.github/workflows/pages.yml) executa os testes,
compila o projeto e publica somente `dist/` a cada push na `main`. Também
pode ser executado manualmente na aba Actions. Em Settings → Pages, a fonte
de publicação deve ser GitHub Actions. O Vite mantém caminhos relativos,
compatíveis com a publicação em um subdiretório.

## Ajustar um modelo

- Em **Modelos**, abra o menu **Categoria** e escolha um modelo pelas miniaturas. As categorias planejadas aparecem como indisponíveis.
- Em **Geometria**, ajuste estrutura, telhado, janelas e sacadas. Em **Arquitetura**, adicione volumes, acessos e detalhes de fachada e cobertura. Em **Aparência**, ajuste materiais, cores e terreno.
- Arraste o controle deslizante ou digite um valor no campo ao lado. Pressione **Enter** para aplicar ou **Esc** para voltar ao último valor aplicado.
- Use **Restaurar** para recuperar os parâmetros do modelo em uso. Salve os parâmetros em **Receita JSON** ou use **Exportar .OBJ** para baixar a malha.

## Arquitetura orgânica

O refinamento v2 inclui seis superfícies orgânicas PBR, quatro perfis de chapéu, escala independente, bend, torção e controles de manchas/lamelas.

[Prévia interativa da Casa-cogumelo](https://raillen.github.io/polycraft/mushroom-house/) (build experimental separado).

A [Casa-cogumelo](docs/mushroom-house.md) tem gerador radial próprio, quatro perfis de cobertura, vãos arqueados, jardim e controles exclusivos. A receita registra os parâmetros orgânicos; os quatro presets originais continuam preservados. Consulte o documento para limites e validação.

## Shaders

O menu de shaders inclui **Realistic Low Poly**, uma alternativa ao PBR Studio com
base color, normal tangente OpenGL (+Y), ambient occlusion, roughness e metalness
nas oito superfícies existentes. Mantém a geometria, as cores configuráveis, o
vidro físico e a iluminação do estúdio. O PBR Studio continua como padrão.
Os mapas procedurais são gerados na primeira seleção e reutilizados durante a sessão.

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
| Volumes e acessos | Anexo lateral como garagem, edícula ou volume secundário. A garagem aceita portão ripado, basculante ou vão aberto. Inclui terraço, balanço do segundo andar, alpendre e escada metálica. |
| Fachada e materiais | Térreo comercial com vitrines, toldo listrado e letreiro. Escolha materiais para o térreo, os andares superiores ou um andar específico. |
| Aberturas avançadas | Janelas salientes e de canto, venezianas externas abertas ou fechadas e portas de correr para sacadas. |
| Cobertura e terraço | Águas-furtadas em telhados de duas ou quatro águas. Pergolado no quintal, em cobertura plana ou sobre o anexo. Caixa d’água, torre de elevador, antenas e letreiro de neon. |

O material de um andar específico tem prioridade sobre o material do grupo. As aberturas se ajustam ao espaço disponível na fachada. O botão de reenquadrar a câmera considera os novos volumes.

A receita JSON registra as opções de arquitetura configuradas, incluindo os revestimentos por andar. O OBJ exporta a geometria das novas peças e dos vãos.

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

As categorias, os nomes e os modelos disponíveis são definidos no [catálogo](src/model/catalog.ts). Use `planned` enquanto a categoria estiver em desenvolvimento. Ao disponibilizá-la, use `available` e informe seus modelos. As miniaturas são capturas do editor. Os arquivos ficam em [src/assets/presets](src/assets/presets/).

## Documentação

- [AGENTS.md](AGENTS.md) contém as normas de implementação e o catálogo de skills locais.
- [ROADMAP.md](ROADMAP.md) registra o estado da refatoração e os próximos pontos de manutenção.
- [CHANGELOG.md](CHANGELOG.md) registra alterações entregues.
- [Catálogo de expansão procedural](docs/props/README.md) reúne 138 famílias planejadas de natureza, props, infraestrutura, mobiliário, veículos e ambientes, com prioridades, instruções, diagramas e referências. A lista de acompanhamento está no roadmap; não representa categorias já disponíveis no editor.


- [Especificação de decoração da Casa-cogumelo (fases 1–8)](docs/mushroom-decoration.md).

A versão experimental v3 acrescenta variantes de vãos, luminárias, chaminés, props, vegetação, temas e extensões iniciais. Consulte a matriz de entrega e pendências em [docs/mushroom-decoration.md](docs/mushroom-decoration.md).

O ajuste v4 suaviza bend (±0,25 m/eixo), torção (±6°) e assimetria, com sorteio mais conservador e botão Zerar contorções. Os limites de largura/profundidade manual permanecem.

A v5 prioriza a casa isolada: paletas e acabamentos adicionais, janelas individuais, claraboia, janela de cobertura, deck e escada curva, anexo decorativo com ponte opcional. O cenário é opcional; consulte a ficha para limitações.

Também disponíveis na v5: porta articulada e segundo pavimento opcional (caule ≥4,8 m), sem interior completo.

A v6 acrescenta exportação GLB com materiais, mansarda volumétrica e escada interna opcional no segundo pavimento. O shader específico do editor não é transportado para outros renderizadores.

A v7 acrescenta vitrais geométricos, ferragens configuráveis e acabamento regional de musgo/desgaste em materiais PBR.

A v8 acrescenta anexo com interior e passagem real, dimensões próprias e divisória interna opcional.

A v9 oferece três níveis de detalhe da malha e compactação sem perda de faces no GLB.
