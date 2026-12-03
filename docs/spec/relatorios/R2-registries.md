# Relatório da Fase R2 — Registries Explícitos e Separação de Eixos de Design

- **Fase:** R2 (Separação explícita entre tipologia funcional, arquétipo estrutural, estilo arquitetônico e perfil artístico)
- **Revisão / ambiente:** `0.2.0-alpha.27` · Node.js `v22.23.5` (`linux x64`) · modo headless
- **Especificação de referência:** [01-contratos-arquitetura-e-receitas.md](../01-contratos-arquitetura-e-receitas.md), [05-materiais-estilos-e-lod.md](../05-materiais-estilos-e-lod.md) e [08-catalogo-estilos.md](../08-catalogo-estilos.md)

## 1. Arquivos criados ou modificados

- `src/core/asset-family.ts` — adicionados `getAssetFamilyById` e `resolveAssetFamilyById` (despacho explícito por `familyId` sem fallback silencioso).
- `src/core/registries.ts` — `StrictRegistry<T>` (rejeita IDs duplicados e consultas ausentes) e registros explícitos para `typologyRegistry`, `structuralArchetypeRegistry`, `architecturalStyleRegistry`, `artisticProfileRegistry` e `familyDescriptorRegistry`, além de `applyArchitecturalStyleNonDestructively` e `applyArtisticProfile`.
- `src/core/agent-api.ts` — novos comandos `family.describe`, `design.list`, `design.describe` e `design.apply`.
- `tests/registries-r2.test.ts` — regressões headless para IDs duplicados, lookup explícito sem fallback, troca não destrutiva de estilo com preservação de `lockedPaths` e overrides autorais (`signText`), separação estilo × perfil artístico e rejeição de combinações incompatíveis (`design.incompatible`) ou planejadas (`design.style.unavailable`, `design.profile.unavailable`).

## 2. Contratos preservados e alterações intencionais

- **Preservados:** despacho legado `resolveAssetFamily(parameters)` para compatibilidade com chamadas existentes e todos os 10 presets/hashes da R0.
- **Alterações intencionais:** estilos arquitetônicos atuam sobre regras reais de cobertura, esquadrias, portas, guarda-corpos, revestimentos por pavimento, venezianas e paleta — nunca apenas cor/shader; perfis artísticos atuam separadamente no shader/apresentação (`retro-ps1`, `toon-studio`, `realistic-low-poly`, etc.). Entradas planejadas têm `status: 'planned'` e são explicitamente recusadas ao tentar aplicar.

## 3. Critérios G1–G9 aplicáveis

- **G5 (Estilos reais e separação de perfil artístico):** `pass` para o conjunto inicial de estilos disponíveis (`minimalist`, `scandinavian`, `urban-contemporary`, `storybook-vernacular`, `alpine`, `vernacular-rural`, `medieval`, `mediterranean`, `brutalism`, `fairy-fantasy`, `biomimetic`).
- **G6 (Comandos e contratos):** `pass` — `family.describe`, `design.list`, `design.describe` e `design.apply` cobertos por testes headless.

## 4. Limitações conhecidas

- Os estilos planejados (`japanese`, `gothic`, `art-deco` e demais fichas do catálogo de 45 estilos) permanecem marcados como `planned` até a consolidação dos componentes paramétricos nas fases R6–R12.

## 5. Próxima fase

**Fase R3** — Schema efetivo único 100% serializável (sem callbacks) e randomização determinística respeitando `lockedPaths`.
