# Relatório R5 — Motor de Superfícies, Frames Rígidos e Recorte de Aberturas

## Resumo da Entrega

Implementado o motor paramétrico de superfícies em `src/core/surface-engine.ts`, operando exclusivamente sobre `SurfaceDefinition` do `BuildingPlan` (sem dependência de Three.js ou DOM) e exposto via comandos em `src/core/agent-api.ts`.

## Capacidades Implementadas

1. **Amostragem de Superfícies (`sampleSurface`):**
   - Suporta superfícies planas/poligonais (fachadas retangulares, alas L/T/U, faces frontais `+Z` da Casa-colmeia) e superfícies curvas (`curved-loft` de caule e chapéu da Casa-cogumelo).
   - Em `curved-loft`, compartilha a mesma lei `smoothstep` de deformação (`bendX`, `bendZ`, `twist`, `widthScale`, `depthScale`) usada em `src/building/mushroom-deformation.ts`, evitando divergência entre planejamento e geometria.
2. **Frames Ortonormais Rígidos (`createSurfaceFrame`):**
   - Retorna base ortonormal `(right, up, normal)` unitária e `rigidScale: [1, 1, 1]`, preservando proporções rígidas de portas, janelas, chaminés e lanternas mesmo sob deformação extrema do caule/chapéu orgânico.
   - Calcula escalas métricas reais (`arcLengthScaleU`, `arcLengthScaleV`) com aproximação de perímetro elíptico de Ramanujan para o caule orgânico.
3. **Projeção e Offset (`projectPointOntoSurface`, `createOffsetSurface`):**
   - Projeta pontos 3D na superfície alvo retornando `(u, v)`, posição projetada, normal, distância em metros e flag `insideBoundary`.
   - Gera superfícies deslocadas ao longo da normal (ou raio/aba no caso de cascas orgânicas).
4. **Recorte de Aberturas na Fronteira Finita (`clipOpeningToBoundary`):**
   - Garante folga mínima (`clearanceMeters`), reposiciona aberturas próximas às bordas (`surface.opening.shiftedInsideBoundary`), limita largura/altura (`surface.opening.widthClamped`, `surface.opening.heightClamped`) ou rejeita com `surface.opening.tooSmall`.

## Comandos Headless Adicionados

- `surface.sample`: `{ id, u, v }`
- `surface.frame`: `{ id, u, v }`
- `surface.project`: `{ id, point: [x, y, z] }`
- `surface.clipOpening`: `{ id, uCenter, vCenter, widthMeters, heightMeters, clearanceMeters? }`

## Validação

- Suíte headless: `tests/surface-engine-r5.test.ts` (3/3 passando).
- Verificados frames ortonormais com `rigidScale: [1, 1, 1]` em: Casa Terraço plana, Casa Terraço L-shape, Casa-cogumelo sob `bendX=0.25, bendZ=-0.22, twist=6, widthScale=1.35, depthScale=0.85` e Casa-colmeia `+Z`.
