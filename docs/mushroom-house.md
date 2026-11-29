# Casa-cogumelo (O04)

Laboratório arquitetônico integrado ao editor, com forma radial, quatro perfis de chapéu, vãos curvos, acabamento orgânico, decoração determinística, lanternas e jardim. Selecione Modelos → Arquitetura orgânica → Casa-cogumelo. Na aba Geometria, altere raio/altura do caule, beiral e altura do chapéu, perfil, número de janelas, manchas, lanternas, seed e nível de detalhe. A aparência e os shaders permanecem compartilhados.

## Contrato

A receita antiga de edifícios permanece inalterada. A receita orgânica v9 registra generatorId e generatorVersion e o bloco opcional mushroom, com parâmetros normalizados. O gerador não usa Math.random; a seed controla manchas. Não reutiliza as opções retangulares que não se aplicam. A exportação OBJ continua geométrica; JSON preserva a receita. Não existe importação de receita ou GLB nesta entrega.

## Geometria e materiais

O caule usa bandas radiais com cortes de porta e janelas, molduras, revelos e vidro recuado. O chapéu usa perfis de revolução com face inferior, nervuras, borda e manchas projetadas. As UVs radiais não passam pela projeção por caixa. O sistema PBR existente atende reboco, madeira, vidro, emissivos e terreno; não inclui novas texturas fotorealistas binárias. A cobertura e o caule usam materiais orgânicos próprios na versão 2. A base é um diorama circular opcional e fica desativada no preset v9.

## Revisão de qualidade

A meta é paridade artística com os modelos convencionais. Validar frente, lados, costas, topo, dia/noite, PBR Studio e Realistic Low Poly; conferir vãos, sombras, UVs, limites e exportação. A v9 oferece três níveis de detalhe manuais, mas não tem LOD automático. Miniatura real, revisão visual, colônias e interiores completos continuam pendentes. O chapéu tem assimetria regulável e uma chaminé opcional. A paridade visual exige revisão humana das capturas reais; testes de geometria e build não a demonstram sozinhos.

## Continuação

Após revisão do protótipo, criar captura real de catálogo, refinar materiais/casca, acrescentar LOD e acessórios por etapas. Casa cápsula (S01) e casa-colmeia (O06) são as próximas propostas experimentais, não entregas realizadas.

## Subpágina de avaliação

A publicação experimental em `/mushroom-house/` abre diretamente a Casa-cogumelo em Realistic Low Poly, sem grade. Ela continua como prévia isolada, além da integração ao catálogo do editor. O link de retorno leva ao editor principal. O workflow de publicação fixa a revisão experimental para evitar que alterações não verificadas sejam publicadas automaticamente.

## Refinamento orgânico v2

Controles independentes de largura e profundidade (0,75–2×), raio do caule até 5 m, altura até 7 m, beiral até 3,5 m, chapéu até 4,5 m, bend lateral/frontal ±0,25 m e torção ±6° (limites revistos na v4). A deformação CPU é aplicada a paredes, vãos, molduras, cobertura e acessórios, com base fixa; o OBJ registra a malha deformada. São quatro perfis (arredondado, guarda-chuva, sino, cônico), 2–6 janelas, 0–40 manchas e 12–64 lamelas. Escalas também afetam o diorama. O bend é deslocamento suave da linha central, não um arco estrutural. Em extremos, revisar juntas, colisões e distorção UV; não é simulação física.

Seis superfícies próprias (caule fibroso, chapéu natural, aveludado e envelhecido, lamelas e manchas) usam ruído periódico multicamada, albedo tintável, height e normal/ORM derivados. Chapéus e caule 1024 px, lamelas/manchas 512 px, geradas sob demanda. A aparência é procedural, não fotogrametria. O acabamento do chapéu altera rugosidade e relevo; a parede orgânica usa material próprio. Referências técnicas: [Blender Simple Deform](https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/simple_deform.html), [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [Interactive Modeling of Mushrooms](https://www.researchgate.net/publication/250696600_Interactive_Modeling_of_Mushrooms). Nenhum asset de terceiros incorporado.

[Especificação completa das oito fases de decoração](mushroom-decoration.md).

## Ajuste de contorções v4

A curvatura manual fica entre −0,25 e +0,25 m por eixo, torção ±6°, assimetria 0–0,22 (padrão 0,12). A ondulação da cobertura tem deslocamento vertical limitado a 0,121 m antes da escala horizontal. O sorteio usa bend ±0,10 m, torção ±3°, assimetria até 0,12 e escalas correlacionadas para reduzir proporções extremas. Largura/profundidade manuais permanecem 0,75–2×. O botão Zerar contorções restaura só bend, torção e assimetria, preservando dimensões, decoração e materiais. Valores antigos são limitados ao gerar; a revisão v4 altera intencionalmente a silhueta das receitas orgânicas extremas. Receitas convencionais intactas.

## v5 — Casa isolada e acabamento

O preset abre sem terreno, vegetação de cenário ou props livres; os controles anteriores permanecem opcionais. A casa ganha 11 paletas de chapéu, sete acabamentos, dez superfícies orgânicas PBR no total, edição individual de até seis janelas (estilo, tamanho, deslocamento limitado, cortina e floreira), claraboia e janela integrada à cobertura com recortes reais, reserva de vãos para vegetação anexada, deck curvo, escada curva, ponte curta para volume secundário decorativo, posição de chaminé/lanternas e densidade de fumaça. Os materiais são procedurais inspirados nas pranchas conceituais geradas, não os PNGs originais. O anexo e a ponte não possuem interior habitável ou navegação; a janela de cobertura é um painel envidraçado, não mansarda. A composição de cenários é explicitamente fora do escopo atual.

A v5 inclui porta articulada (0–75°), paredes internas simplificadas e segundo pavimento opcional para caule com altura ≥4,8 m, com laje e segunda faixa de janelas. A edição individual das janelas é reaproveitada na faixa superior; ainda não há escada interna ou layout de cômodos. As pranchas conceituais foram convertidas separadamente em 12 conjuntos de 7 mapas de 512 px (84 arquivos); arquivos binários não versionados. As texturas em execução são procedurais e independentes.

## v6 — exportação GLB e circulação

Exportação GLB binária a partir de um asset PBR separado, sem palco de renderização, contornos ou fumaça. Se o usuário ativar o terreno, ele continua fazendo parte do asset. Preserva geometria, UVs, materiais e mapas incorporados; o GLSL customizado de intensidade de textura e iluminação do editor não é exportado, portanto a aparência em outro renderizador pode divergir. O segundo pavimento pode ter escada helicoidal interna com abertura real na laje, guarda-corpo e patamar (altura ≥4,8 m e raio ≥1,9 m). A mansarda volumétrica substitui a janela plana de cobertura e compartilha sua reserva. As manchas do chapéu evitam aproximadamente a janela e a base da chaminé; musgo evita a mansarda. Não há simulação estrutural, cômodos completos ou certificação de circulação. O teste de navegador verifica cabeçalho GLB, materiais, texturas e normal map; reimportação em software externo precisa de avaliação.

A pátina v6 usa máscara de cor por vértice, determinística e localizada na base e borda do chapéu, em PBR Studio e Realistic Low Poly. É exportável como COLOR_0 no GLB; não altera os mapas de roughness/normal por região. Os materiais orgânicos existentes permanecem como microtextura. A máscara não é uma simulação física de chuva ou líquens.

## v7 — vitrais, ferragens e pátina PBR regional

Três paletas de vitral (âmbar, mosaico multicolorido, verde/turquesa) e opção de vidro padrão. Os painéis de cor e o metal de união são geometrias distintas e acompanham o recorte curvo de cada janela. O vitral é material colorido sem transparência física; a opção padrão mantém o vidro existente. Ferragens simples, ferro forjado e latão ornamental, com cintas, rebites, placa de fechadura e dobradiças. Os elementos móveis acompanham a articulação da porta. O acabamento regional usa grupos de triângulos para atribuir materiais PBR existentes de musgo e desgaste, além da pátina de cor por vértice; não altera posição, UVs ou quantidade de triângulos. Aplica-se a PBR Studio e Realistic Low Poly e é compatível com GLB. Limites: a distribuição dos materiais é discreta por triângulo, não uma máscara de textura contínua; revisão artística, encaixes completos e transparência física dos vitrais seguem pendentes.

## v8 — anexo arquitetônico e divisão interna

O cogumelo secundário passa a usar o gerador de paredes ocas e vãos da casa principal, com fundação, piso, cobertura e janelas próprias; raio (1,1–1,8 m) e altura (2,3–3,2 m) configuráveis. A ponte opcional conecta dois portais sem painel, no mesmo nível de piso. Para evitar sobreposição, uma janela traseira existente cede seu lugar ao portal principal. A separação horizontal usa o envelope das coberturas; a ponte tem piso, postes, corrimãos e apoios. Divisória interna opcional em casas de raio ≥2,2 m, com vão central e reserva quando há escada. A divisão é simplificada e pode ser omitida quando não houver espaço. Ainda não há editor de plantas, navmesh, física ou garantia de colisão universal. A disposição é procedural, voltada ao asset e não ao cenário.

A revisão dos encaixes inclui margem conservadora entre coberturas, piso do anexo sem sobreposição coplanar com a fundação e teste de raio horizontal entre os portais. O teste verifica a linha central, não toda a área de circulação.

## v9 — níveis de detalhe e exportação compacta

Três resoluções selecionáveis: Compacto (32 segmentos radiais, 4 subdivisões verticais), Padrão (48/10) e Alto (72/14). As aberturas, molduras e mansardas acompanham a resolução, sem desligar componentes; a resolução das lamelas também varia. Não há troca automática por distância. O GLB é indexado por tuplas de atributos idênticas (posição, normal, UV, cor e demais atributos), preservando faces, grupos e costuras. Não é decimação nem compressão Draco. A compactação não afeta o modelo ao vivo nem OBJ.

O teste de navegador também reimporta o GLB efetivamente baixado pelo GLTFLoader em uma cena independente, compara a contagem de triângulos, valida dimensões finitas e imagens de textura carregadas, verifica o anexo e ausência de fumaça e gera relatório JSON e captura. É uma validação dentro do ecossistema Three.js, não um teste em Blender ou no futuro compositor.
