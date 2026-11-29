# Linha de base de desempenho

A medição usa Node.js 22.23.2, geração síncrona e `MeshBasicMaterial`. Cada preset passa por uma iteração de aquecimento implícita na primeira execução e mais dez medições. O script também valida a geometria gerada.

```sh
npm run measure:performance
```

| Preset | Triângulos | Peças | Mínimo | Média | Máximo | P95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| modernHouse | 7.968 | 312 | 45,0 ms | 56,5 ms | 95,1 ms | 95,1 ms |
| cartoonTownhouse | 9.824 | 405 | 37,8 ms | 43,7 ms | 53,1 ms | 53,1 ms |
| urbanBuilding | 32.400 | 1.396 | 110,5 ms | 137,2 ms | 193,8 ms | 193,8 ms |
| minimalLoft | 9.309 | 192 | 24,4 ms | 33,5 ms | 49,5 ms | 49,5 ms |
| terraceHouse | 7.866 | 287 | 28,5 ms | 32,7 ms | 38,1 ms | 38,1 ms |

Todos os presets passaram na validação de geometria.

Esta medição não representa o tempo de frame nem a fluidez durante o arraste. Ela serve como referência para comparar futuras otimizações de reconstrução, invalidação incremental, instâncias e níveis de detalhe.
