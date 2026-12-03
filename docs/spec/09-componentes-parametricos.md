# 09 — Dicionário de componentes construtivos compartilhados

Este dicionário é uma proposta de contrato normativo para a biblioteca. Cada componente possui ID, versão, parâmetros explícitos, material por slot, dimensões e superfície host, metadados de encaixe, política de contato e aceite. As faixas são iniciais, em metros salvo indicação. Não são dimensionamento de construção real. Um componente não sabe qual estilo o escolheu: recebe valores resolvidos. Um estilo que utiliza o mesmo perfil, dobradiça ou arco consome o mesmo gerador. Não criar peças sem consumidor real; implementar de acordo com a ordem dos pilotos.

## Regras paramétricas transversais

`widthMeters`, `heightMeters`, `depthMeters`, `thicknessMeters`, `radiusMeters`, `profileId`, `materialSlotId`, `clearanceMeters`, `spacingMeters`, `count`, `curveId`, `ornamentDensity`, `condition`, `seed` e `detailLevel` só são compartilhados quando possuem a mesma semântica. Um arco de vão tem largura livre distinta da largura externa da moldura; não reutilizar chave que representa medida diferente. Valores numéricos finitos e positivos onde necessário, contagens inteiras, relações entre espessura e raio validadas, step coerente na UI. Não forçar todos os parâmetros em todas as peças. Default sempre documentado por componente, host e estilo. As tabelas abaixo definem o domínio de partida; defaults finais vêm de fixtures atuais ou protótipos aprovados.

| ID de componente | Parâmetros propostos / faixas iniciais | Motor e contrato de montagem | Aceite específico |
|---|---|---|---|
| foundation | footprint; height 0,05–4; offset; steps 0–12 | Extrusão ou terreno; raiz de suporte | Base acompanha terreno; acesso não soterrado |
| slab | polygon; thickness 0,08–1; cutouts | Extrusão poligonal; cota do piso | Furos de escada reais, sem face coplanar duplicada |
| column | height 0,5–30; section; radius 0,05–2; taper 0–0,8 | Revolução/extrusão; sockets base/topo | Ambos extremos conectados |
| beam | span 0,5–30; section; depth; bevel | Sweep reto; sockets extremos | Não atravessa vãos ou volume reservado |
| truss | span; rise; panelCount 2–30; memberRadius | Grade triangulada; nós canônicos | Barras coincidem nos nós; suporta cobertura visual |
| buttress | height; projection; profile; count | Extrusão/loft; ancoragem parede/solo | Apoio e encontros claros |
| wall-panel | contour; thickness 0,08–1,5; openings; finish | Polygon clipping + extrusão | Aberturas e reveals reais; normal correta |
| partition | contour; thickness; doorCutout | Extrusão; encontro piso/teto | Divisória não bloqueia rota declarada |
| cladding | moduleWidth 0,05–4; pitch; thickness; pattern | Tiling/instancing; superfície e máscara | Não recobrir aberturas; juntas estáveis |
| timber-frame | beamWidth; diagonalAngle; gridSpacing; joints | Sweep/extrusão; recortar máscara | Sem vigas sobre vidro ou portal |
| organic-shell | profile; thickness; curvature; sampling | Loft/patch; interior/exterior, bordas | Sem autointerseção; vãos fechados nas bordas |
| cellular-module | polygon; depth; wallThickness; faceProfiles | Tiling e extrusão; interfaces canônicas | Células vizinhas sem divisória duplicada |
| roof-flat | polygon; thickness; parapetHeight; drains | Extrusão; apoio em paredes | Contorno cobre envelope; reserva de escada |
| roof-pitched | roofType; rise; slopeDegrees 5–80; overhang 0–3 | Plano poligonal; encontros, cumeeira | Sem buracos; cobertura não corta paredes |
| roof-curved | profile; span; rise; thickness | Loft/sweep; costelas | Bordas e cumeeira contínuas |
| dome | radius 1–50; riseRatio; thickness; opening | Revolução/casca | Polo não degenerado, base fechada |
| geodesic-frame | radius; frequency 1–5; strutRadius; baseCut | Subdivisão e grafo de barras/painéis | Nós/arestas únicos e anel de base |
| eave | projection; profile; thickness | Sweep da borda | Encontros sem autointerseção |
| gutter | section; radius; slope; outlet | Sweep; socket de calha e descida | Tubo conectado; sem flutuação |
| chimney | section; height; cap; flueCount | Extrusão/revolução; host roof | Ancorada à cobertura; não atravessa acesso |
| opening | contour; clearWidth; clearHeight; reveal; clearance | Recorte no domínio do host | Mesma fronteira consumida por marco e parede |
| arch | span 0,3–12; rise; profile round/pointed; thickness | Contorno 2D e extrusão | Arco mantém vão livre; suporte nos lados |
| frame | contour; width 0,02–0,5; depth; profile | Sweep/extrusão; encaixe no opening | Moldura não flutua nem invade passagem |
| door-leaf | clearWidth 0,5–8; height 1–6; thickness; panelCount | Painéis; pivot local no marco | Folha cobre vão em fechado, abre sem cruzar obstáculos |
| sliding-door | leaves 1–6; trackLength; overlap; travel | Folhas e trilho; envelope varrido | Trilho suficiente, abertura útil |
| circular-hatch | radius 0,3–4; rim; mechanism; swing | Revolução, pivot | Folha e marco concêntricos, envelope livre |
| window | contour; paneCount; mullionWidth; recess | Moldura + vidro; host opening | Vidro encaixado; material correto |
| stained-glass | motif; divisions; colors; leadWidth | Painéis e traçado de contorno | Padrão dentro da abertura; baixo LOD usa textura |
| shutter | leaves; louverCount; angle; hinge | Painel/ripado e articulação | Não atravessa parede em movimento |
| blind | type; slatCount; tilt; extension | Instâncias e pivôs | Movimento dentro do volume da janela |
| louver | pitch 0,05–1; slatWidth; angle; support | Tiling/sweep; fachada | Não ocupa vão reservado |
| hinge | axis; length; radius; limits | Geometria rígida; sockets | Pivot e eixo corretos |
| handle | profile; width; offset; mountPoints | Sweep/extrusão; folha | Pontos de contato e altura consistentes |
| awning | width; projection 0,2–5; slope; scallop | Casca/painel; apoio em fachada | Não cruza porta aberta; inclinação coerente |
| balcony | footprint; depth 0,3–4; slab; level | Laje, apoio, guardas | Cota coincide com soleira; entrada livre |
| railing | path; height; spacing; type; cornerJoin | Sweep/instância; borda transitável | Continuidade e retorno; não bloquear entrada |
| stair | startLevel; endLevel; width; tread; maxRise; route | Resolver número inteiro de degraus e cotas | Chega exatamente ao nível; patamar e folga |
| ramp | start/end; run; width; slope; landing | Superfície inclinada e reservas | Conecta níveis sem interseção |
| bridge | span; width; deck; supportMode; curvature | Sweep/laje; dois sockets | Extremos coincidentes; circulação contínua |
| pergola | footprint; spacing; beamSection; height | Grade; apoio de colunas | Pilares fora da rota; travessas conectadas |
| planter | footprint; depth; soilLevel; plantSlots | Extrusão; superfície de apoio e slots | Plantas dentro da área e com apoio |
| solar-panel | width; length; cells; tilt; azimuth | Grade; ancoragem em roof | Não atravessa chaminé ou cobertura; suporte visual |
| lantern | size; profile; mounting; lightColor | Componentes rígidos; socket e normal | Contato com host; emissivo opcional |
| sign | text; width; depth; style; mounting | Painel/mesh de texto; reserva e anchor | Texto legível; sem marcas copiadas |
| molding | profile; path; width; depth | Sweep; contorno da abertura | Cantos e juntas coerentes |
| cornice | profile; projection; bandHeight | Sweep/perímetro | Termina em encontros; não invade vãos |
| relief | motif; scale; repeat; depth | Relevo/texture conforme LOD | Não extrapola máscara e espessura |
| pipe | outerRadius; thickness; path; elbows | Sweep; conectores extremos | Raio de curvatura válido; tubulação conectada |
| cable | radius; slack; path; mountSpacing | Sweep; ancoragens | Extremidades ligadas, sem cruzar passagem |
| ventilation-grille | width; height; pitch; angle | Painel com recortes/ripas | Vão ou máscara coerente |
| gear | teeth 6–120; radius; thickness; bore | Extrusão radial; eixo/pivot | Dentes válidos; folga e movimento quando articulado |
| crystal | facets; radius; height; emission | Loft facetado; base/suspensão | Sem degeneração; apoio ou exceção declarada |
| woven-surface | fiberRadius; spacing; pattern; host | Sweep em superfície e versão texturizada | Trama recortada em vãos; orçamento de segmentos |
| branch | length; taper; curvature; children | Sweep e grafo | Junções e suporte explícitos |
| terrain-patch | bounds; elevation; slope; masks | Heightfield/mesh | Sem terra dentro de interior; apoios reais |
| connector | profile; dimensions; tolerance; orientation | Interface semântica e visual opcional | Compatibilidade simétrica, transforms coincidentes |

## Reuso explícito entre estilos

| Componentes | Estilos que especializam o mesmo contrato |
|---|---|
| arco + moldura + vitral | românica, gótica, art nouveau, élfica, medieval |
| coluna + cornija + relevo | clássica, renascentista, barroca, rococó, dwarven |
| telhado + beiral + madeira | alpina, japonesa, escandinava, medieval |
| tubo + rebite (detalhe de cladding/relief) + engrenagem | industrial, steampunk, clockpunk, dieselpunk, sci-fi |
| brise + ripado + jardineira + solar | modernismo brasileiro, solarpunk, high-tech |
| casca + membrana (variante organic-shell) + ramo | biomimética, orgânica, biopunk, atlante |
| painel + friso + cápsula | art déco, atompunk, clean futurism, Y2K |
| módulos + conectores + pontes | casa-colmeia, contêiner, habitat, estação orbital |

## Como especializar sem duplicar

Exemplo: `arch` recebe `profileId=round` em Românica, `pointed` em Gótica, `organic` em Élfica. O perfil fornece curva 2D; mesma rotina valida contorno e gera extrusão, revela e moldura. O estilo ajusta `rise`, espessura e material; a superfície host restringe largura/altura. Se uma ogiva não cabe, não reduzir automaticamente abaixo da largura livre mínima sem diagnóstico. `pipe` recebe seção circular de cobre em Steampunk, quadrada de aço em Industrial, duto de polímero em Sci-Fi; a geometria de sweep é compartilhada. `woven-surface` de ninho e sombreamento Solarpunk usa mesma trama sobre hosts distintos, com perfil e LOD próprios. O mesmo ID de parâmetro é utilizado somente se a medida tiver a mesma semântica e unidade. Criar testes parametrizados para cada perfil e host representativo.
