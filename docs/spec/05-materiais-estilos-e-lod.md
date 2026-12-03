# 05 — Materiais, direção artística, níveis de detalhe e exportabilidade visual

## Contratos de material

Material semântico identifica slots: foundation, exteriorWall, interiorWall, roof, floor, frame, doorLeaf, glazing, hardware, trim, vegetation, emissive. Slots específicos por instância podem sobrescrever grupo. Material autoral define baseColor em sRGB, normal (+Y com convenção documentada), roughness, metalness, AO e emissive (dados lineares onde apropriado), alphaMode, opacity, transmission opcional, escala física, rotação e seed de desgaste. Manter metadados da fonte e licença. PBR comum para PolyCraft/PropCraft; efeitos de shader ficam em adaptadores. Separar aparência autoral de perfil artístico (natural, warm, dramatic, monochrome), que hoje aplica saturação/tinta/finish. Trocar perfil não altera cores salvas. Resolver defaults de estilo → preset → override explícito; condição aplica desgaste em camada não destrutiva. Materiais importados são opcionais, com fallback procedural e validação de tamanho/tipo; não exigir Internet para abrir receita local.

| Família | Slots e controles | Uso |
|---|---|---|
| Alvenaria | tamanho dos tijolos, junta, irregularidade, reboco | medieval, industrial, residencial |
| Pedra | escala, blocos, relevo, veios, musgo | clássica, gótica, dwarven |
| Concreto | porosidade, juntas, marcas de forma, roughness | brutalismo, modernismo |
| Madeira | veios, orientação, tábua, verniz, desgaste | chalé, japonesa, colmeia |
| Cerâmica | módulo de telha, esmalte, azulejo, grout | mediterrânea, atompunk |
| Metal | aço, cobre, latão, pintura, corrugação, oxidação | industrial, steampunk |
| Vidro | transparência, tintura, roughness, caixilho | modernista, vitral, sci-fi |
| Fibras e tecido | trama, densidade, costura, translucidez | toldo, ninho, solarpunk |
| Orgânico | casca, lamela, membrana, manchas, nervuras | cogumelo, biopunk |
| Sintético | polímero, acrílico, painéis, laminados | Y2K, clean futurism |
| Cristal/emissivo | facetas, absorção/tinta, intensidade, distribuição | magipunk, atlante |
| Terra/pavimento | estratos, grão, cobertura vegetal, juntas | eco-domo, lote e ruínas |

UV por comprimento/área física; UV2 para AO conforme revisão Three. Não aplicar normal e bump redundantes sem justificativa. Separar ruído de superfície de microgeometria; usar textura para juntas e ornamentos pequenos em LOD baixo. PBR e modos não PBR respeitam escala comum de textura. Variar desgaste por superfície e exposição: umidade, base, quinas, chuva, orientação; evitar sujeira aleatória sem relação construtiva. Não alterar colisão pela textura. Iluminação autoral local opcional, sem sombras direcionais baked obrigatórias. No export, distinguir alpha MASK/BLEND e limitações de refração/emissão.

## Triplanar e fidelidade de GLB

O bake atual em `rendering/triplanar-bake.ts` usa projeção pelo eixo dominante. Para preservar mistura triplanar, gerar UV atlas sem overlaps não intencionais, rasterizar posições e normais na UV, amostrar três projeções usando mesmos pesos, escala, orientação, tintura e espaço de cor do shader; para normal maps converter da base triplanar para espaço tangente final. Padding/dilation entre ilhas, mipmaps e orientação Y coerentes. Baking pesado é tarefa de exportação cancelável, não slider. Comparar imagens em câmera e luz fixas com material standard, vistas em costuras e superfícies curvas; medir diferença de cor com tolerância acordada. Se não houver equivalência, expor `approximate` ou `unsupported` no manifesto. Não afirmar bake exato sem teste de reimportação. Manter export atual durante migração.

## Perfis artísticos (propostos além dos existentes)

| Perfil | Geometria | Textura e render | Regra |
|---|---|---|---|
| Standard/Clay | topologia autoral | cor neutra | qualidade verificável sem shader |
| Realistic Low Poly | silhueta econômica e detalhes seletivos | PBR/realista, roughness e normal | materiais em escala |
| Stylized HQ | formas limpas, chanfros seletivos | paleta contrastada, hand-painted | não esconder encaixes |
| Cartoon Cozy | formas simples e proporções expressivas | cores vivas, sombra suave | sem excesso de adereços |
| Hand-painted | planos legíveis e bordas intencionais | camadas pictóricas, detalhe pintado | manter leitura em escala |
| Retro PS1 | orçamento baixo, geometria angular | textura baixa resolução, snapping/UV afim opcionais | não confundir com design |
| Retro PC/N64/Dreamcast | orçamentos próprios | filtro e textura por perfil | limites propostos, não especificações universais históricas |

Preservar IDs e comportamento dos perfis já presentes (`retroPs1` etc.) via adaptador. Art style pode selecionar tesselação, mas jamais alterar passagem lógica, módulos, materiais autorais ou escala. LOD separado do perfil, com orçamento por classe e modo interior. Gerar variantes determinísticas e documentar redução: remover microdetalhes, consolidar materiais, reduzir subdivisão de curvas, simplificar ornamentos e vegetação; preservar silhueta, aberturas principais, conectores e pivôs. Elementos ocultos só são omitidos por política explícita de exterior/LOD.

| Classe | LOD0 triângulos | LOD1 | LOD2 |
|---|---:|---:|---:|
| Casa pequena | 3–15 mil | 1–5 mil | 200–1.500 |
| Edifício médio | 10–40 mil | 3–15 mil | 500–4 mil |
| Torre modular | 20–80 mil | 5–25 mil | 1–8 mil |
| Casca orgânica | 8–40 mil | 2–12 mil | 500–3 mil |
| Complexo | 40–150 mil | 10–50 mil | 2–15 mil |

Faixas oriundas da fundação do projeto; metas de prototipagem, não resultados. Perfil retrô deve ter orçamento por distância, cena e plataforma, podendo ficar abaixo de LOD2; medir e preservar identidade. Visual acceptance: ortográficas frente/costas/lados/topo, três quartos e detalhe de cada família, dia/noite e clay, resolução/câmera/luz fixa. Imagem de referência não substitui screenshot real. Não replicar asset protegido ou marca; usar forma, materiais e composição como inspiração.
