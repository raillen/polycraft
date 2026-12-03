# 04 — Pilotos e personalização por instância

## Piloto 1 — Casa Terraço e família retangular

**Preservar:** cinco presets retangulares, reservas de fachada, polygon clipping, escadas roteadas, varandas laterais, anexos e diagnósticos. Extrair `getFloorPlacement` e `buildFloor` em planejamento e execução, sem mudar resultados inicialmente. Converter `FloorPlacement` em plano com footprint, cotas, superfícies e reservas. Gerar vãos antes de molduras e antes de posicionar louvers, pilares, drenagem e varandas. Usar os mesmos contornos para parede, marco, peitoril e porta. A escada precisa conectar cotas de pisos acabados, não altura nominal de volume. Preservar acesso de garagem, swing de portas, passagem do patamar e folga de guarda-corpo. Testar terraço em todos os lados, recuo, balanço, anexo esquerdo/direito, escada reta/L/U/espiral/cantilever, fachada comercial e janela de canto. Verificar que a parede no canto não atravessa o vidro; nenhum guarda-corpo sobre a abertura de acesso. Comparar geometria em cinco seeds, todos os presets originais e exportações.

## Piloto 2 — Casa-cogumelo (O04)

**Código:** `model/mushroom-house.ts`, `model/mushroom-decoration.ts`, `building/mushroom-house.ts`, `mushroom-deformation.ts`, `mushroom-sockets.ts`, `mushroom-geometry.ts`, `mushroom-fixtures.ts`, `mushroom-garden.ts`, `mushroom-interior.ts`. A receita V1 usa versão de gerador 9. O atual deformador modifica vértices pós-montagem e identifica base fixa pela ordem dos filhos; substituir por papéis semânticos. A deformação autoral é função do ponto na superfície: amostrar posição e derivadas para orientar sockets. Aplicar inverse transpose às normais quando pertinente ou recalculá-las; não aplicar a mesma transformação duas vezes. Arcos e vãos devem acompanhar o domínio deformado. Componentes rígidos são ancorados depois, com fitting limitado: folha da porta, puxador, dobradiça e lanterna não se esticam como caule. Vidro arqueado acompanha contorno somente se o tipo admite curvatura. Chaminé apoia-se na superfície do chapéu e preserva eixo escolhido. Fundação conserva apoio e nível de acesso; se o caule mudar largura, recalcular footprint. Anexos e pontes usam conectores, não offsets sem relação de suporte.

| Parâmetro existente | Faixa observada | Aceite |
|---|---|---|
| stemRadius | 1,55–5 m | espessura/aberturas válidas |
| stemHeight | 2,7–7 m | portal dentro do domínio |
| capOverhang | 0,8–3,5 m | cobertura conectada e não bloqueia vãos |
| capHeight | 1–4,5 m | perfil contínuo |
| widthScale / depthScale | 0,75–2 | superfície e sockets coerentes |
| bendX / bendZ | -0,25–0,25 m | base fixa; componentes rígidos ancorados |
| twist | -6–6° | sem inversão ou costuras |
| spotDensity / gillCount | 0–40 / 12–64 | detalhe sem alterar estrutura |
| windowCount | 2–6 | reservas sem sobreposição |
| capAsymmetry | 0–0,22 | perfil não colapsa |

Propor extensão, só após validar baseline: alturas independentes de anéis, cap lobes, taper do caule, offset e inclinação do chapéu, distribuição de manchas, orientação e comprimento das lamelas, janelas por instância, anexos, varanda radial, ponte, interior opcional. Criar variantes alta/esguia, baixa/larga, colônia, torre, bioluminescente e biomimética moderna. As quatro formas atuais de cap (rounded, umbrella, bell, conical) continuam disponíveis. Testar limites combinados, portas animadas, abertura de janela e cobertura; verificar deformação em hierarquias profundas e GLB. Não ampliar bend até validar integridade; novos limites devem ser medidos, não só aumentar slider.

## Piloto 3 — Casa-colmeia (O06)

**Código:** `model/hive.ts`, `building/hive-layout.ts`, `hive-house.ts`, `hive-geometry.ts`, `hive-materials.ts`. Preservar prisma hexagonal deitado: face hexagonal frontal +Z, profundidade no eixo Z, favo no plano vertical XY. O motor axial e os três layouts (hexagonal, clustered, alveolar) são ativos. Chave de célula `q/r`; chave de interface `min(cellA,cellB)/max(cellA,cellB)`. Não usar ordem de geração para IDs. Para faces compartilhadas, gerar uma única divisória com passagem quando declarada; não remover toda parede automaticamente. Confirmar grafo de células e grafo de passagens transitáveis separadamente. Suporte por base, módulo inferior ou estrutura explícita. Não confundir adjacência axial com sustentação ou acesso vertical.

| Parâmetro existente | Faixa observada | Aceite |
|---|---|---|
| cellRadius | 2–6 m | raio positivo e faces coincidentes |
| cellCount | 1–20 | grafo conexo |
| cellDepth | 2,5–6 m | volume interno suficiente |
| rimThickness / wallThickness | 0,15–0,5 / 0,12–0,4 m | espaço útil e recortes |
| glassRatio / gardenRatio | 0–1 | distribuição sem disputa; regra de prioridades explícita |
| glassRecess | 0–1,2 m | não invade interior/circulação |
| varandaDepth | 0–2,5 m | apoio e porta alinhados |
| hexSquash / hexStretch | 0,6–1,4 / 0,8–1,6 | aplicar transformação também a conectores |

Expansão por célula: selecionar fachada (glass/slats/louvers/garden/solid/entry), interior (estar, quarto, comércio, jardim, circulação), material, varanda, iluminação, piso/mezanino, escada, face de passagem. Profundidades variáveis exigem interseção de área de interface e conector adaptado; não alterar raio de célula individual no grid regular sem solver de encaixe. Permitir edição manual adicionando/removendo células; rejeitar ilha não autorizada ou criar suporte e conexão explícitos. Propagar somente a vizinhança afetada. Instanciar repetidos com IDs semânticos. Testes: 1 e 20 células; três layouts; seeds fixas; remoção de ponte crítica; células comprimidas; jardim e vidro em extremos; varandas nos níveis; GLB com divisórias/vãos e materiais corretos.

## Piloto 4 — Taverna fantástica (F08)

Primeira expansão planejada após fundação. Reusar paredes, vãos, telhado, alpendre, anexos, molduras, letreiro, iluminação e mesas da cafeteria e do motor retangular; não clonar gerador. Variantes medieval de aldeia, porto e floresta. Parâmetros novos: salão, ala de serviço, balanço superior, vigas enxaimel, perfil de cobertura, alpendre, letreiro e área exterior. Reservar acesso ao salão, saída para cozinha e rota de serviço quando interior ativo. Estilo medieval ou fairy fantasy não é shader; modificar proporções, componentes, vigas, beirais e materiais. Teste sem shader, cinco seeds, duas direções artísticas, GLB/OBJ e inspeção headless. Mobiliário opcional via contrato PropCraft e fallback explícito, não dependência obrigatória de conexão.

## Edição por instância e UX

UI: viewport esquerda/centro, inspetor lateral com seleção de família, tipologia, arquétipo e estilo separados; grupos estrutura, superfícies, aberturas, cobertura, componentes, interiores, materiais, diagnóstico, exportação. Seleção hierárquica volume → pavimento → superfície → componente; editor da célula para colmeia; opção global/herdar/local; multi-seleção com valores mistos; undo/redo; reset por grupo ou instância. Exibir valores efetivos e origem do default. Opções incompatíveis ficam desabilitadas com motivo; não mostrar controles sem efeito. Tratar seeds e locks, randomização por subsistema. Atualização em tempo real com preview simplificado e commit final, sem botão aplicar obrigatório. Câmera não deve reenquadrar a cada ajuste se usuário deseja preservar enquadramento. Suporte a teclado, labels acessíveis e estado de erro; manter interface legível e não sobrecarregar com todos os controles simultaneamente.
