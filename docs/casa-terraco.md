# Casa Terraço

A Casa Terraço é o edifício de referência para validar como as peças disputam espaço. Abra **Modelos → Casas e prédios → Casa Terraço** para editar, restaurar ou exportar a configuração.

## Composição

O balanço protege a entrada. O térreo usa tijolinho e o pavimento superior usa reboco. As janelas salientes e de canto definem a fachada da frente. A porta de correr dá acesso à sacada. Na laje, o pergolado divide o espaço com a claraboia, o jardim e os painéis solares.

## Regras de encaixe

- **Fachada.** A janela saliente tenta duas posições com a largura prevista e, se necessário, usa o maior trecho livre. Em uma sacada rasa, a passagem tem prioridade. O visor explica qualquer ajuste à janela. Para ver esse caso, reduza **Geometria → Sacadas → Profundidade da sacada** de 1,4 m para 0,6 m. [Regras da fachada](../src/building/wall-layout.ts)
- **Anexo e alpendre.** O anexo ocupa uma faixa da parede lateral no térreo. As janelas usam os trechos livres ou são omitidas quando não cabem. No terraço, as extremidades do guarda-corpo também reservam espaço. As colunas do alpendre ficam fora da passagem da porta. Se houver vitrine, o alpendre assume a cobertura e o acesso da entrada. [Reservas da fachada](../src/building/facade-clearances.ts)
- **Cobertura.** O pergolado procura uma posição livre e tenta versões menores quando o espaço aperta. A torre, a caixa d’água e a antena independente também reservam sua área. Na laje, os painéis solares tentam posições alternativas se o equipamento ocupar a posição prevista. Uma peça pode ficar ausente quando não há espaço. [Regras da cobertura](../src/building/roof-surface.ts) · [Montagem dos equipamentos](../src/building/roof-details.ts)

A abertura da porta deixa uma passagem livre entre o pavimento superior e a sacada. O acesso interno à laje e a modelagem de interiores ficam em etapas futuras.

Em **Ver encaixes**, os contornos azuis mostram vãos planejados. As linhas âmbar mostram as faixas da fachada que o cálculo reservou, e as roxas delimitam as áreas reservadas na cobertura. Ao reduzir a profundidade da sacada para 0,6 m, o contorno rosa marca a posição recusada da janela saliente. A mensagem no visor informa o motivo.

Clique ou toque em um contorno para destacá-lo em verde. A lista **Inspecionar encaixe** permite a mesma seleção pelo teclado. Ao inspecionar o contorno rosa, o editor informa a adaptação e as reservas que interferiram na posição prevista. Depois de editar o modelo, a lista passa a usar o novo plano de encaixes.

## Acabamento e exportação

Cada parede usa um referencial comum para o revestimento. As fiadas continuam nas duas laterais dos vãos, com 1,25 repetições da textura por metro. O gerador planeja a posição da janela, recorta seu contorno e embute a esquadria. Para comparar formas, escolha uma janela arqueada ou redonda em **Geometria → Janelas**. O modo Standard usa mapas de normais e rugosidade derivados do relevo procedural das paredes.

A Casa Terraço vem com a opção **Arquitetura → Fachada → Vãos reais na fachada** ativa. Nos demais modelos ela pode ser ligada pelo painel. A receita registra a opção em `hasDetailedFacade`.

Em **Aparência → Materiais da fachada → Desgaste da fachada**, os níveis **Leve** e **Marcado** aplicam escorridos sob os vãos instalados e umidade junto à base das paredes do térreo. Intensidade, musgo, portas, janelas, cobertura, componentes e semente podem ser ajustados separadamente. O cálculo usa a borda inferior de cada peitoril, inclusive em janelas redondas. A receita grava esses valores em `facadeWear`, `facadeWearIntensity`, `facadeMossAmount`, `doorWear`, `windowWear`, `componentWear` e `weatheringSeed`. O GLB inclui a textura de cor com as marcas, as cores de vértice dos componentes e preserva os mapas de normais e rugosidade da parede.

O GLB incorpora malhas, normais, coordenadas de textura e materiais Standard. A iluminação, os contornos e os shaders de apresentação ficam no visor. [Malha da parede](../src/building/facade-wall.ts) · [Mapas de superfície](../src/rendering/surface-maps.ts) · [Exportador GLB](../src/export/glb.ts)

## Verificação

`npm test` verifica a passagem da sacada, janelas e peças de cobertura da Casa Terraço. As regressões da fachada conferem os vãos alinhados na vertical, as coordenadas de textura e a adaptação da janela quando a sacada fica rasa. [Testes de arquitetura](../tests/architecture.test.ts) · [Testes da fachada](../tests/detailed-facade.test.ts) · [Linha de base](geometria-fase-1.md)

O GLB do modelo padrão foi baixado pelo editor em Chromium com WebGL e reimportado no Three.js e no Blender. A reimportação preservou as oito malhas de parede e seus mapas de cor, normais e rugosidade.

O GLB com desgaste marcado foi baixado pelo editor e reimportado no Three.js. Cada uma das oito paredes manteve grupos de triângulos distintos para a face externa e para as demais faces. O material externo preservou os mapas de cor, normais e rugosidade.

### Linha de base de reconstrução

Em Chromium com WebGL por software, a Casa Terraço no modo PBR Studio recebeu 16 alterações consecutivas de largura entre 7,2 m e 8,6 m por configuração. A medição cobre o trabalho síncrono acionado pelo controle de largura. A mediana foi de 33 ms sem desgaste e 35 ms com desgaste marcado. Os maiores tempos observados foram 64 ms e 66 ms, respectivamente. A fluidez dos quadros durante o arraste ainda precisa ser medida.
