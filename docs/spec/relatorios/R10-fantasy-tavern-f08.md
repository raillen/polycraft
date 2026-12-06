# Relatório R10 — Piloto 4: Taverna Fantástica (F08)

## Entregas
- **Composição modular sem duplicação de geradores:**
  - Contrato `src/model/tavern.ts` (`TavernParameters`, variantes `village`, `harbor` e `forest`, normalização e randomização).
  - Família `src/families/tavern.ts` (`assembleTavern`) reutilizando integralmente `assembleRectangular` e o componente compartilhado `buildOutdoorSeating` (`src/components/outdoor-seating.ts`), acrescentando enxaimel estrutural 3D (`TavernBeam*`, `TavernTimberPost*`, `TavernJettyCorbel*` sincronizados com `cantileverDepths`) e lanternas de entrada ancoradas (`TavernLanternArm*`, `TavernLanternGlow*`, `TavernLanternCap*`).
  - 3 variantes construtivas reais (`applyTavernVariant` em `src/families/schemas.ts`) alterando pavimentos, cobertura (`gable`, `gambrel`, `hip`), balanço (`short`, `deep`, `none`), sacada, revestimentos e paleta.
- **Integração completa no ecossistema:**
  - Preset `fantasyTavern` em `src/model/presets.ts`, catálogo (`src/model/catalog.ts`, `src/ui/catalog.ts`), controles dedicados no inspetor (`src/ui/tavern-controls.ts`, `src/ui/inspector.ts`), validação V1/V2 (`recipe-document.ts`, `recipe-v2.ts`, `recipe-migration.ts`), registries (`registries.ts` com tipologia `fantasy-tavern` promovida a `available`), `effective-schema.ts`, `plan-builder.ts` e `randomize.ts` preservando `signText` autoral.
  - Comandos LLM `tavern.set` e suporte a `family.control.set` para a família `tavern`.

## Verificação
- Suite headless `tests/tavern-f08-r10.test.ts` (3/3 aprovados): verifica enxaimel 3D, lanternas, mesas sem invasão do corredor da entrada, 0 peças flutuantes nas 3 variantes, topologias distintas entre variantes, 5 seeds determinísticas, 2 perfis artísticos (`studio-clay` e `retro-ps1`), roundtrip V1/V2 e exportação OBJ.
- Verificação visual em Chromium WebGL (`.playwright-cli/r10-fantasy-tavern.png`) com 0 erros de console.
