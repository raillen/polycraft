# Contrato de implementação e personalização arquitetônica

[Índice das especificações](ESPECIFICACAO.md) · [Fundação técnica](FUNDACAO.md) · [Fundação de props](../props/FUNDACAO_TECNICA.md)

**Proposta de produto, não contrato já implementado.** Todas as fichas detalhadas herdam este contrato, salvo indicação expressa. A Casa-cogumelo experimental serve como referência de profundidade de edição, não como garantia de qualidade de todos os componentes atuais. Não duplicar o gerador inteiro: extrair peças com testes e interfaces pequenas.

## Escopo: asset isolado

O PolyCraft gera a construção, seus componentes anexados, interior opcional e fundação própria. A composição de cenário, ruas, bairros, florestas, terrenos extensos, população de props, personagens e veículos fica reservada ao compositor separado. Uma berma, rocha de suporte ou plataforma que define a arquitetura pode integrar o asset; deve ter toggle e grupo nomeado. Pátio estrutural, balcão fixo, floreira integrada e mobiliário preso à arquitetura podem ser incluídos. Props soltos são assets separados. Não gerar palco de apresentação no GLB.

O usuário pode escolher um preset e editar cada parâmetro aplicável. Cada família terá, no mínimo, três variantes realmente distintas quando a ficha as listar, miniaturas reais e combinação aleatória válida. Paleta não deve ser usada como substituto de variante geométrica.

## 1. Contrato dos controles comuns

Faixas a seguir são iniciais; os limites específicos da ficha prevalecem. Em cada valor numérico: mínimo–máximo (padrão); passos de 0,05 m para comprimentos pequenos, 0,1 m até 20 m, 0,5 m acima de 20 m, 1° para ângulos, 1 para contagens, 0,05 para fatores, 1% para percentuais. Permitir edição numérica e slider quando fizer sentido. Medidas em metros no mundo, Y para cima; não inferir medidas de engenharia.

| Controle | Tipo e faixa | Comportamento |
| --- | --- | --- |
| Seed | inteiro 0–999999 (42) | Sub-seeds por componente estável; mudar material não rearranja vãos |
| Largura e profundidade | número conforme ficha; escala 0,75–2× (1) | Independentes, não distorcer ferragens inadvertidamente |
| Altura/pavimentos | número/inteiro conforme ficha | Revalidar lajes, escadas e aberturas |
| Bend por eixo | −0,25–0,25 m (0) | Somente famílias orgânicas/fantásticas compatíveis; sorteio ±0,1 m |
| Torção total | −6–6° (0) | Exceções explícitas em ficha; base fixa, sorteio ±3° |
| Assimetria | 0–0,22 (0,08) | Limite de deslocamento absoluto conforme escala; opção zerar deformações |
| Taper/curvatura | faixa específica da família | Clamp antes da geração; preservar suporte e espessura |
| Detalhe | compacto/padrão/alto (padrão) | Densidade manual; LOD automático apenas após benchmark |
| Interior | desligado/casca/planta detalhada (casca quando disponível) | Desabilitar nível não implementado; mostrar corte sem mudar receita |
| Fundação | integrada/sem base/apoios (integrada) | Removível; pivô mantém origem no solo; sem cenário |
| Aleatoriedade | suave/variante livre (suave) | Preservar locks, limites e dependências; sem deformação caricata |

Não oferecer controles sem efeito. Mostrar motivo se opção incompatível; exemplo: escada interna requer altura e raio mínimos. Ao alterar dimensões, revalidar posições normalizadas; conservar IDs e opções dos elementos ainda válidos. Se um item deixa de caber, mostrar aviso e não mover silenciosamente para posição arbitrária.

## 2. Biblioteca de componentes arquitetônicos

A ficha escolhe os estilos pertinentes. Todos os componentes aplicáveis têm toggle, contagem, dimensões, material, posição local, orientação e seed. Componentes repetidos têm edição global e override individual; um botão restaura o padrão da família. Reutilizar os slots da Casa-cogumelo, Casa Terraço e presets convencionais somente após extrair contratos e validar diferenças.

### Portas e portões

- Estilos: retangular, arco redondo, ogiva, circular, oval, folha, dupla, pivotante, deslizante, shoji, seccional, escotilha, íris, rúnica. Selecionar subset por família.
- Largura 0,7–2,4 m (0,95), altura 1,8–2,8 (2,1), profundidade de moldura 0,04–0,25 (0,10); portões grandes usam limites da ficha. Espessura da folha 0,03–0,12 (0,06); tábuas 3–14 (7); posição 0–1 no comprimento ou ângulo 0–360°.
- Abertura 0–90° (0), deslizamento 0–100% (0); pivô de dobradiça correto; porta dupla com folhas separadas. Ferragens simples/ferro/latão/metal técnico, puxador/maçaneta/argola, trincos e dobradiças, olho de boi/vitral, soleira e acabamento da moldura. Acessório móvel acompanha folha. Abertura real, não textura de porta.
- Recorte coincide com aro e espessura; reserva de abertura em pose extrema. Portão e porta articulados são poses visuais, não simulação física ou garantia de segurança.

### Janelas, vidro e claraboias

- Formas: retangular, arco, ogiva, círculo, oval, diamante, rosácea, folha, hexágono, panorâmica, saliente, mansarda, janela na cobertura, escotilha. Perfis escolhidos conforme estilo.
- Contagem 0–12 por face/piso (3); largura 0,4–2,4 m (0,9), altura 0,5–2,4 (1,2), peitoril 0,4–1,6 (0,9), aro 0,025–0,15 (0,06), recuo vidro 0–0,12 (0,03), divisões 1–6 (2). Fachadas extensas usam módulos e limites da ficha. Editar por face, piso e janela: posição, escala, estilo, cor, opacidade, subdivisão, cortina e floreira.
- Vidro claro/fumê/fosco/âmbar/vitral, paleta de vitrais quente/joias/floresta; ferragem metálica, veneziana aberta 0–120° (0), cortina 0–100% (0), guarda-corpo francês, jardineira integrada. Abertura no telhado é recorte real; mansarda precisa de paredes e cobertura próprias.
- Vidro não deve atravessar moldura, folha ou cortina. Visibilidade noturna editável por janela ou seed. Não prometer iluminação física a partir do emissivo.

### Coberturas, chaminés e iluminação

- Cobertura: plana, shed, gable, hip, gambrel, cúpula, cone, casca, curva e modular conforme ficha; inclinação 5–65° (30), beiral 0–2 m (0,5), espessura 0,08–0,4 (0,18), nervuras ou telhas 0–100% (60%). Cumeeira, calhas, pingadeiras, lanternins, claraboias, painéis solares, respiros e equipamentos fixos; telhas finas em normal/instância segundo LOD.
- Chaminé: pedra, tijolo, curva suave, metal, cobre, espiral ornamental, orgânica, técnica. Contagem 0–4 (1 se aplicável), altura 0,5–3,5 m (1,2) ou ficha industrial; raio/largura 0,15–0,6 (0,25), posição em socket de cobertura, curvatura 0–0,25 m (0). Boca e arremate visuais; fumaça 0–1 (0), não exportar partículas.
- Lanternas/luzes: parede, galho, pendente, cristal, fungo, pote estilizado, poste anexo, embutida, linear, industrial. Cor RGB/hex, intensidade emissiva 0–1 (0,25), escala 0,5–1,5× (1), comprimento corrente 0–0,8 m (0,2), altura/ângulo individual, temperatura de cor por preset e estado dia/noite. A luz de palco não faz parte do asset; materiais emissivos são portáveis.
- Sockets de chaminé e claraboia não coincidem; máscaras de desgaste, neve e vegetação excluem aberturas; lanternas não bloqueiam porta.

### Escadas, pisos, varandas e conexões

- Escada reta/L/U/helicoidal/curva ou escada técnica visual. Largura 0,7–1,8 m (0,9), espelho 0,14–0,22 (0,17), profundidade 0,22–0,35 (0,28); dimensões visuais, sem certificação. Escolher quantidade por desnível, gerar patamar, abertura real na laje, corrimão e guarda-corpo.
- Varanda/deck: projeção 0,4–3 m (1), largura 0,8–6 (2), altura e ângulo conforme fachada, guarda-corpo madeira/metal/vidro/raiz, postes e suportes; porta dá acesso.
- Ponte/conector: comprimento derivado da distância entre sockets, largura 0,8–2,5 (1,2), estilo madeira/corda/metal/arcada/túnel/casca; flecha visual 0–0,35 m (0), apoios, corrimãos; nível de chegada coincide com piso e portal.
- Anexo: dimensões e orientação editáveis, conexão opcional; volume oco e portal em ambos os lados quando conectado. Anexo puramente ornamental deve ser rotulado como tal. Não gerar cidade ou colônia ilimitada.
- Interior: planta aberta/compartimentada, paredes 0,08–0,25 m (0,12), divisórias, piso, teto interno opcional, portas internas, cômodos por módulo, escadas com recorte; não simular engenharia, ocupação legal ou acessibilidade certificada.

### Ornamentação, fixação e identidade

- Slots opcionais: molduras, cornijas, nervuras, frisos, vigas, contrafortes, mãos francesas, raízes, heras, musgo, neve, toldos, brises, floreiras, letreiros, brasões originais, painéis técnicos, antenas, cristais, dutos, calhas. Escala 0,5–1,5× (1), densidade 0–100% (30%), desgaste 0–100% (15%), cor por slot, seed própria. Só componentes adequados à família.
- Letreiros: texto editável até 40 caracteres, opção sem texto; fontes licenciadas ou geometria original, sem marcas reais por padrão. Não tornar o texto dependente de rede na exportação.
- Condição: novo, usado, antigo, musgoso, úmido, enferrujado, nevado ou ruína conforme família; dano geométrico apenas em partes autorizadas, sem perder suporte ou bloquear a entrada.
- Temas combinam forma, acessórios e paletas de forma declarativa. Aplicação explícita e reversível, sem sobrescrever locks. Variantes devem ter direção artística própria, não só tintura.

## 3. Materiais, texturas e paletas

Cada ficha especifica superfícies exclusivas. A biblioteca comum deve suportar materiais reutilizáveis e presets novos por família: no mínimo quatro paletas coerentes (natural/clara/escura/temática), quatro acabamentos relevantes (liso, microtexturizado, envelhecido e especial), seletor de material e cor manual para cada slot. Não forçar madeira ou musgo em uma estação espacial; aplicar apenas opções pertinentes.

| Parâmetro | Faixa inicial |
| --- | --- |
| Cor base | hex/RGB por slot, padrões da ficha |
| Escala UV e rotação | 0,25–4× (1), 0–360° (0) |
| Intensidade textura/normal/AO | 0–1 (0,8/0,65/0,7) |
| Roughness e metalness | 0–1 (dependente do material) |
| Desgaste, musgo, umidade, neve | 0–100% (0–15% conforme tema) |
| Emissivo e transparência | cor e 0–1; transparência apenas em superfícies compatíveis |
| Resolução | 512/1024/2048 px (1024 quando custo permitir) |

Gerar ou adquirir mapas originais/licenciados, alinhados: base color sRGB, normal +Y, height, roughness, AO, metalness e ORM linear RGB (AO/R/M). Emissivo e alfa opcionais. Normal e height não duplicam relevo. Escala física de UV consistente, costura periódica e UV2 para AO quando requerido. Material dielétrico com metalness zero. Preservar cor editável. Máscaras contínuas localizadas devem combinar mapas por região ou baking, com correspondência de aparência na exportação; se usar cor por vértice ou triângulos discretos, declarar limitação.

Não usar texturas genéricas de reboco como única superfície de concha, folha, cristal ou metal. Cada protótipo deve ter amostras de textura com iluminação neutra e comparação de escala. Microdetalhes em mapas, silhueta e relevos principais em geometria. Não incorporar imagens de referência de terceiros sem autorização. Guardar manifesto de origem, licença, versão e parâmetros de geração.

## 4. Sockets e validação geométrica

Socket é um ponto ou plano de encaixe com orientação e volume reservado. Proposta: id estável, surfaceId, transform local, normal, categoria (portal/parede/cobertura/piso/estrutura), dimensões, envelope e compatibilidades. Conector tem pares de sockets, direção e abertura efetiva. Mover geometria e seus acessórios pela mesma transformação; pés apoiados e topo coerente.

1. Normalizar receita e gerar volumes primários e piso.
2. Reservar portais, janelas, escadas, conectores, espaço interno e suportes.
3. Gerar cascas, espessuras, recortes e molduras.
4. Gerar acessórios e materiais por socket; rejeitar colisões pelo envelope.
5. Validar interseções de malha quando envelope não for suficiente, com tolerâncias declaradas por escala. Não classificar juntas intencionais como falhas.
6. Aplicar deformação compartilhada e revalidar circulação, contatos e UV. Inspecionar limites e combinações.

Proposta de diagnóstico: destacar socket, interseção, malha degenerada, elemento omitido e aviso de dimensão. Testar grafo de acesso e volumes de passagem, não apenas linha central. Se inviável, desabilitar combinação e explicar; nunca mascarar buraco com um plano opaco. A validação é visual/procedural, não engenharia estrutural.

## 5. UI, receita e portabilidade

- Abas: Geometria (dimensões, perfis, deformações, detalhe), Arquitetura (vãos e anexos), Interior (planta e circulação), Aparência (paletas, materiais PBR, desgaste), Componentes (lista individual e encaixes), Diagnóstico (avisos, estatísticas e exportação). Introduzir abas somente quando houver recursos suficientes; manter consistência com UI existente.
- Editar via teclado e toque, rótulos e unidades claras, dependências visíveis, agrupamento recolhível, reset por seção e total, locks no sorteio e undo/redo de receita. Estado selecionado por ID não por índice frágil. Alterar material sem reconstruir geometria quando possível.
- Receita versionada: familyId, generatorVersion, seed, variantId, dimensions, familyParameters, componentOverrides por ID, materialSlots, condition, detail, assemblyGraph e exportOptions. Migração explícita para versões antigas; preservar presets convencionais e JSON anteriores. Dados tipados e validados; sem mega-objeto de flags globais.
- Exportação: GLB/glTF com materiais, texturas, UVs, normais, cores, pivôs, grupos e escala em metros; OBJ para geometria e JSON da receita. Animações apenas se testadas, caso contrário pose estática. Kit modular pode exportar subcomponentes e sockets em metadata JSON. Sem câmera, luz de palco, grade, fumaça, partículas ou objetos soltos. Shaders específicos do editor não são automaticamente transportáveis.
- LOD compacto/padrão/alto preserva aberturas e identidade; instanciar detalhes repetidos e consolidar materiais onde possível. Usar compactação sem perdas por atributos idênticos; não soldar costuras UV/normal. Reimportar GLB em cena independente e ao menos um software externo antes do aceite de portabilidade. Metas de triângulos são hipóteses na fundação, não números já medidos.

## 6. Fases e aceite por família

| Etapa | Resultado verificável |
| --- | --- |
| P1 Forma | Presets, geometria principal, dimensões, deformações limitadas, miniatura inicial |
| P2 Vãos | Portas/janelas editáveis e recortes, molduras, ferragens, cobertura |
| P3 Materiais | Paletas, superfícies PBR distintas, mapas e desgaste local |
| P4 Componentes | Ornamentos anexados, sockets, acessos e anexos |
| P5 Interior | Pisos, circulação, planta, escada e conectores reais quando aplicáveis |
| P6 Qualidade | Diagnóstico, limites, LOD, otimização, edição individual e exportação |
| P7 Aceite | Laboratório isolado, miniaturas reais, comparação gráfica, regressões e aprovação |

Para cada fase, registrar o que existe, o que falta e a evidência. Não marcar completa porque um componente simplificado aparece na tela. Antes de abrir PR de implementação: planejar teste específico; antes de integrar: rodar npm test, npm run build, teste WebGL, capturas de frente/costas/laterais/topo/três quartos e detalhe (dia e noite), shader padrão e Realistic Low Poly, 5 seeds fixas e valores mínimos/padrões/máximos. Validar receita idêntica gera malha determinística; índices, normais, UV, ausência de NaN/triângulos degenerados não intencionais, abertura, apoio, interseção e grafo. Testar mudanças de tamanho e material após personalizar item individual. Medir triângulos, vértices, draw calls, tempo de rebuild e memória com configuração anotada. Comparar níveis de detalhe e reimportar GLB com texturas. Sem imagem conceitual apresentada como captura real.

Cada família recebe PR e subpágina experimental próprios, sem publicar no catálogo estável antes de aceite. As fichas são propostas de implementação, não cronograma ou projetos de construção reais.
