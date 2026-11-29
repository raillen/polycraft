# Shaders e renderização

## Resumo

- O visor oferece doze modos de shader, incluindo três modos PBR.
- O pós-processamento PBR combina SSAO linear/HDR, ACES, saída sRGB e FXAA.
- Onze superfícies PBR, desgaste de componentes e quatro perfis artísticos estão integrados aos materiais.
- O GLB Triplanar usa um bake aproximado por UV dominante, sem depender do shader injetado.

## Modos atuais

| Modo | Base | Iluminação | Sombras em tempo real |
| --- | --- | --- | --- |
| PBR Studio | `MeshStandardMaterial` / `MeshPhysicalMaterial` | Física | Sim |
| Realistic Low Poly | PBR + normal + ORM | Física | Sim |
| Toon Studio | `ShaderMaterial` | Cel estilizado | Não |
| Comic Ink | `ShaderMaterial` | Cel + halftone | Não |
| Studio Clay | `ShaderMaterial` | Wrapped diffuse | Não |
| Gooch CAD | `ShaderMaterial` | Gooch + grade | Não |
| Holograma | `ShaderMaterial` | Fresnel + scanlines | Não |
| Matcap Studio | `MeshMatcapMaterial` | Matcap procedural | Não |
| X-Ray / Cutaway | `ShaderMaterial` | Casca translúcida | Não |
| Paper / Sketch | `ShaderMaterial` | Hachura + papel | Não |
| Pixel / Dither | `ShaderMaterial` | Paleta + Bayer 4×4 | Não |
| Triplanar PBR | `MeshStandardMaterial` | PBR triplanar | Sim |

Os modos PBR usam ACES, saída sRGB, ambiente, vidro físico e sombras PCF. Os modos estilizados são intencionalmente não físicos.

## Pipeline, qualidade e materiais

Com SSAO ativo, a ordem é **SSAO → ACES → sRGB → FXAA**. O destino beauty usa half-float quando o WebGL 2 oferece suporte. Sem esse suporte, usa unsigned byte. Sem SSAO, o renderer aplica ACES e sRGB diretamente; o FXAA acompanha apenas o pipeline de pós-processamento.

| Qualidade | Pixel ratio máximo | Kernel SSAO | Escala do SSAO |
| --- | --- | --- | --- |
| Desempenho | 1 | 16 | 50% |
| Equilibrada | 1,5 | 24 | 75% |
| Alta | 2 | 32 | 100% |

A escala reduz apenas os alvos de normal, oclusão e blur. A imagem beauty permanece na resolução do visor.

As onze superfícies são `stucco`, `brick`, `concrete`, `wood`, `roof`, `pavement`, `grass`, `solar`, `metal`, `soil` e `foliage`. O ORM usa R=oclusão ambiente, G=rugosidade e B=metalicidade.

O desgaste de cobertura e equipamentos combina normal, ORM e AO próprios. O controle **Cobertura e componentes** funciona sem exigir fachada detalhada. O GLB Standard recebe esses mapas combinados e a UV secundária usada pelo AO.

Os perfis **Natural**, **Quente**, **Dramático** e **Monocromático** alteram paleta, albedo e acabamento por dados declarativos. Também ajustam intensidade de textura, rugosidade e metalicidade.

## Auditoria

### Problemas de correção

- Os shaders customizados não aplicavam tone mapping nem saída sRGB.
- O Comic Ink usava `smoothstep` com arestas invertidas.
- A normal mundial era calculada com `mat3(modelMatrix)`, sem tratar escala não uniforme.
- Halftone, grade e scanlines dependiam de pixels ou coordenadas mundiais sem anti-aliasing por derivadas.
- A precisão do shader não era selecionada explicitamente pela capacidade do dispositivo.
- O inspetor GLSL mostrava comentários nos modos PBR, em vez do material nativo usado.

### Melhorias de qualidade

- Toon com `gradientMap` e half-Lambert.
- Contornos em clip space, com espessura estável.
- SSAO opcional.
- Matcap procedural para mobile.
- Perfis de qualidade e limites de resolução.

### Novos modos candidatos

| Modo | Uso | Custo relativo |
| --- | --- | --- |
| Matcap Studio | Prévia rápida com aparência de estúdio | Baixo |
| X-Ray / Cutaway | Inspeção de interiores e encaixes | Médio |
| Paper / Sketch | Apresentação arquitetônica conceitual | Médio |
| Pixel / Dither | Estética retrô com Bayer 4×4 ou 8×8 | Baixo |
| Triplanar PBR | Reduz costuras de UV em telhados e componentes | Alto |

## Plano P0 — concluído

- [x] Aplicar tone mapping e sRGB nos shaders customizados.
- [x] Corrigir o `smoothstep` invertido.
- [x] Usar `normalMatrix` e iluminação em view space.
- [x] Declarar explicitamente os modos estilizados como não sombreados.
- [x] Selecionar precisão highp/mediump pela capacidade do renderer.
- [x] Usar `fwidth` nos padrões sensíveis à resolução.
- [x] Corrigir o inspetor GLSL dos materiais nativos.

Validação: os sete modos compilaram em Chromium com WebGL por software, sem erros de console. O inspetor mostra `MeshStandardMaterial / MeshPhysicalMaterial` nos modos PBR e desabilita as abas Vertex/Fragment nesses casos.

## Plano P1 — concluído

- [x] GradientMap ajustável no Toon.
- [x] Contornos em clip space.
- [x] SSAO opcional em PBR Studio, Realistic Low Poly e Triplanar PBR.
- [x] Matcap Studio procedural.

## Plano P2 — concluído

- [x] X-Ray / Cutaway.
- [x] Paper / Sketch.
- [x] Pixel / Dither com Bayer 4×4.
- [x] Triplanar PBR com cor, normal, ORM e AO.

O Triplanar usa `MeshStandardMaterial` e preserva sombras, vertex colors e tone mapping. Fachadas com desgaste baked continuam usando UV padrão para não repetir as marcas.

No GLB, cada face recebe UV do eixo dominante em coordenadas mundiais. Vértices compartilhados são divididos apenas nas junções de projeção. O ORM é pré-composto para manter a mistura de rugosidade, metalicidade e AO da força parcial. O exportador mantém materiais Standard, cores, mapas PBR e `uv2` para AO. A mistura triplanar exata não é preservada no bake.

Validação: os doze modos compilaram em Chromium com WebGL por software. SSAO ligou e desligou em Standard e Triplanar sem erros.

Verificação da entrega: `npm test` passou com 116 testes e `npm run build` concluiu o site estático. O fluxo em navegador exercitou os três perfis de qualidade, desgaste de componentes, perfil monocromático, exportações GLB Standard e Triplanar e recarga de um projeto com qualidade alta.

## Aleatório

O botão **Aleatório** preserva o shader e seus parâmetros. O sorteio cobre todos os campos obrigatórios de `BuildingParameters` e todos os campos de `ArchitectureOptions`.

Cobertura parcial:

- Overrides de acessórios por fachada: 28% por lado.
- Sacadas por fachada: 36% dos sorteios.
- Materiais explícitos por andar: 23%.
- Cores: uma paleta completa, não canais independentes.
- `windowColumns` e `balconyType` perdem efeito quando o modo personalizado está ativo.

Não são sorteados: câmera, grade, wireframe, diagnósticos, rotação automática, seletores de edição e ações de arquivo.

## Fontes

- [Three.js — Toon com GradientMap e OutlineEffect](https://threejs.org/examples/webgl_materials_toon.html)
- [Three.js r128 — OutlineEffect](https://github.com/mrdoob/three.js/blob/r128/examples/js/effects/OutlineEffect.js)
- [Three.js — MatCap](https://threejs.org/examples/webgl_materials_matcap.html)
- [Three.js r128 — SSAOPass](https://github.com/mrdoob/three.js/blob/r128/examples/js/postprocessing/SSAOPass.js)
- [MDN — WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
- [Ordered dithering](https://en.wikipedia.org/wiki/Ordered_dithering)
