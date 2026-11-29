# Fundação da expansão arquitetônica

[Índice](README.md) · [Fundação de props](../props/FUNDACAO_TECNICA.md)

## Estado e compatibilidade

**Atualização de referência:** na main `8fd8e7a`, o catálogo possui cinco presets, incluindo Casa Terraço, e GLB já existe no editor estável. O04 está em revisão experimental no PR #3. O [contrato comum](CONTRATO.md) e as [fichas completas](ESPECIFICACAO.md) complementam e atualizam o plano inicial abaixo, que descreve a situação histórica de `21ec67a`. A composição de cenários fica fora do escopo atual.

A main contém quatro presets de edifícios, arquitetura opcional e Realistic Low Poly. A branch [codex/edificio-de-referencia](https://github.com/raillen/polycraft/tree/codex/edificio-de-referencia) possui Casa Terraço, reservas volumétricas, fachada com vãos, diagnóstico e GLB; [feat/p0-procedural-props](https://github.com/raillen/polycraft/tree/feat/p0-procedural-props) contém experimentos de vegetação. Esses trabalhos não estão integralmente na main na revisão de referência `21ec67a`. Reconciliar diffs e testes antes de extrair componentes. Não fazer merge cego nem substituir as melhorias de shader. GLB é uma capacidade a integrar, não garantida na main.

## Contrato e fronteiras

Reutilizar o contrato de AssetRecipe e AssetMetadata da fundação P0–P4; metros, Y para cima, pivô central inferior, seed versionada, parâmetros tipados por família. Separar arquétipo (forma e uso), tema, estilo geométrico, material/shader, condição e LOD. Não criar dezenas de flags em BuildingParameters. Preservar receitas antigas e os quatro presets. Validar valores finitos, limites, enumerações e versões; derivar sub-seeds por componente. Proposta de pasta `src/generators/architecture/<family>` apenas quando necessário; reusar `src/building` antes de extrair interfaces. DOM apenas em UI/rendering.

## Motores e dependências

| Motor | Estratégia | Primeiras famílias |
| --- | --- | --- |
| Panel + Assembly | Divisões, reservas de vãos, pilares, sockets e componentes existentes | A02, A07, A19, A20 |
| Layout | Grafo de circulação, polígonos de lotes, volumes de reserva | A01, A05, A12, F06 |
| Revolution | Perfis radiais, anéis e tampas; espessura positiva | A27, O04, F10 |
| Loft + Sweep | Seções interpoladas, frames estáveis, UV por arco e testes de autointerseção | O01, O07, A23, S06 |
| Shell (novo, somente quando necessário) | Superfície paramétrica com faces internas/externas, costura e recortes; evitar booleanas frágeis | S02, O05, O02 |
| Geodesic (novo) | Icosaedro subdividido, solda de vértices, corte e anel de base | S05 |
| Tiling + Instancing | Repetição com LOD e consolidação por material | A09, O06, S01, S09 |
| Terrain + Scattering | Máscaras de solo, apoio, slots de vegetação e recortes | O02, O03, O08, F05, S08 |

Priorizar topologia indexada quando possível, UV contínua em escala física, normais corretas, tolerâncias de encaixe documentadas. Para cascas, testar orientação, espessura, borda e abertura; para fachadas, recortar o contorno efetivo em vez de pintar portas. Para pisos, conectores de passagem no mesmo nível. Interiores são opcionais e só disponíveis quando modelados; não fingir circulação onde há volume sólido. Flutuação intencional deve ter tag de suporte fictício e não passar como erro de base.

## Materiais e shaders

Reusar reboco, tijolo, concreto, madeira, telha, pavimento, grama, solar, vidro e emissivos existentes. Para novas superfícies, planejar bibliotecas de pedra, metal pintado/corrugado, tecido, terra/regolito, fibras/casca, água, vidro colorido, cristal e membranas. Separar tintura de base color, normal +Y, roughness, AO e metalness linear (ORM RGB), emissivo e transparência. Height deriva relevo sem alterar geometria; sem aplicar bump e normal duplicados. UV2 acompanha UV quando AO requer. Testar textura 0 e 1, dia/noite, wireframe, shader padrão e Realistic Low Poly. As imagens fotorealistas externas continuam pendentes de versionamento; não tratá-las como entregues. Materiais novos precisam de licença ou geração própria, fallback e revisão visual.

## LOD e orçamento inicial

| Classe | LOD0 triângulos | LOD1 | LOD2 |
| --- | ---: | ---: | ---: |
| Construção pequena | 3–15 mil | 1–5 mil | 200–1.500 |
| Edifício médio | 10–40 mil | 3–15 mil | 500–4 mil |
| Torre/edifício modular | 20–80 mil | 5–25 mil | 1–8 mil |
| Casca orgânica/cúpula | 8–40 mil | 2–12 mil | 500–3 mil |
| Complexo composto | 40–150 mil | 10–50 mil | 2–15 mil |

Hipóteses de prototipagem, não metas comprovadas. Medir triângulos, draw calls, tempo de reconstrução, GPU e memória em cena e dispositivo fixos. LOD1 reduz subdivisão e adornos, LOD2 preserva massa e aberturas principais; nunca elimina conectores lógicos. Instanciar partes repetidas e usar textura para microdetalhes; exportar instâncias de modo compatível. Evitar reconstrução a cada movimento do slider quando só o material mudou.

## Critérios de aceite comuns

- Receita idêntica gera malha, metadados e seed idênticos; testar limites e cinco seeds fixas.
- Geometria finita, índices dentro do limite, normais orientadas, sem degeneração ou autointerseções inesperadas; testar vãos, apoio, conectores e circulação quando aplicável.
- Frente, costas, lateral, topo, três quartos e detalhes com câmera e luz fixas; comparar Standard/Clay e Realistic Low Poly; não confundir imagem conceitual com captura real.
- Controles com rótulos, teclado, valores válidos, opções dependentes e restauração; famílias indisponíveis ficam planned.
- Validar OBJ (geometria) e JSON (receita), preservar regressões; integrar GLB/glTF em etapa própria e reimportar para verificar UV, normais, materiais e pivôs. Shaders customizados não são automaticamente portáveis.
- Executar npm test e npm run build, e WebGL em uma sessão por vez quando houver mudança de interface/motor. Registrar evidências e limitações no PR. Não alegar desempenho, engenharia estrutural ou segurança habitacional reais com base em modelos visuais.

## Entrega por família

Um PR pequeno: protótipo, contrato, testes, integração UI e exportação, miniatura do editor e documentação. Usar as fichas como requisitos de arte e invariantes, não como promessa de funcionalidades. A primeira entrega experimental recomendada é O04 casa-cogumelo, com Revolution e cobertura parametrizada, seguida de S01 cápsula e O06 colmeia.
