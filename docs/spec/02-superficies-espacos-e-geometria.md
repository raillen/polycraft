# 02 — Plano arquitetônico, superfícies e motores geométricos

## Representação intermediária

Um volume tem contorno, altura, transformação, proprietário e papel (principal, anexo, torre, conector, cobertura). Um pavimento tem cota superior do piso, altura livre, footprint, superfície de piso, perímetro e reservas. Uma superfície tem fronteira finita e orientação; não confundir bounds com contorno efetivo. Em modelos externos, um espaço pode ser apenas semântico; não declarar navegabilidade sem casca e passagens reais. Todo `BuildingPlan` registra modo de interior e limitações.

```ts
export interface SurfaceDefinition {
  readonly id: string;
  readonly ownerId: string;
  readonly role: 'wall' | 'floor' | 'ceiling' | 'roof' | 'terrain' | 'shell';
  readonly geometry: SurfaceGeometry;
  readonly thicknessMeters: number;
  readonly materialSlotId: string;
  readonly boundary: readonly PolygonLoop[];
}
export interface SurfaceSample {
  readonly position: Vector3Value;
  readonly normal: Vector3Value;
  readonly tangent: Vector3Value;
  readonly bitangent: Vector3Value;
}
export interface OpeningReservation {
  readonly id: string;
  readonly surfaceId: string;
  readonly contour: PolygonLoop;
  readonly componentId: string;
  readonly throughWall: boolean;
  readonly clearanceMeters: number;
}
```

`SurfaceGeometry` é union discriminada para plano, perfil de revolução, loft, sweep, patch/casca e superfície composta. `PolygonLoop` define pontos UV locais ordenados, winding e furos. Serviços: `sampleSurface`, `projectPointOntoSurface`, `createSurfaceFrame`, `clipOpeningToBoundary`, `surfaceDistance`, `createOffsetSurface`, `planOpening`. Normal e tangentes são ortonormais; rejeitar derivadas degeneradas, tratar costura periódica e polos. Em superfícies curvas medir dimensões por comprimento de arco/métrica local; não confundir UV normalizado com metros. Coordenadas da abertura devem ser convertidas para a mesma parametrização utilizada pelo gerador da parede. O marco acompanha o recorte, não outra fórmula independente.

## Motores estruturais

| Motor | Dados / algoritmos | Casos-limite e testes |
|---|---|---|
| Painéis retangulares | contornos 2D, espessura, polygon clipping, triangulação com furos, extrusão e reveals | vãos próximos a cantos, recorte total, espessura positiva, orientação das faces, encontros de paredes/lajes |
| Planta poligonal | polígonos simples/holes, interseção/união, offsets de borda | L/U/T, reentrância, segmentos curtos, offset que colapsa; cobertura não atravessa pátio |
| Revolução | perfil radial/vertical ordenado; anéis, tampas, vãos por setores | seam UV, polo de raio zero sem triângulos degenerados, perfil com espessura válida |
| Loft | seções com correspondência estável de vértices; interpolação e frames | mudanças de raio, torção, ligação de seções, autointerseção e caps |
| Sweep | caminho amostrado por arco, frame por transporte paralelo, seção | curvatura maior que raio da seção, cantos miter/bevel, twist acumulado, tubos fechados |
| Tiling celular | coordenadas discretas, vizinhança, chave de face canônica, graph adjacency | faces compartilhadas únicas, células removidas, passagens alinhadas, suporte até raiz |
| Modular empilhável | módulos com sockets, layout 3D, restrições de ocupação | conectores de tamanho diferente, orientação oposta, grafo desconectado, repetição |
| Casca paramétrica | patch/loft espesso; offset interno/externo; contornos recortados | degeneração em curvaturas fortes, bordas/costuras, vãos em zonas de grande curvatura |
| Geodésico | subdivisão do icosaedro, normalização radial, solda, recorte plano, barras por aresta única | frequência 1–5, base cortada, nós coincidentes, painéis sem inversão |
| Ramificação | grafo de ramos, sweep afunilado, sockets, junções explícitas | ramos coincidentes, apoios, passagem interna, detalhe progressivo |
| Terrain | heightfield/mesh, máscaras de exclusão, raycast de apoio, recortes | solo inclinado, degraus de fundação, entrada não soterrada, continuidade da malha |
| Composição | grafo de volumes, interfaces e pontes; solver limitado | anexos desconectados, colisão entre volumes, escadas que não chegam à cota |

Preservar `facade-wall.ts`: subtração planar de contornos com polygon-clipping, triangulação com furos, faces internas/externas, reveals e UV física. Estender para polígonos arbitrários com testes antes de extrair. Para cortes em superfície curva, preferir recortar no domínio paramétrico e reconstruir bordas; CSG 3D apenas quando cortes atravessam múltiplas superfícies e custo/robustez comprovados. CSG não deve corrigir encaixes de forma indiscriminada. Validar tolerâncias e autointerseção. Para cascas, espessura interna/externa e contorno de abertura são essenciais; não usar face dupla como substituto de espessura quando interior é requerido.

## Layout e circulação

Programa funcional define ambientes obrigatórios, opcionais, adjacências preferidas, requisitos de acesso e pontos externos. Algoritmo inicial: dividir footprint retangular por BSP com restrições de área/aspecto, criar corredor, escolher aberturas em fronteiras compartilhadas, reservar escada e validar grafo. Em pátios, usar subpolígonos de ala; radial por setores; celular por módulo. Solver com limite de tentativas e fallback explicitamente marcado como layout parcial, não sucesso. AABB serve como filtragem, não como prova de passagem. Para verificar circulação, erodir polígonos transitáveis pelo raio do agente configurável e testar conectividade com obstáculos. Escadas e rampas têm conexões entre níveis e largura livre; nenhum teleporte entre volumes salvo modo fictício explicitamente selecionado.

| Tipologia | Programa mínimo para modo rooms | Adjacências prioritárias |
|---|---|---|
| Residência | entrada, estar, cozinha, dormitório, sanitário | entrada→estar; estar→cozinha; dormitórios acessíveis |
| Restaurante/taverna | salão, serviço, cozinha, entrada | entrada→salão; cozinha→serviço; mesas fora do corredor |
| Hotel | lobby, corredor, quartos | entrada→lobby→circulação→quartos |
| Escola | entrada, salas, corredores, pátio quando presente | corredor liga salas, pátio acessível |
| Hospital | recepção, alas, atendimento, circulação | acessos e alas distintos; não simular conformidade médica |
| Industrial | produção/estoque, doca, apoio | docas→estoque; corredores sem pilares bloqueando |
| Habitat | módulos de uso, airlock visual, corredor | entrada→conector→módulos; não simular pressão |
| Religioso/fantasia | entrada, nave/salão, áreas laterais | percurso central desobstruído |

## Critérios por modo de interior

Exterior: sem promessa de navegação; vãos podem ser fechados por vidro/painéis. Shell: parede espessa, volume interno verificável, piso e acessos reais quando declarados. Rooms: divisórias, portas e grafo transitável. Furnished: reservar pegada de mobiliário, volumes de interação, apoio e rotas. Game-ready: exportar colisores simplificados, IDs, sockets e dados de navegação; não afirmar navmesh gerado se houver apenas polígonos de circulação. Render de corte, vista superior e ocultação de teto são recursos de visualização, não alterações da malha exportada.
