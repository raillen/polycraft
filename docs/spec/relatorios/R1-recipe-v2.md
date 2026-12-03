# Relatório da Fase R1 — Receita V2 Discriminada, Versionamento e Migrações

- **Fase:** R1 (Receita V2 discriminada + migração determinística V1↔V2 + detecção explícita de ambiguidade)
- **Revisão / ambiente:** `0.2.0-alpha.27` · Node.js `v22.23.5` (`linux x64`) · modo headless
- **Especificação de referência:** [01-contratos-arquitetura-e-receitas.md](../01-contratos-arquitetura-e-receitas.md)

## 1. Arquivos criados ou modificados

- `src/model/recipe-v2.ts` — contrato discriminado `RecipeDocumentV2` (`schemaVersion: 2`, `generator.familyId`, `generator.generatorVersion`, `typologyId`, `structuralArchetypeId`, `architecturalStyleId`, `architecturalStyleVersion`, `artisticProfileId`, `conditionId`, `detailLevel`, `interiorMode`, `overrides`, `lockedPaths`, `extensions`) e validador de borda `parseRecipeV2(input: unknown)`.
- `src/model/recipe-migration.ts` — migração pura e determinística `migrateV1ToV2` e `migrateV2ToV1`, com detecção explícita de ambiguidade (`recipe.ambiguousFamily`) quando há múltiplos blocos de família simultâneos e desambiguação via `preferredFamilyId`.
- `src/core/agent-api.ts` — exposição dos comandos `recipe.migrate` e `recipe.v2.export`.
- `tests/recipe-v2.test.ts` — regressão headless de roundtrip V1→V2→V1 nos 10 presets preservando os hashes R0, rejeição de ambiguidade, validação estrita e comandos.

## 2. Contratos preservados e alterações intencionais

- **Preservados:** `RecipeDocumentV1` e `ProjectDocumentV1` (`src/model/recipe-document.ts`), `generatorId: 'mushroomHouse'` / `generatorVersion: 9`, inferência de `hive`, `chalet`, `barn`, `cafe` e todos os 10 hashes geométricos da R0.
- **Alterações intencionais:** receitas com múltiplos blocos especializados simultâneos não são mais aceitas silenciosamente na migração V1→V2; retornam `recipe.ambiguousFamily` exigindo escolha explícita via `preferredFamilyId`.

## 3. Critérios G1–G9 aplicáveis

- **G1 (Compatibilidade, Receita V1/V2 e Migração):** `pass` — 10/10 presets fazem roundtrip V1→V2→V1 com hashes geométricos idênticos aos da R0; entradas inválidas e ambíguas são rejeitadas com códigos explícitos.
- **G2 (Determinismo):** `pass` — migração determinística e JSON roundtrip idêntico.
- **G6 (Comandos e contratos tipados):** `pass` — `recipe.migrate` e `recipe.v2.export` testados em fluxos válidos e de erro.

## 4. Decisões arquiteturais e limitações

- `parseRecipeV2` reutiliza `parseStudioDocument` para validar `parameters` e `shader`, mantendo uma única fonte de verdade para faixas e enums enquanto `parameters` continua suportando o roundtrip sem perda com a V1.
- A importação direta de arquivos V2 pela interface gráfica (botão **Abrir** do menu Arquivo) permanece para integração de UI após a consolidação da R3–R5; o fluxo headless/comandos já suporta V1↔V2 integralmente.

## 5. Próxima fase

**Fase R2** — Registries explícitos de tipologia funcional, arquétipo estrutural, estilo arquitetônico e perfil artístico com troca não destrutiva de estilo.
