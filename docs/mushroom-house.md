# Casa-cogumelo (O04)

Protótipo arquitetônico independente, com forma radial, dois perfis de chapéu, vãos curvos, acabamento orgânico, decoração determinística, lanternas e jardim. Selecione Modelos → Arquitetura orgânica → Casa-cogumelo. Na aba Geometria, altere raio/altura do caule, beiral e altura do chapéu, perfil, número de janelas, manchas, lanternas e seed. A aparência e os shaders permanecem compartilhados.

## Contrato

A receita antiga de edifícios permanece inalterada. A nova receita acrescenta generatorId e generatorVersion e o bloco opcional mushroom, com parâmetros normalizados. O gerador não usa Math.random; a seed controla manchas. Não reutiliza as opções retangulares que não se aplicam. A exportação OBJ continua geométrica; JSON preserva a receita. Não existe importação de receita ou GLB nesta entrega.

## Geometria e materiais

O caule usa bandas radiais com cortes de porta e janelas, molduras, revelos e vidro recuado. O chapéu usa perfis de revolução com face inferior, nervuras, borda e manchas projetadas. As UVs radiais não passam pela projeção por caixa. O sistema PBR existente atende reboco, madeira, vidro, emissivos e terreno; não inclui novas texturas fotorealistas binárias. A cobertura usa reboco microtexturizado em vez de telhas retangulares. A base é um diorama circular.

## Revisão de qualidade

A meta é paridade artística com os quatro modelos convencionais. Validar frente, lados, costas, topo, dia/noite, PBR Studio e Realistic Low Poly; conferir vãos, sombras, UVs, limites e exportação. O protótipo não tem interior completo, claraboia, varanda, colônias ou LODs alternativos. O chapéu tem assimetria regulável e uma chaminé opcional. A miniatura inicialmente usa ícone, não uma imagem que simula uma captura. A paridade visual exige revisão humana das capturas reais; testes de geometria e build não a demonstram sozinhos.

## Continuação

Após revisão do protótipo, criar captura real de catálogo, refinar materiais/casca, acrescentar LOD e acessórios por etapas. Casa cápsula (S01) e casa-colmeia (O06) são as próximas propostas experimentais, não entregas realizadas.

## Subpágina de avaliação

A publicação experimental em `/mushroom-house/` abre diretamente a Casa-cogumelo em Realistic Low Poly, sem grade. É uma cópia independente do editor da branch de protótipo, não um merge na main. O link de retorno leva ao editor estável. O workflow de publicação fixa a revisão experimental para evitar que alterações não verificadas sejam publicadas automaticamente.
