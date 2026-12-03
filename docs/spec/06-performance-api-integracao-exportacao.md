# 06 — Performance, API, integração e exportação

## Baseline registrado (não reexecutado)

`docs/performance-baseline.md`: Node 22.23.2, MeshBasicMaterial, geração síncrona; dez medições após aquecimento. Não confundir com FPS, GPU ou draw calls reais.

| Preset | Triângulos | Peças | Média | P95 registrado |
|---|---:|---:|---:|---:|
| modernHouse | 7.968 | 312 | 56,5 ms | 95,1 ms |
| cartoonTownhouse | 9.824 | 405 | 43,7 ms | 53,1 ms |
| urbanBuilding | 32.400 | 1.396 | 137,2 ms | 193,8 ms |
| minimalLoft | 9.309 | 192 | 33,5 ms | 49,5 ms |
| terraceHouse | 7.866 | 287 | 32,7 ms | 38,1 ms |

R0 medir os dez presets, limites e seeds; registrar ambiente CPU/GPU/RAM, versão navegador/Node, resolução, sombras, modo gráfico, triângulos, vértices, bytes de buffers, texturas, draw calls do renderer, CPU/GPU frame time e P50/P95. Medir drag com 30/60 atualizações por segundo, render e memória após 100 regenerações; export tamanho real e tempo. Metas propostas após baseline: mudanças simples de uniform sem rebuild; material <=16ms de CPU quando possível, preview simples <=100ms P95 e médio <=250ms no equipamento de referência; manter 30FPS durante manipulação e cancelar trabalhos obsoletos. Não prometer 60FPS sem perfil medido.

## Invalidação incremental

| Mudança | Nós invalidados |
|---|---|
| Cor, roughness, emissão | material/uniform |
| Desgaste | camada de textura/cores, não plano |
| Largura de janela | abertura, parede, marco, reservas adjacentes |
| Abertura de folha | transform/pivot e validação de envelope |
| Altura de piso | piso, superfícies, acessos e volumes dependentes |
| Telhado | cobertura e suas peças/apoios |
| Célula | célula, vizinhas, interfaces, apoio e circulação |
| Estilo | defaults ativos, componentes, materiais afetados |
| LOD | geometria e material derivados, não identidade |

Cache por chave normalizada (versão, seed, parâmetros efetivos, dependências); não cachear recursos mutáveis sem ownership. Invalidação por DAG, não comparação de objetos da UI. Agrupar eventos de slider por frame; preview compacto durante drag e recomposição final ao soltar, sem aplicar manual. Workers somente após medição; enviar plano/TypedArrays, transferir buffers com propriedade clara, reconstruir objetos Three no thread principal. Token de revisão cancela/ignora resultados obsoletos. Reusar rollback transacional de `viewport.rebuild`; descarte apenas após cena válida substituta. Reference counting de texturas/geometrias compartilhadas; liberar recursos de preview e export. Instanciar janelas, telhas e ripas quando geometria/material/transform compatíveis; preservar lookup ID→instanceIndex; seleção, diagnóstico e export devem manter identidade. Batching estático por material e setor, não fundir peças articuladas ou semânticas necessárias. Medir antes e depois.

## Atualização Three.js

r128 está no package.json. PR isolado: inventariar shaders, chunks, color management, normal/AO maps, render targets, postprocessing, GLTFExporter, custom onBeforeCompile, geometria, tipos, instâncias e UV. Ler guias de migração oficiais até versão escolhida, atualizar pacote e tipos compatíveis em conjunto. Capturar golden images e roundtrip antes, comparar depois; não combinar atualização com mudança de direção artística. Se biblioteca de BVH moderna exigir revisão posterior, prototipar em branch separada. Nenhuma versão alvo foi determinada sem teste.

## API de agentes

Preservar `commands.list`, `state.get`, `preset.load`, `parameters.set`, `architecture.set`, `shader.set`, `articulation.list/set`, `materials.custom.*`, `chalet.set`, `mushroom.set`, `hive.set`, `seed.*`, `scene.graph/part/query/supports/intersections/raycast/metrics/validate`, `export.diagnose/recipe/obj`, `schema.list`, `family.control.set`. O schema de entrada precisa ser estrutural e executável, não só string descritiva. Respostas com `ok`, resultado tipado, diagnósticos e revisão de estado; erro sem mutação. UI/MCP/bridge chamam mesma command handler. Comandos novos:

| Comando | Entrada | Saída / erro |
|---|---|---|
| family.describe | familyId | versão, schemas, capacidades; unknown-family |
| design.list/describe | styleId opcional, context | componentes e compatibilidades |
| building.plan | revision | plano sem objetos Three |
| surface.list/inspect | ownerId/surfaceId | contorno, normal, aberturas |
| component.attach | type, hostId, parameters | instanceId e reservas; conflict |
| component.patch/remove | instanceId, patch | diff e diagnóstico; locked/unknown |
| spatial.conflicts/validate | scope, precision | pares, penetração, contatos, suporte |
| spatial.resolve | conflictIds, policy | patch transacional ou unsatisfied |
| floor.describe/room.list | floorId | espaços, cotas e conexões |
| circulation.validate | agentRadius, scope | alcançáveis, bloqueados e motivos |
| recipe.migrate | document | receita e relatório de conversão |
| export.package | format, profile, lods | artefatos e manifesto de capacidades |

Cada comando: teste happy path, tipos inválidos, enum inválido, ID desconhecido, estado preservado em falha e paridade UI/bridge/MCP. Snapshot pode ser complementar, mas nenhuma inspeção headless depende de WebGL. `viewport.screenshot` é capacidade de cliente gráfico; declarar unavailable no headless. Evitar caminhos de clique exclusivos. Limitar tamanhos de entrada, quantidade de módulos, parâmetros não finitos e trabalho computacional.

## CraftSuite e fronteiras

PolyCraft é responsável por estrutura, paredes, coberturas, vãos, portas integradas, conectores, layout, terreno local, circulação. PropCraft por mobiliário/props independentes, FloraGen por árvores/arbustos/trepadeiras/vegetação, RetroCraft por personagens. Jardineiras e suportes integrados são PolyCraft; plantas são instâncias FloraGen. Porta integrada e móvel solto não são o mesmo contrato. Auditar 138 famílias do roadmap, marcar owned-by-polycraft, external-propcraft, external-floragen, composition ou deprecated apenas após confirmação; não apagar catálogo nem exigir rede. Manter fallback simples marcado quando dependência não disponível. Compartilhar unidades, eixos, pivôs, bounding volumes, `AssetRecipe` versionada, IDs de estilo (com mapeamento), materiais/slots, LOD, sockets e licenças. Negociar compatibilidade por manifesto/capabilities, não importar fonte de outros projetos diretamente. Exemplo: PolyCraft solicita mesa por dimensions/styleId e recebe GLB/metadata, aloca pegada e suporte; se não encaixar, tenta variante permitida ou omite com diagnóstico. Não exigir implementação simultânea dos demais projetos.

## Exportação

Preservar GLB, OBJ, JSON e HTML. Pacote proposto: building.glb, LODs opcionais, recipe.json, components.json, sockets.json, colliders.json, rooms.json, navigation.json (somente se gerado), animations.glb ou clips integrados, materials.json, shader-manifest.json, validation.json. Manifesto declara unidade, orientação, pivot, versão, perfil, LOD, modo interior, materiais exportados e aproximados, nomes/IDs de nós, transforms e limites de movimento. OBJ não suporta rig/anim e limita materiais; reportar perdas. GLB suporta TRS/animações padrão, mas shaders customizados não são automaticamente portáveis. Exportar pivôs como nós pais estáveis, estados e clips de portas/venezianas com eixos corretos. Separar fumaça, partículas e efeitos não portáveis do asset; registrar se omitidos. LOD, colisores e metadados semânticos não dependem da hierarquia visual de batching. Roundtrip com validador glTF, reimportação e comparação de bounds/triângulos/UV/material/pivot e três poses de articulação; testar pelo menos uma engine externa quando disponível, reportar não testado quando faltar. Sprites: câmeras ortográficas, top-down/isométrica 2:1/side-scroll, fundo transparente opcional, escala pixels/metro, pivot, margens e atlas de vistas; não confundir imagem com asset 3D.
