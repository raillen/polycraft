# Linha de base de desempenho (Fase R0)

A medição usa **Node.js v22.23.5** (`linux x64`), geração síncrona headless e `MeshBasicMaterial`. Cada um dos **10 presets** passa por uma iteração de aquecimento com validação geométrica e captura de fingerprint determinístico (`tests/fixtures/baseline-r0.json`) seguida de cinco medições cronometradas.

```sh
npm run measure:performance
node --import tsx scripts/capture-baseline.ts
```

| Preset | Família | Triângulos | Peças (malhas) | Mínimo | Média | Máximo | P95 | Diagnóstico |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `modernHouse` | `rectangularBuilding` | 7.968 | 312 | 24,29 ms | 35,95 ms | 68,60 ms | 68,60 ms | `ok` |
| `cartoonTownhouse` | `rectangularBuilding` | 9.824 | 405 | 28,30 ms | 34,32 ms | 40,62 ms | 40,62 ms | `ok` |
| `urbanBuilding` | `rectangularBuilding` | 32.400 | 1.396 | 107,52 ms | 118,93 ms | 134,55 ms | 134,55 ms | `ok` |
| `minimalLoft` | `rectangularBuilding` | 9.309 | 192 | 18,77 ms | 30,68 ms | 60,21 ms | 60,21 ms | `ok` |
| `terraceHouse` | `rectangularBuilding` | 7.866 | 287 | 30,99 ms | 39,27 ms | 50,55 ms | 50,55 ms | `ok` |
| `mountainChalet` | `chalet` | 19.754 | 953 | 66,76 ms | 95,25 ms | 142,10 ms | 142,10 ms | `ok` (0 flutuantes após correção R7 de `GutterL`/`GutterR`; na R0 era `warning`) |
| `barn` | `barn` | 4.786 | 132 | 7,50 ms | 9,68 ms | 12,68 ms | 12,68 ms | `ok` |
| `cafeRestaurant` | `cafe` | 6.452 | 227 | 9,45 ms | 15,71 ms | 22,78 ms | 22,78 ms | `ok` |
| `mushroomHouse` | `mushroomHouse` | 17.336 | 152 | 34,24 ms | 41,39 ms | 53,31 ms | 53,31 ms | `ok` |
| `hiveHouse` | `hiveHouse` | 5.692 | 434 | 4,31 ms | 6,22 ms | 8,54 ms | 8,54 ms | `ok` |

Todos os 10 presets passaram na validação geométrica (`validateGeometryGroup().valid === true`, 0 issues), no diagnóstico `export.diagnose` (`status === 'ok'`, 0 peças flutuantes após R7) e no roundtrip de receita V1/V2.

Esta medição não representa o tempo de frame em WebGL nem o custo de compilação de shaders/texturas. Ela serve como referência objetiva da Fase R0 para comparar otimizações futuras (R13: invalidação incremental, cache por assinatura e instanciamento).
