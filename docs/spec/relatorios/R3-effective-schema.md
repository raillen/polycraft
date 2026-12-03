# Relatório da Fase R3 — Schema Efetivo Serializável e Locks de Randomização

- **Fase:** R3 (Schema efetivo único serializável + proteção de `lockedPaths` em `seed.apply`, `seed.randomize` e `design.apply`)
- **Revisão / ambiente:** `0.2.0-alpha.27` · Node.js `v22.23.5` (`linux x64`) · modo headless
- **Especificação de referência:** [01-contratos-arquitetura-e-receitas.md](../01-contratos-arquitetura-e-receitas.md) e [04-pilotos-e-personalizacao.md](../04-pilotos-e-personalizacao.md)

## 1. Arquivos criados ou modificados

- `src/core/effective-schema.ts` — resolvedor `resolveEffectiveSchema` que gera metadados 100% serializáveis em JSON (`id`, `type`, `label`, `unit`, `defaultValue`, `currentValue`, `min`, `max`, `step`, `enumValues`, `group`, `scope`, `visibilityRuleId`, `editable`, `impact`, `subsystemSeed`, `versionIntroduced`, `locked`), além de `randomizeStudioWithLocks` que preserva todos os caminhos bloqueados e reconcilia `foundationShape` ↔ `roofType`.
- `src/core/agent-api.ts` — exposição dos comandos `schema.effective`, `locks.list` e `locks.set`; integração de `seed.apply` e `seed.randomize` com `randomizeStudioWithLocks`.
- `tests/effective-schema-r3.test.ts` — provas headless de serialização JSON limpa (zero funções/callbacks), ocultação de controles retangulares em `mushroomHouse` e `hiveHouse`, marcação `locked` no schema efetivo e imutabilidade de caminhos bloqueados em múltiplas seeds.

## 2. Contratos preservados e alterações intencionais

- **Preservados:** `schema.list` e `family.control.set` continuam operando sem quebra; quando `lockedPaths` está vazio, `randomizeStudioWithLocks` delega exatamente para `randomizeStudioFromSeed` preservando 100% das seeds existentes.
- **Alterações intencionais:** qualquer caminho listado em `lockedPaths` via `locks.set` sobrevive tanto à randomização por seed quanto à troca de estilo arquitetônico via `design.apply`.

## 3. Critérios G1–G9 aplicáveis

- **G1 (Determinismo de seed com locks):** `pass`.
- **G6 (Schemas serializáveis e comandos):** `pass` — `JSON.parse(JSON.stringify(schema))` idêntico ao objeto retornado em todos os presets testados.

## 4. Próxima fase

**Fase R4** — Contrato `BuildingPlan` puro e serializável (sem Three.js/DOM) com planejador determinístico para todos os 10 presets e comandos `building.plan`, `surface.list` e `surface.inspect`.
