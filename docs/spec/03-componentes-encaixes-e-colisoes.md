# 03 — Biblioteca de componentes, fitting, apoio e conflitos

## Contrato

```ts
export interface ConnectorDefinition {
  readonly id: string;
  readonly ownerId: string;
  readonly role: string;
  readonly localTransform: TransformValue;
  readonly profileId: string;
  readonly compatibleProfileIds: readonly string[];
  readonly linearToleranceMeters: number;
  readonly angularToleranceRadians: number;
}
export interface SpatialReservation {
  readonly id: string;
  readonly ownerId: string;
  readonly kind: 'occupied' | 'clearance' | 'movement' | 'support' | 'opening';
  readonly volume: ReservationShape;
  readonly policyId: string;
}
export interface ComponentInstance {
  readonly id: string;
  readonly componentTypeId: string;
  readonly version: number;
  readonly hostSurfaceId?: string;
  readonly parentId?: string;
  readonly transform: TransformValue;
  readonly materialSlots: Readonly<Record<string, string>>;
  readonly parameters: Readonly<Record<string, ParameterValue>>;
}
export interface ComponentResult {
  readonly instanceId: string;
  readonly meshes: readonly MeshData[];
  readonly connectors: readonly ConnectorDefinition[];
  readonly reservations: readonly SpatialReservation[];
  readonly supportEdges: readonly SupportEdge[];
  readonly diagnostics: readonly Diagnostic[];
}
```

Na transição, `meshes` pode ser um handle de geometria do adaptador existente; contrato final não depende de DOM ou materiais Three. Componentes recebem dimensões resolvidas e superfície/host, não `BuildingParameters` inteiro. Gerador de portas não conhece estilos de imóveis: recebe perfil, mecanismo, peças, material e abertura. Design fornece defaults e regras de seleção. Elementos rígidos preservam escala de hardware e orientação; flexíveis podem deformar dentro de limites declarados.

## Encaixes e colisões

1. Planejar envelope e superfícies, reservar circulação e apoios principais. 2. Reservar portas e janelas e gerar contorno de corte. 3. Reservar movimento, varandas e escadas. 4. Inserir estrutura secundária e ornamentos. 5. Inserir decoração/props/plantas. 6. Validar todas as relações e emitir diagnóstico. Ordem de prioridade por semântica; se peça opcional conflita com saída obrigatória, adaptar/omitir peça opcional, não bloquear saída. A prioridade deve ser consistente com locks e edição explícita.

| Contato | Permitido | Verificação |
|---|---|---|
| Parede/laje | União intencional, face de apoio | Volume e borda coerentes, sem z-fighting de faces visíveis |
| Marco/parede | Encaixe no contorno recortado | Envelope do marco dentro do vão com folga declarada |
| Vidro/montante | Contato de fixação | Não atravessar área opaca de modo visível |
| Porta/obstáculo | Apenas dobradiça, batente fechado | Volume varrido durante abertura; não bloquear passagem declarada |
| Telhado/parede | Apoio e sobreposição de encontro | Sem lacunas ou interseção indevida em vãos |
| Varanda/suporte | Contato em pontos de suporte | Caminho lógico até raiz, piso na cota da porta |
| Ornamento/host | Pequena penetração de fixação autorizada | Profundidade limitada, normal e tangente corretas |
| Vegetação/jardineira | Raízes/base na área plantável | Sem atravessar fachada ou passagem além de máscara permitida |
| Volume mágico | Suspensão intencional | Root supportMode=fictitious com diagnóstico informativo, não falso erro |

Broad phase: índice espacial por nível/volume, AABB. Narrow phase: OBB/SAT onde volumes orientados bastam; polígono 2D na superfície para vãos; interseção de triângulos e consultas de proximidade com BVH para cascas e formas irregulares. BVH deve usar transformações atualizadas; refit/rebuild conforme alterações. Não usar sinal de distância de malha aberta como prova de interior. Distinguir toque, penetração, coplanaridade, sobreposição autorizada e conflito. Configurar tolerância absoluta em metros mais termo relativo à dimensão, testar escalas; ponto inicial 0,001 m para encaixes simples, não universal. Manter tolerância numérica separada de folga artística/funcional.

### Algoritmo de resolução limitado

Para cada conflito em ordem estável, identificar componente prioritário e política (fixed, reposition, resize, regenerate, omit). Buscar candidatos dentro da superfície e reservas livres; custo combina deslocamento, redução de dimensão e impacto visual. Não mover elementos travados. Revalidar contatos e conexões após ajuste; limite de iterações e detecção de repetição de estado. Se não existir solução, retornar `spatial.unsatisfied` com IDs, posição, tipo, profundidade, tentativa e alternativas. Em transação inválida, preservar asset anterior. Não executar loop sem limite e não ocultar o conflito com alteração de câmera.

### Grafo de suporte

Nós representam elementos semânticos, não cada triângulo; arestas dirigidas da peça ao suporte. Raízes: terreno/fundação, base independente declarada ou suspensão fictícia autorizada. Validar caminho de cada peça que exige apoio até raiz; ciclos isolados não são suporte. Para peças suspensas, suporte é o teto/cabo/parent, não raycast vertical abaixo. Usar pontos/amostras de contato e normal, não somente AABB. A heurística existente de peças flutuantes é diagnóstico preliminar; preservar API enquanto adiciona diagnóstico preciso.

### Movimento

Portas, janelas, venezianas, portões, persianas e plataformas declaram pivot local, eixo, intervalo e estado; calcular envelope conservador por trajetória ou amostrar poses com passo adaptativo e bound do deslocamento entre amostras. Testar fechado, aberto, intermediário e extremos. Componentes articulados preservam IDs e pivôs quando exportados. Não reconstruir toda geometria para uma rotação simples. Para dobradiça e batente, declarar contato permitido. Reportar bloqueios e amplitude efetiva sem alterar silenciosamente o estado solicitado.

## Validação e diagnóstico visual

Comando `spatial.conflicts` retorna pares e regiões; `spatial.resolve` executa patch transacional; `scene.supports` distingue aproximação e prova geométrica. Overlay com sockets, normais, volumes, linhas de suporte, contatos permitidos, reservas e circulação. Selecionar por ID mesmo após batching. Testes sintéticos: duas caixas tangentes vs penetrantes; caixa em arco vazado (AABB sobreposta mas sem interseção); cadeia flutuante A→B; órfão perto de Y=0; janela ao lado da abertura; porta aberta invade coluna; escada termina abaixo da laje; ornamento aderente permitido; módulo suspenso mágico. Testar também as cinco seeds por piloto e casos extremos de controles.
