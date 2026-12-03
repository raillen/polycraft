# 11 — Fontes, referências visuais e pranchas de validação

Não foi possível recuperar os arquivos exatos das imagens assíncronas exibidas na conversa. As fichas individuais contêm buscas visuais temáticas (105 buscas, uma por imóvel ou estilo), e este capítulo preserva links de fontes e páginas de referência. Links oriundos da documentação do repositório foram recuperados pelo GitHub; não se afirma que todas as páginas externas tenham sido reabertas ou que seus arquivos sejam redistribuíveis. Usar para estudo, não incorporar ativos sem licença. Capturas do próprio PolyCraft devem ser geradas na fase R0 e após cada piloto.

## Repositório: pontos de entrada e evidências

- [README](https://github.com/raillen/polycraft/blob/main/README.md), [AGENTS](https://github.com/raillen/polycraft/blob/main/AGENTS.md), [ROADMAP](https://github.com/raillen/polycraft/blob/main/ROADMAP.md), [CHANGELOG](https://github.com/raillen/polycraft/blob/main/CHANGELOG.md).
- [Arquitetura por camadas](https://github.com/raillen/polycraft/blob/main/docs/arquitetura-camadas.md), [Fundação](https://github.com/raillen/polycraft/blob/main/docs/architecture/FUNDACAO.md), [Convencional](https://github.com/raillen/polycraft/blob/main/docs/architecture/CONVENCIONAL.md), [Experimental](https://github.com/raillen/polycraft/blob/main/docs/architecture/EXPERIMENTAL.md), [Referências originais](https://github.com/raillen/polycraft/blob/main/docs/architecture/REFERENCIAS.md), [Props e ambientes](https://github.com/raillen/polycraft/tree/main/docs/props), [Pendências](https://github.com/raillen/polycraft/blob/main/docs/pendencias.md).
- [Model parameters](https://github.com/raillen/polycraft/blob/main/src/model/parameters.ts), [Receitas](https://github.com/raillen/polycraft/blob/main/src/model/recipe-document.ts), [Famílias](https://github.com/raillen/polycraft/tree/main/src/families), [Contratos de componentes](https://github.com/raillen/polycraft/blob/main/src/components/contracts.ts), [Geração](https://github.com/raillen/polycraft/blob/main/src/building/generate.ts), [Construção](https://github.com/raillen/polycraft/tree/main/src/building), [Agentes](https://github.com/raillen/polycraft/blob/main/src/core/agent-api.ts), [Validação](https://github.com/raillen/polycraft/blob/main/src/core/validation.ts), [Export diagnostics](https://github.com/raillen/polycraft/blob/main/src/core/export-diagnostics.ts), [Viewport](https://github.com/raillen/polycraft/blob/main/src/rendering/viewport.ts), [Bake](https://github.com/raillen/polycraft/blob/main/src/rendering/triplanar-bake.ts), [Testes](https://github.com/raillen/polycraft/tree/main/tests), [Baseline](https://github.com/raillen/polycraft/blob/main/docs/performance-baseline.md).
- [PolyCraft publicado](https://raillen.com/polycraft/), [Demonstração cogumelo](https://raillen.com/polycraft/mushroom-house/), [PropCraft](https://github.com/raillen/propcraft), [FloraGen](https://github.com/raillen/flora-gen), [RetroCraft](https://github.com/raillen/retrocraft), [CraftSuite Docs](https://github.com/raillen/craftsuite-docs).

## Fontes de arquitetura e referências de forma recuperadas do catálogo original

| ID | Página | Princípio a estudar |
|---|---|---|
| R1 | [Organic House — PLNDesign](https://plndesign.com/architecture/organic-house-javier-senosiain-mexico/) | Casca arredondada, integração solo, acesso e corte |
| R2 | [Heydar Aliyev Centre — Zaha Hadid Foundation](https://zhfoundation.com/collections/heydar-aliyev-centre/) | Continuidade de superfícies, seções e juntas |
| R3 | [Earthship Biotecture](https://earthship.com/about/) | Relação visual com terreno e orientação; sem alegação energética |
| R4 | [Eden Project — arquitetura](https://www.edenproject.com/about-us/architecture) | Geodésicos, nós, painéis e conexão de domos |
| R5 | [Vertical Forest — Stefano Boeri](https://www.stefanoboeriarchitetti.net/en/project/vertical-forest/) | Terraços, jardineiras e distribuição de vegetação |
| R6 | [Habitat 67 — McGill](https://cac.mcgill.ca/moshesafdie/fullrecord.php?ID=10816&d=1) · [Nakagin Capsule Tower — ArchDaily](https://www.archdaily.com/110745/ad-classics-nakagin-capsule-tower-kisho-kurokawa) | Empilhamento, módulos, recuos e núcleos |
| R7 | [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/) | Composição de volumes, leitura visual; não copiar assets |
| R8 | [NASA CHAPEA — habitat](https://www.nasa.gov/humans-in-space/chapea/habitat/) | Instalação experimental terrestre, módulos e estratos |
| R9 | [Subnautica](https://subnautica.com/en) | Interfaces modulares subaquáticas fictícias |
| R10 | [No Man's Sky — Abyss](https://www.nomanssky.com/abyss-update/) · [Living Ship](https://www.nomanssky.com/living-ship-update/) | Modularidade e biodesign fictício |
| R11 | [OCEANIX Busan — BIG](https://big.dk/projects/oceanix-busan-4711) | Proposta de plataforma flutuante modular; não tratar como obra entregue |

## Técnicas e documentação externa

| Recurso | Uso no PolyCraft |
|---|---|
| [Procedural Modeling of Buildings — Müller et al., 2006](https://doi.org/10.1145/1141911.1141931) | Gramáticas hierárquicas de formas, subdivisão e fachadas |
| [Computer-Generated Residential Building Layouts — Merrell et al., 2010](https://doi.org/10.1145/1882261.1866203) | Programa arquitetônico e distribuição de planta |
| [polygon-clipping](https://github.com/mfogel/polygon-clipping) | Operações planares já usadas em fachada |
| [Three.js](https://threejs.org/docs/) · [Migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) | Adaptadores, materiais, instâncias e migração r128 |
| [Three.js InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh) | Repetição de componentes; confirmar suporte na revisão adotada |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Consultas de proximidade e interseção; avaliar compatibilidade |
| [Manifold](https://github.com/elalish/manifold) | Booleanas seletivas; avaliar custo e licença |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Simplificação e otimização; preservar fronteiras semânticas |
| [xatlas](https://github.com/jpcy/xatlas) | Atlas UV e padding; avaliar integração WASM |
| [glTF 2.0](https://github.com/KhronosGroup/glTF) · [glTF Validator](https://github.com/KhronosGroup/glTF-Validator) | Exportação padrão, validação de arquivos e limites de shaders |
| [MDN Transferable Objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) | Worker e propriedade de buffers |

## Pranchas a produzir por imóvel

1. Três variantes de silhueta em fundo neutro, proporção consistente, sem ambiente que oculte detalhes. 2. Vistas ortográficas frente, costas, esquerda, direita e topo com escala. 3. Corte esquemático com espessura, pavimentos e acesso quando aplicável. 4. Exploded view com peças estruturais e interfaces. 5. Detalhes de portas, janelas, coberturas e conectores, com orientação e cotas conceituais. 6. Materiais por slot e paleta editável. 7. Capturas reais da implementação: clay, Realistic Low Poly, perfis estilizados/retrô, LOD e diagnósticos. Não chamar render conceitual de teste nem ilustrar estruturas de engenharia reais sem validação.

## Buscas complementares por técnica

- [Paredes e vãos](https://www.google.com/search?tbm=isch&q=architectural+wall+opening+jamb+lintel+sill+construction+section).
- [Arcos](https://www.google.com/search?tbm=isch&q=round+pointed+arch+voussoir+architectural+section).
- [Telhado](https://www.google.com/search?tbm=isch&q=roof+hip+gable+gambrel+roof+valley+architecture+diagrams).
- [Escadas](https://www.google.com/search?tbm=isch&q=stair+landing+circulation+floor+plan+section).
- [Varanda](https://www.google.com/search?tbm=isch&q=balcony+slab+railing+door+threshold+architectural+detail).
- [Cogumelo](https://www.google.com/search?tbm=isch&q=mushroom+house+fantasy+architecture+exploded+section+curved+doorway).
- [Colmeia](https://www.google.com/search?tbm=isch&q=horizontal+hexagonal+prism+honeycomb+building+facade+modular+connection).
- [Casca orgânica](https://www.google.com/search?tbm=isch&q=parametric+architecture+shell+loft+section+panels).
- [Sweep e loft](https://www.google.com/search?tbm=isch&q=architectural+parametric+sweep+loft+surface+cross+section).
- [Geodésico](https://www.google.com/search?tbm=isch&q=geodesic+dome+strut+node+triangular+panel+assembly).
- [Interiores](https://www.google.com/search?tbm=isch&q=procedural+architectural+floor+plan+room+adjacency+graph).
- [Atompunk](https://www.google.com/search?tbm=isch&q=1950s+googie+space+age+architecture+curved+canopy).
- [Art Nouveau](https://www.google.com/search?tbm=isch&q=art+nouveau+architectural+facade+ornamental+ironwork+stained+glass).
- [Solarpunk](https://www.google.com/search?tbm=isch&q=solarpunk+architectural+terraces+timber+green+roof).
- [Realistic Low Poly](https://www.google.com/search?tbm=isch&q=realistic+low+poly+building+game+asset+textured+clay+wireframe).
- [Retro PS1](https://www.google.com/search?tbm=isch&q=PS1+low+poly+architecture+game+environment+original+1998).
- [Isométrico](https://www.google.com/search?tbm=isch&q=isometric+2+to+1+game+building+asset+orthographic+views).
- [Materiais](https://www.google.com/search?tbm=isch&q=PBR+building+facade+brick+concrete+wood+normal+roughness+material+atlas).
- [Conectores](https://www.google.com/search?tbm=isch&q=modular+building+connection+exploded+axonometric+architectural+detail).
- [LOD](https://www.google.com/search?tbm=isch&q=game+environment+building+mesh+LOD+silhouette+optimization).
