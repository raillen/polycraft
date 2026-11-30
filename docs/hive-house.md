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
| `hasMullions` / `hasFloors` | booleano | true |
| `detail` | compact / standard / high | standard |
| `seed` | 0–999999 | 42 |

## Geometria

Sistemas em metros, Y para cima, grupo na origem, solo `y=0`. O favo usa coordenadas axiais no plano **XY** (hexágono **flat-top**, aresta inferior plana → apoio estável); `hiveGroundOffset` assenta a célula mais baixa no solo. Cada célula é um prisma de `cellDepth` ao longo de Z, com a face hexagonal frontal em `z≈cellDepth`.

Por célula:

- **Casca + aro + fundo:** seis painéis laterais (`HiveShell_*`) e o fundo hexagonal (`HiveBack_*`) fecham o prisma; o aro (`HiveRim_*`) contorna a abertura frontal. Arestas compartilhadas têm dono único (menor ordem axial) para não duplicar peça.
- **Fachada frontal** (`selectHiveFacades`, determinística por seed e proporções): `glass` = vidro hexagonal inteiro (`HiveGlass_*`) + caixilhos (`HiveMullion_*`); `slats` = ripas verticais (`HiveSlat_*`); `louvers` = brises horizontais (`HiveLouver_*`); `garden` = vidro + jardineira + plantas (`HivePlanter_*`, `HivePlant_*`); `solid` = painel hexagonal (`HiveSolid_*`). A célula de entrada (a mais baixa) é sempre vidro com porta (`HiveDoor`).
- **Piso interno** (`HiveFloor_*`) quando `hasFloors`, recortado dentro do hexágono.
- Ripas, brises, caixilhos e piso são recortados pelas funções `hiveHalfHeightAt`/`hiveHalfWidthAt` para não vazar das bordas do hexágono.

## Materiais, LOD e seed

Materiais reutilizam o sistema PBR: casca madeira/cerâmica (proxy `stucco`), aro e ripas em madeira quente, caixilhos escuros, vidro, jardim em folhagem, fundação em concreto. Nenhum binário novo.

O motor Tiling + Instancing compartilha `BufferGeometry` entre peças idênticas (cache por construção). O LOD escala a contagem de ripas/brises/caixilhos/plantas (`hiveDetailSettings`): compact < standard < high, sem eliminar células nem a abertura frontal.

A seed (mulberry32) controla a ocupação da variante agrupada, a fachada de cada célula e o jardim; determinística e independente do viewport.

## Exportação e testes

OBJ, JSON (receita com bloco `hive`) e GLB binário (geometria compartilhada; triângulos somados por instância).

Testes headless (`tests/hive.test.ts`, `tests/hive-commands.test.ts`): abertura frontal (vidro fino em Z, largo em XY, na frente), vidro cobrindo a abertura inteira, fachada por célula respondendo às proporções, base apoiada na fundação, variantes conectadas, LOD monotônico, determinismo, normalização, receita inválida rejeitada, comandos e GLB headless.

Verificação WebGL: `scripts/verify-hive-browser.ts` (catálogo, regeneração por controles, proporções de fachada, exports, regressão dos presets). Capturas em `verification/hive/`. A sessão usa renderer software e depende de memória disponível; os testes headless cobrem o aceite quando o renderer não sustenta a sessão.

## Limitações

Interiores mobiliados além do piso, ocupação reduzida/terraços verdes abundantes como nas referências, e animação de componentes ficam para entregas futuras. Não há simulação física nem terreno de cenário nesta entrega.
