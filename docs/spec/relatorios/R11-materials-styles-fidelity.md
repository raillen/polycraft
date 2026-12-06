# Relatório R11 — Materiais por slot, perfis artísticos, desgaste e manifesto de fidelidade

## Entregas
- **Manifesto de materiais, desgaste e fidelidade de exportação (`src/core/material-manifest.ts`):**
  - Mapeia de forma pura e serializável (sem dependência de Three.js ou DOM) os 11 slots semânticos (`foundation`, `exteriorWall`, `roof`, `frame`, `doorLeaf`, `glazing`, `trim`, `pavement`, `vegetation`, `woodAccent`, `emissive`), diferenciando origem (`custom-texture`, `custom-override`, `procedural-pbr`, `procedural-color`), família material, convenção de normais `OpenGL (+Y)`, modo de transparência (`OPAQUE`/`BLEND`), uso offline e padrão por pavimento.
  - Consolida a herança de desgaste (`facadeWear` → `doorWear`/`windowWear`/`componentWear`), canais ativos (`vertexColorPatina`, `normalMicroRelief`, `ormRoughnessAo`, `facadeWearBake`, `mossAccumulation`) e o invariante `altersCollisionGeometry: false`.
  - Declara explicitamente a fidelidade (`exact` | `approximate` | `unsupported`) e perdas por formato (`glb`, `obj`, `html`, `json`): bake triplanar por eixo dominante como `approximate`, efeitos de shader Retro PS1 e modos estilizados como `unsupported` no glTF PBR padrão, e omissões de PBR/articulação no OBJ.
- **Estilos arquitetônicos piloto e perfis artísticos (`src/core/registries.ts`):**
  - Adicionados os estilos piloto `solarpunk` (compatível também com `hexagonal-cellular`), `atompunk` e `art-nouveau` com regras construtivas reais (cobertura, beiral, painéis solares, jardim de cobertura, pérgola, balanço, marquise, antenas, bay windows, molduras, gradis e lanternas), preservando `lockedPaths`, `signText` e `customMaterials`.
  - Promovidos os perfis artísticos `stylized-hq` (`realisticLowPoly` + `dramatic`) e `cartoon-cozy` (`toon` + `warm`) com ajuste não destrutivo de acabamento (sem mutar as cores salvas na receita) e adicionados `hand-painted` e `retro-n64` como planejados.
- **API de comandos (`src/core/agent-api.ts`):**
  - Expostos `materials.manifest` e `export.fidelity` (com filtro opcional por formato e rejeição limpa de formatos inválidos) e integrada a aplicação não destrutiva de `colorProfile` em `design.apply` respeitando `lockedPaths`.

## Verificação
- Suite headless `tests/materials-styles-r11.test.ts` (3/3 aprovados) + suíte completa `npm test`: valida slots semânticos, herança de desgaste, materiais customizados preservados, matriz de fidelidade (Standard, Triplanar, Retro PS1, OBJ, JSON), hashes geométricos distintos e válidos para `medieval`, `solarpunk`, `atompunk` e `art-nouveau`, além de perfis `stylized-hq`/`cartoon-cozy` sem mutação de cores salvas.
- Preservação integral dos 10 hashes geométricos congelados na R0 (`tests/baseline-r0.test.ts`).
- `compile_applet` e `lint_applet` (`tsc --noEmit`) aprovados com 0 erros.
