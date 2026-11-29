# Casa-cogumelo — expansão de arquitetura e decoração (fases 1–8)

Estado atual: implementação transversal v9 integrada ao editor; revisão visual e aceite integral por fase continuam pendentes. A meta é qualidade comparável aos presets convencionais, não apenas quantidade de objetos. As oito fases compartilham uma receita determinística, slots de material e o motor de deformação. Referências de linguagem: [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/), [Storybook architecture](https://www.storybookers.com/), [RHS](https://www.rhs.org.uk/), [Blender Simple Deform](https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/simple_deform.html). Não copiar assets nem alegar validação por imagens conceituais.

## F1 — Portas e janelas
Portas: circular, arqueada medieval, ogival, assimétrica, dupla, folha, vitral, portal de raízes e rúnica. Parâmetros: largura, altura, ângulo, espessura, tábuas, curvatura, maçaneta, dobradiças, moldura e abertura. Janelas: circular, oval, gótica, losangular, venezianas, rosácea, mansarda, folha, saliente. Controles de posição individual, vidros coloridos, cortinas, floreiras e iluminação individual. O contorno deve determinar o recorte real, moldura e vidro; impedir cruzamento de vãos e preservar soleira da porta. A mansarda exige recorte do chapéu próprio.

## F2 — Iluminação e chaminés
Lanternas: medieval de parede, suspensa em galho, cristal, cogumelo luminoso, pote de vaga-lumes e poste. Controlar tamanho, altura, cor, intensidade, corrente e modo noturno. Chaminés: pedra, curvada, espiral, cobre, orgânica e ornamentada; altura, posição e curvatura, boca escura, apoio real. Fumaça opcional, sem exportar partículas como geometria estática.

## F3 — Natureza
Musgo e líquens em cobertura/base, raízes estruturais, heras e cipós, samambaias, trevos, flores silvestres, cogumelos menores. Densidade e seed independentes; cobertura de musgo e desgaste reguláveis. Usar superfície ou ponto de apoio, reservar vãos, limitar triângulos. Desgaste por umidade/chuva e madeira envelhecida requer mapas ou máscaras coerentes com PBR.

## F4 — Props
Objetos cotidianos: barris, caixotes, cestos, sacos, lenha, baldes, regadores, vassouras e ferramentas. Mobiliário: bancos, mesas, cadeiras, banquinhos-cogumelo, balanços e redes. Sinalização: placas suspensas, letreiros, correio, números e brasões. Paisagismo: poços, fontes, cercas de galhos, portões, caminhos sinuosos, lagos, pedras e hortas. Magia: cristais, caldeirões, poções, livros, altares, sinos de vento e pedras rúnicas. Modelos low poly originais, materiais existentes, geometria apoiada; opção de desligar grupos.

## F5 — Sockets e distribuição
Contrato de socket: id, superfície (parede, chapéu, solo), posição, orientação, envelope de reserva, grupo e seed derivada. Separar sockets arquitetônicos de decoração; manter faixa livre na entrada e nos vãos. Distribuir por ângulo e distância, rejeitar colisão de envelopes. Usar o mesmo bend/torção/escala da casa para componentes anexados; solo não sofre bend. Reusar nos futuros geradores; teste de determinismo e de limites. Não alegar ausência universal de interseções apenas com reservas aproximadas.

## F6 — Ampliação arquitetônica
Varanda curva e guarda-corpo, escadas espirais com chegada à varanda, toldo de folha, chapéus secundários habitáveis, pontes suspensas entre volumes, raízes de apoio. Conectores e acesso contínuo, evitar interseção com chapéu e vãos. Distinguir prop visual de extensão habitável; interior completo e navegação não implícitos.

## F7 — Magia e animação
Lamelas e manchas emissivas com cor/intensidade, modo noturno, fumaça com origem na chaminé após deformação, esporos/partículas opcionais. Limitar emissão, contar partículas e evitar sombras indevidas; OBJ preserva só geometria estática, JSON guarda controles. Sem simulação de luz indireta real ou física de fluidos.

## F8 — Temas
Forest Cottage (madeira, pedra, flores, luz quente); Witch House (poções, chaminé curva, corvos, cristais); Elven Residence (ogivas, folhas, ouro); Bioluminescent (lamelas e manchas luminosas); Steampunk (cobre, tubos, engrenagens); Ancient Ruins (desgaste, hera, rachaduras); Winter Cottage (neve, gelo); Alien Habitat (membranas, biomateriais). Aplicar combinações de geometria, acessórios, paleta e materiais de forma explícita, permitindo edição posterior. Controles globais de densidade, musgo, desgaste e magia. Não sobrescrever escolhas sem seleção explícita de tema.

## Aceite e execução
- Preservar hashes e receitas dos quatro presets históricos; nova receita versionada, valores normalizados, seed estável.
- Verificar contornos, suporte, normais, UV, finitude e exportação OBJ/JSON; testar combinações e extremos de bend, escala e torção.
- Rodar npm test, npm run build e uma sessão WebGL; capturas dia/noite, Standard e Realistic Low Poly. Comparar com presets existentes, revisar manualmente artefatos e proporções.
- Integrar o gerador somente após revisão; manter a prévia /mushroom-house/ vinculada a uma revisão fixa e verificável.
- Registrar entrega e pendências por fase. Variantes simplificadas não equivalem à implementação integral de todos os controles e acessórios.

## Revisão v3 — primeira implementação transversal

| Fase | Entrega v3 | Pendência para aceite integral |
| --- | --- | --- |
| 1 | 9 portas e 9 janelas de caule, contornos variáveis, ornamentos e dimensões globais | Mansarda real, posição e estilo por janela, ferragens/molduras avançadas, abertura funcional, cortinas/floreiras e vitrais refinados |
| 2 | 6 lanternas e 6 chaminés, tamanho, altura da chaminé, cor/intensidade de lanternas e fumaça | Correntes e posições individuais, refinamento de cobre/vidros, revisão de todos os encaixes |
| 3 | Musgo de base e chapéu, raízes, heras, pequenos cogumelos e samambaias simplificados | Líquens, desgaste localizado por máscara, vegetação detalhada e cobertura real |
| 4 | 18 famílias simples de props, incluindo barril, caixote, banco, floreira, sinal, cogumelo, cristal, samambaia, balde, cesto, lenha, caldeirão, poção, correio, poço, mesa/livro, regador e pedra rúnica | Restante do catálogo de objetos, cercas, lagos, balanços, redes, etc.; refinamento de geometria e distribuição |
| 5 | Sockets de jardim seedados com reserva da entrada e distância mínima; acessórios da parede acompanham bend | Sockets universais de parede/cobertura, colisão de envelopes de todos os acessórios e depuração visual |
| 6 | Deck elevado com degraus, toldo de folha, cogumelo secundário decorativo | Escada espiral real, varanda curva com acesso habitacional, pontes e anexo habitável |
| 7 | Emissão nas lamelas/manchas e lanternas, fumaça animada ancorada | Esporos e partículas adicionais, variações de cor e intensidade independentes, revisão noturna |
| 8 | Oito temas selecionáveis com paletas e combinações editáveis | Neve geométrica, engrenagens, corvos, membranas e demais detalhes exclusivos; avaliação artística |

O painel Arquitetura oferece as opções v3; a aba Geometria mantém os controles da v2. A seleção explícita de tema redefine as escolhas decorativas e cores, mas não dimensões. Os tubos e curvas utilizam a geometria de trajetória do Three.js ([TubeGeometry](https://threejs.org/docs/pages/TubeGeometry.html)). Os temas não são réplicas de construções existentes. A v3 é uma primeira passagem em todas as fases, não a conclusão integral de toda a especificação.

## Prioridade após ajuste de contorções (v4)

1. Qualidade e encaixes: inspecionar costuras das bandas radiais após bend, recortes reais das janelas, molduras, suporte e colisões com acessórios; revisar capturas e melhorar UV/material.
2. Concluir F1 e F2: edição individual dos vãos/lanternas, mansardas, ferragens, abertura, cortinas, floreiras, chaminés e iluminação refinadas.
3. Concluir F3–F5: máscaras de musgo/desgaste, biblioteca restante de props, sockets universais e reservas geométricas.
4. Concluir F6–F8: acessos habitáveis, escadas espirais, pontes, partículas e detalhes exclusivos dos temas.
5. Entrega de produto: LODs, miniatura real, comparação gráfica, desempenho e exportação GLB com materiais. A exportação OBJ é geométrica; JSON guarda parâmetros. Não marcar fase integralmente concluída enquanto houver pendências da matriz v3.

## Revisão v5 — foco no asset arquitetônico isolado

A composição de cenário foi adiada para software separado. Props livres, terreno e vegetação externa são opt-in, não parte do preset inicial. A v5 entrega janelas individuais, cortinas e floreiras, duas opções de vidro na cobertura com recortes, reservas angulares para vegetação da parede, deck curvo, escada curva, ponte curta para anexo decorativo, ajustes de lanternas/chaminé/fumaça e biblioteca de paletas/acabamentos. Pendentes: validação visual detalhada dos encaixes, vitral complexo e ferragens articuladas detalhadas, mansardas com volume próprio, máscaras PBR localizadas de desgaste/musgo, sockets universais com colisões completas, circulação interna do segundo pavimento, interiores e anexo realmente habitável, ponte suspensa completa, GLB, LOD e miniatura. Não marcar as fases 1–7 integralmente concluídas.

Ajuste adicional v5: porta articulada, camada interna de paredes e segundo pavimento opcional com laje e janelas; ainda sem escada interna ou divisão de cômodos. O acesso externo não equivale a navegação habitacional completa.

## v6 — portabilidade e detalhes arquitetônicos

Mansarda volumétrica, abertura de laje, escada interna, guarda-corpo, patamar, reservas aproximadas adicionais no chapéu e GLB com materiais e texturas implementados em primeira versão. Pendências: encaixes e colisões completas, refinamento visual e mapas localizados, interiores e anexo habitável, vitrais avançados, desempenho/LOD e reimportação independente de GLB. A composição de cenários permanece fora do escopo.

Pátina de cor localizada implementada em vértices (base úmida e borda musgosa). Máscaras locais de rugosidade e normal, bem como liquens detalhados, continuam pendentes.

## v7

Vitrais geométricos em três paletas, ferragens de porta com três opções e pátina regional com materiais PBR distintos, sem adicionar geometria de cenário. O acabamento regional usa classificação por triângulo e não substitui uma máscara contínua de rugosidade e relevo. Ainda pendem revisão visual, interiores completos e anexo habitável, sockets universais, LOD, reimportação externa e otimização.

## v8

Anexo oco com vãos reais, piso e cobertura próprios, dimensões configuráveis, ponte conectando portais e divisória interna inicial. Um vão de janela é substituído pela passagem quando conectada. Pendentes: revisão manual de circulação, interseções globais e proporções, edição avançada de plantas, máscaras contínuas PBR, LOD e validação externa GLB.

## v9

Níveis de detalhe selecionáveis e compactação sem perdas da geometria GLB; mantêm componentes da casa. Pendem máscaras PBR contínuas, colisões universais, validação em softwares externos e revisão artística.

Verificação de round-trip GLB com GLTFLoader independente e artefatos de teste adicionada; a revisão visual e a validação em outros motores continuam pendentes.
