# 01 — Arquitetura, receitas, registries e parâmetros

## Responsabilidades e fluxo

```mermaid
flowchart TD
  A[Recipe validation and migration] --> B[Resolve typology and structural archetype]
  B --> C[Program and massing plan]
  C --> D[Floor and space planning]
  D --> E[Surface registry]
  E --> F[Openings and component reservations]
  F --> G[Constraint resolution]
  G --> H[Geometry generation]
  H --> I[Semantic assembly and materials]
  I --> J[Validation and adapters]
  J --> K[Viewport or export]
```

A tipologia define funções e espaços requeridos; o arquétipo descreve topologia e método construtivo; a composição contém volumes e relações; o estilo escolhe componentes compatíveis e preferências; o perfil artístico define tesselação, representação dos materiais e efeitos visuais. Não fazer estilos alterarem silenciosamente o uso, o plano de circulação ou medidas autorais. LOD reduz detalhe sem apagar IDs e conectores lógicos. A direção artística pode ser informada antes da tesselação.

## Contratos ilustrativos TypeScript

Nomes e chaves novos são proposta; validar contra as APIs atuais. O plano deve ser serializável sem instâncias de Three, DOM, funções ou referências cíclicas. Algoritmos puros são serviços de domínio, não métodos armazenados na receita.

```ts
export type StableIdentifier = string;
export type Vector3Value = readonly [number, number, number];
export type QuaternionValue = readonly [number, number, number, number];
export interface TransformValue {
  readonly translationMeters: Vector3Value;
  readonly rotation: QuaternionValue;
  readonly scale: Vector3Value;
}
export interface GeneratorReference {
  readonly familyId: StableIdentifier;
  readonly generatorVersion: number;
}
export interface BuildingRecipeV2 {
  readonly schemaVersion: 2;
  readonly generator: GeneratorReference;
  readonly seed: number;
  readonly typologyId: StableIdentifier;
  readonly structuralArchetypeId: StableIdentifier;
  readonly architecturalStyleId: StableIdentifier;
  readonly architecturalStyleVersion: number;
  readonly artisticProfileId: StableIdentifier;
  readonly conditionId: StableIdentifier;
  readonly detailLevel: 'compact' | 'standard' | 'high';
  readonly interiorMode: 'exterior' | 'shell' | 'rooms' | 'furnished';
  readonly parameters: Readonly<Record<string, ParameterValue>>;
  readonly overrides: readonly InstanceOverride[];
  readonly lockedPaths: readonly string[];
}
export type ParameterValue = string | number | boolean | null;
export interface InstanceOverride {
  readonly targetId: StableIdentifier;
  readonly values: Readonly<Record<string, ParameterValue>>;
}
export interface BuildingPlan {
  readonly id: StableIdentifier;
  readonly volumes: readonly MassVolume[];
  readonly floors: readonly FloorPlan[];
  readonly spaces: readonly SpacePlan[];
  readonly surfaces: readonly SurfaceDefinition[];
  readonly openings: readonly OpeningReservation[];
  readonly components: readonly ComponentInstance[];
  readonly connectors: readonly ConnectorDefinition[];
  readonly reservations: readonly SpatialReservation[];
  readonly supportEdges: readonly SupportEdge[];
  readonly circulationEdges: readonly CirculationEdge[];
}
export interface FamilyDescriptor {
  readonly id: StableIdentifier;
  readonly version: number;
  readonly supportedArchetypeIds: readonly StableIdentifier[];
  readonly supportedTypologyIds: readonly StableIdentifier[];
  readonly parameterDefinitions: readonly ParameterDefinition[];
}
```

Tipos referenciados são detalhados nos capítulos seguintes. Não copiar literalmente interfaces incompletas como se fossem código compilável. Gerar contratos discriminados por família ou validar mapas dinâmicos por schema; evitar union gigantesca contendo todas as opções de todos os imóveis. Registros explícitos rejeitam IDs repetidos e referências ausentes; fallback retangular só na migração legada inequívoca.

## Receita, parâmetros e identidade

- `schemaVersion` versiona o envelope; `generatorVersion` versiona a semântica da família; versão de estilo e componentes quando mudanças alteram resultados. Versão de aplicação não equivale a versão de gerador.
- Preservar representação original de receitas V1, inclusive `generatorId=mushroomHouse` e `generatorVersion=9`. Receitas hive legadas não têm ID específico; inferir da presença do bloco, não inventar versão histórica. Detectar múltiplos blocos, apresentar diagnóstico e oferecer escolha de migração explícita, sem perder campos.
- Migrar em passos puros, sem DOM, sem aleatoriedade global. Criar fixtures de todos os presets atuais, além de receitas exportadas de versões antigas. Não alterar a geometria só por abrir e salvar. Campos desconhecidos: rejeitar em modo estrito; opcionalmente preservar em extensão de roundtrip sem executá-los.
- Identidade de instância: `volume/main/floor/ground/facade/front/opening/entry`, célula `cell/q/r` ou UUID determinístico persistido; não índice de malha, posição em array ou `Math.random()`. Reordenar objetos não pode trocar as personalizações. IDs removidos permanecem como overrides órfãos informados até descarte explícito.
- Coordenadas: metros, Y para cima, convenção +Z frontal para famílias existentes; origem central inferior do asset. Terreno pode ocupar Y negativo. Quaternions normalizados, radianos internamente, graus na UI com conversão explícita. Transformações locais e mundiais documentadas.

### Exemplo de receita V2 (proposta)

```json
{
  "schemaVersion": 2,
  "generator": { "familyId": "modular-building", "generatorVersion": 1 },
  "seed": 48291,
  "typologyId": "residential",
  "structuralArchetypeId": "hexagonal-cellular",
  "architecturalStyleId": "solarpunk",
  "architecturalStyleVersion": 1,
  "artisticProfileId": "realistic-low-poly",
  "conditionId": "maintained",
  "detailLevel": "standard",
  "interiorMode": "rooms",
  "parameters": { "cellRadiusMeters": 3, "cellDepthMeters": 4, "cellCount": 7 },
  "overrides": [ { "targetId": "cell/0/0/facade/front", "values": { "facadeType": "glass" } } ],
  "lockedPaths": ["cellRadiusMeters"]
}
```

## Schema efetivo único

Cada parâmetro declara ID estável, tipo, unidade, label, default, range, step, enum, grupo, dependências, visibilidade, editabilidade, regra de compatibilidade, sub-seed, impacto e versão de introdução. Evitar callbacks não serializáveis em metadados de comandos: registrar IDs das regras, executar no resolvedor. A UI pode acrescentar tradução e formatação, mas não regras de negócio duplicadas. Tipos complexos (polígonos, vetores, curvas e listas de volumes) devem receber schemas próprios e editores específicos.

| Escopo | Exemplos | Herança |
|---|---|---|
| Universal | seed, unidades, orientação, LOD | Obrigatório |
| Tipologia | programa, modo interior | Só onde aplicável |
| Estrutura | largura/profundidade ou raio, quantidade de módulos | Dependente do arquétipo |
| Estilo | perfil de arco, ritmo de fachada, paleta | Defaults, não sobrescrever edição explícita |
| Pavimento | cota, altura, recuo, material | Padrão da estrutura |
| Superfície | espessura, material, contorno e aberturas | Padrão do pavimento |
| Componente | dimensões, construção, articulação | Padrão de tipo |
| Instância | janela específica, célula, ornamento | Override persistente |

Precedência: defaults do motor → tipologia → defaults do estilo compatível → preset → valores compartilhados explícitos → override de grupo/pavimento → superfície → instância. Regras de segurança geométrica validam, não silenciosamente sobrescrevem; normalização de domínio simples pode limitar entradas informando valores efetivos. Renderização artística não modifica a receita autoral. `inherit` remove override; não copia valor atual do pai. Ao trocar estilo, preservar dimensões semanticamente equivalentes e guardar personalizações específicas inativas. Ao trocar arquétipo, preservar apenas equivalências comprovadas, informar incompatibilidades; transação falha mantém última cena válida. Undo/redo por patches de receita, não cópias de malhas.

## Parâmetros compartilhados de partida

Intervalos são sugestões para modelos de jogo, não normas. O schema da família pode restringir ou ampliar; nunca forçar raios em famílias retangulares ou pavimentos em volumes sem piso.

| ID | Tipo/unidade | Faixa de protótipo | Dependência / impacto |
|---|---|---|---|
| widthMeters, depthMeters | number/m | 2–80 (step 0,1) | Apenas planos com extents equivalentes; massing |
| floorCount | integer | 1–60 | Apenas edifícios com pisos; estrutura/circulação |
| floorHeightMeters | number/m | 2–8 (0,05) | altura livre após laje; estrutura |
| foundationHeightMeters | number/m | 0–4 (0,05) | terreno e acesso; apoio |
| wallThicknessMeters | number/m | 0,08–1,5 (0,01) | contorno e aberturas |
| slabThicknessMeters | number/m | 0,08–1 (0,01) | pisos e escadas |
| openingWidthMeters, openingHeightMeters | number/m | 0,3–12 (0,05) | limitado pelo host |
| roofOverhangMeters | number/m | 0–3 (0,05) | encontros e reservas |
| facadeRhythmMeters | number/m | 0,5–8 (0,05) | ritmo de fachada |
| ornamentDensity | ratio | 0–1 (0,05) | decoração sem alterar vãos |
| wearIntensity | ratio | 0–1 (0,05) | material/textura |
| textureScaleMeters | number/m | 0,05–10 (0,05) | repetição física |
| clearanceMeters | number/m | 0–1 (0,01) | semântica por componente |
| seed | integer | faixa legada ou uint32 versionado | PRNG |

## Determinismo e randomização

Derivar streams estáveis por `seed + familyId + generatorVersion + componentStableId + purpose`. Manter derivação legada onde preservar hashes. Não usar índice de enum, ordem de chamadas ou relógio. Separar structure, facade, roof, interior, decoration, vegetation, wear, material. Randomizar apenas parâmetros ativos/destravados, respeitar grupos correlacionados (largura/ritmo, altura/laje, degraus/nível, células/conectores). Limitar tentativas e emitir diagnóstico se combinação impossível. Re-sortear decoração não move portas. Testar mesmas receitas em Node e browser, tolerância para floats e hashes normalizados documentados.

## Migração incremental

1. Capturar fixtures e baseline antes de mudanças; adicionar testes de contrato sem alterar geradores.
2. Introduzir envelope V2 e resolver por ID, com adaptadores V1 mantendo `BuildingParameters` como entrada dos geradores antigos.
3. Extrair schemas por família e metadados serializáveis; UI e comandos consomem mesmo registry. Modularizar `recipe-document.ts` por família.
4. Adotar `BuildingPlan` no piloto retangular e comparar outputs antigos; depois cogumelo e colmeia. Apenas então migrar demais famílias.
5. Mover geração para dados de malha onde houver benefício mensurado (workers, interoperabilidade). Three permanece adaptador de render e export; não reimplementar algoritmos estáveis apenas para trocar tipos.
