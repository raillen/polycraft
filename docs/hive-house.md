# Casa-colmeia (O06)

Família orgânica `hiveHouse`: módulos hexagonais **deitados** — cada célula é um prisma com a **face hexagonal voltada para a frente (+Z)** e a profundidade ao longo de Z — organizados num favo no **plano vertical**, com a base apoiada no solo. A abertura frontal recebe **vidro inteiro** (com caixilhos), ripado de madeira, brise horizontal, jardim ou painel sólido, **por célula**. Um aro de madeira grosso contorna cada abertura. Selecione **Modelos → Arquitetura orgânica → Casa-colmeia**; os controles ficam na aba **Geometria**. O comando `hive.set` expõe as mesmas opções por código.

[Índice do catálogo](architecture/README.md) · [Ficha O06](architecture/EXPERIMENTAL.md#o06--casa-colmeia) · [Fundação](architecture/FUNDACAO.md) · [Roadmap](../ROADMAP.md#o06--casa-colmeia)

## Referências

O redesenho segue referências reais de arquitetura hexagonal modular, salvas em `docs/architecture/references/`:

- [o06-ref-front-glass.png](architecture/references/o06-ref-front-glass.png) — face hexagonal frontal com vidro inteiro e aro de madeira.
- [o06-ref-cluster.png](architecture/references/o06-ref-cluster.png) — cluster vertical de módulos com fachadas variadas.
- [o06-ref-garden.png](architecture/references/o06-ref-garden.png) — jardim dentro da abertura e brises.
- [o06-ref-built.png](architecture/references/o06-ref-built.png) — exemplo construído apoiado no solo.
- [o06-ref-model.png](architecture/references/o06-ref-model.png) — modelo 3D com aro grosso e laterais ripadas.
- [o06-sheet-01-overview.png](architecture/references/o06-sheet-01-overview.png) — prancha 01: visão geral, orientação flat-top, ligação entre células, camadas (concreto/madeira/dourado/vidro).
- [o06-sheet-04-panels.png](architecture/references/o06-sheet-04-panels.png) — prancha 04: catálogo de painéis frontais (envidraçado, porta de correr, opaco, vidro dividido, serviço) e laterais.
- [o06-sheet-06-levels.png](architecture/references/o06-sheet-06-levels.png) — prancha 06: níveis, mezanino, escadas (reta/U/espiral) e circulação.
- Fotos: [o06-ref-photo-concrete.png](architecture/references/o06-ref-photo-concrete.png), [o06-ref-photo-greenroof.png](architecture/references/o06-ref-photo-greenroof.png), [o06-ref-photo-stilts.png](architecture/references/o06-ref-photo-stilts.png), [o06-ref-photo-cabin.png](architecture/references/o06-ref-photo-cabin.png).

A folha conceitual antiga [o06-casa-colmeia-sheet.png](architecture/references/o06-casa-colmeia-sheet.png) foi superseded: ela mostrava a abertura para cima, orientação incorreta.

## Receita e contrato

A receita aninhada `hive` vive dentro do envelope legado; o contrato está em `src/model/hive.ts`. A validação de borda rejeita campos desconhecidos, números fora da faixa, enums inválidos e booleanos mal tipados. A colmeia usa a versão de gerador padrão (sem `generatorId` próprio).

| Campo | Faixa | Padrão |
| --- | --- | --- |
| `variant` | hexagonal / clustered / alveolar | hexagonal |
| `cellRadius` (circunraio da face, m) | 2–6 | 3 |
| `cellCount` | 1–20 | 7 |
| `cellDepth` (profundidade em Z, m) | 2.5–6 | 4 |
| `rimThickness` (aro, m) | 0.15–0.5 | 0.3 |
| `wallThickness` (casca, m) | 0.12–0.4 | 0.2 |
| `wallMaterial` | wood / ceramic | wood |
| `glassRatio` / `gardenRatio` | 0–1 | 0.6 / 0.25 |
| `glassRecess` (recuo do vidro / varanda, m) | 0–1.2 | 0.15 |
| `varandaDepth` (extensão de deck, m) | 0–2.5 | 0 |
| `stairType` | none / straight / spiral | straight |
| `sideStyle` (fechamento lateral) | opaque / ventilated / window | ventilated |
| `hasConnectors` (junções + passagens) | booleano | true |
| `hasGreenRoof` (terraços verdes) | booleano | true |
| `hasFurniture` (interiores mobiliados) | booleano | true |
| `hasMullions` / `hasFloors` | booleano | true |
| `detail` | compact / standard / high | standard |
| `seed` | 0–999999 | 42 |

## Geometria

Sistemas em metros, Y para cima, grupo na origem, solo `y=0`. O favo usa coordenadas axiais no plano **XY** (hexágono **flat-top**, aresta inferior plana → apoio estável); `hiveGroundOffset` assenta a célula mais baixa no solo. Cada célula é um prisma de `cellDepth` ao longo de Z, com a face hexagonal frontal em `z≈cellDepth`.

Por célula:

- **Casca + aro + fundo:** seis painéis laterais (`HiveShell_*`) e o fundo hexagonal (`HiveBack_*`) fecham o prisma; o aro (`HiveRim_*`) contorna a abertura frontal. Arestas compartilhadas têm dono único (menor ordem axial) para não duplicar peça.
- **Fachada frontal** (`selectHiveFacades`, determinística por seed e proporções): `glass` = vidro hexagonal inteiro (`HiveGlass_*`) + caixilhos (`HiveMullion_*`); `slats` = ripas verticais (`HiveSlat_*`); `louvers` = brises horizontais (`HiveLouver_*`); `garden` = vidro + jardineira + plantas (`HivePlanter_*`, `HivePlant_*`); `solid` = painel hexagonal (`HiveSolid_*`). A célula de entrada (a mais baixa) é sempre vidro com porta (`HiveDoor`).
- **Piso interno** (`HiveFloor_*`) quando `hasFloors`, recortado dentro do hexágono.
- **Porta principal de correr** (prancha 04): na célula de entrada, duas folhas de vidro deslizantes (`HiveDoor`, `HiveDoor_LeafR_*`) sobre trilho inferior/superior (`HiveDoorTrack*`) e montantes.
- **Varanda frontal**: `glassRecess` recua o painel dentro do aro e cria um deck lip (`HivePorch_*`); `varandaDepth` projeta um deck com guarda-corpo e postes (`HiveVaranda*`) à frente da entrada.
- **Escada + mezanino** (prancha 06): `stairType` reta ou espiral (`HiveStair_*`, pólo `HiveStairPole_*`) liga o piso ao mezanino (`HiveMezanino*`) na entrada.
- **Ligações coerentes** (prancha 01): `hasConnectors` adiciona placas de junção (`HiveJoint_*`) nas arestas compartilhadas e recorta passagens de circulação na casca compartilhada.
- **Fechamento lateral** (prancha 04): `sideStyle` = `ventilated` (ripado real `HiveSideSlat_*` sobre painel interno recuado), `window` (faixa de janela `HiveSideWindow_*`) ou `opaque` (painel sólido).
- **Terraços verdes**: `hasGreenRoof` cobre as faces de topo sem vizinho acima com camada verde + plantas (`HiveGreenRoof_*`, `HiveRoofPlant_*`), como nas fotos com green roof.
- **Interiores mobiliados**: `hasFurniture` adiciona móveis low-poly por cômodo (`HiveFurniture_*`): estar na entrada (sofá, mesa de centro, planta), quarto (cama, colchão, travesseiro, cabeceira), jantar (mesa, bancos) ou escritório (mesa, cadeira), determinados por posição/seed e apoiados no piso.
- Ripas, brises, caixilhos e piso são recortados pelas funções `hiveHalfHeightAt`/`hiveHalfWidthAt` para não vazar das bordas do hexágono.

### Anti-flicker (faces coplanares)

Para evitar z-fighting, superfícies que seriam coplanares são deslocadas: o fundo hexagonal recua 0.02 m da face traseira da casca; o aro fica saliente 0.03 m à frente da casca; o topo da fundação fica em +0.02 m, embutindo a base plana da célula mais baixa. Testes headless conferem esses deslocamentos.

## Materiais, LOD e seed

Materiais reutilizam o sistema PBR: casca madeira/cerâmica (proxy `stucco`), aro e ripas em madeira quente, caixilhos escuros, vidro, jardim em folhagem, fundação em concreto. Nenhum binário novo.

O motor Tiling + Instancing compartilha `BufferGeometry` entre peças idênticas (cache por construção). O LOD escala a contagem de ripas/brises/caixilhos/plantas (`hiveDetailSettings`): compact < standard < high, sem eliminar células nem a abertura frontal.

A seed (mulberry32) controla a ocupação da variante agrupada, a fachada de cada célula e o jardim; determinística e independente do viewport.

## Exportação e testes

OBJ, JSON (receita com bloco `hive`) e GLB binário (geometria compartilhada; triângulos somados por instância).

Testes headless (`tests/hive.test.ts`, `tests/hive-commands.test.ts`): abertura frontal (vidro fino em Z, largo em XY, na frente), vidro cobrindo a abertura inteira, fachada por célula respondendo às proporções, base apoiada na fundação, variantes conectadas, LOD monotônico, determinismo, normalização, receita inválida rejeitada, comandos e GLB headless.

Verificação WebGL: `scripts/verify-hive-browser.ts` (catálogo, regeneração por controles, proporções de fachada, exports, regressão dos presets). Capturas em `verification/hive/`. A sessão usa renderer software e depende de memória disponível; os testes headless cobrem o aceite quando o renderer não sustenta a sessão.

## Limitações

Animação de componentes, ocupação reduzida/terraços verdes ainda mais densos e circulação vertical entre células (escada interna hoje liga piso→mezanino da mesma célula) ficam para entregas futuras. Não há simulação física nem terreno de cenário nesta entrega.
