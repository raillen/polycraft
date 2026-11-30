# Pendências ativas

[README](../README.md) · [Roadmap](../ROADMAP.md) · [Changelog](../CHANGELOG.md)

**Atualizado em 29/11/2026.** Este é o backlog acionável para retomar o projeto. Ao concluir um item, marque-o aqui, registre a entrega no [changelog](../CHANGELOG.md) e mova o resumo para **Entregue** no [roadmap](../ROADMAP.md).

## Prioridade 0 — Controle por code agent, API pública e MCP

- [ ] **Registro de comandos + introspecção geométrica headless.** Toda opção/função/menu vira comando tipado; o agente vê o modelo por código (bounds, apoios, colisões), não por print. Plano em [Agent control, API e MCP](agent-api-mcp.md).
- [ ] **Ponte local, MCP e API pública futura.** Fases P1–P3 do plano.

## Próximo desenvolvimento — Prioridade 1: arquitetura por camadas

- [ ] **Núcleo, componentes, famílias, sub-seeds e UI data-driven.** Refatorar antes de adicionar mais arquétipos, preservando hashes e receitas. Plano em [Arquitetura por camadas](arquitetura-camadas.md).
- [ ] Migrar o gerador retangular para `rectangularBuilding`; mushroom e chalet para famílias próprias.
- [ ] Alinhar o registro de comandos da Prioridade 0 aos schemas de família.

## Próxima implementação

- [ ] **F08 · Taverna fantástica.** Próxima tipologia após o celeiro. Reutiliza casa medieval/cafeteria, alpendre, anexos e iluminação quente. Complexidade baixa. Ficha em [Arquitetura experimental](architecture/EXPERIMENTAL.md#f08--taverna-fantástica).
- [x] **A19 · Celeiro.** Implementado com cobertura gambrel, portão com travessas, porta do feno e silo anexo apoiado.
- [x] **A02 · Chalé de montanha.** Implementado com variantes alpina, A-frame e refúgio, beirais com suportes, janela da cumeeira, varanda envolvente, fundação de pedra, superfície PBR de pedra e receita própria.
- [x] **A07 · Cafeteria e restaurante.** Implementada com frente comercial, vitrine, toldo, letreiro na fachada, mesas externas, guarda-sóis e receita validada.

## Interface e exportação

- [ ] Exibir no HUD o tamanho total do GLB com texturas, além do tamanho da malha. Hoje o visor mostra apenas a geometria.
- [ ] Adicionar captura PNG do visor.
- [ ] Adicionar HDRI e sombras de contato.
- [ ] Tornar o bake do Triplanar exato no GLB. O bake atual usa a UV dominante por face e é aproximado.
- [ ] Expor uma escala comum de textura entre os modos de renderização.
- [ ] Converter os demais shaders personalizados em texturas exportáveis.

## Materiais e modelos

- [ ] Revisar visualmente os 63 mapas PBR nos cinco presets, incluindo repetição, força, desgaste e troca entre fallback procedural e imagens.
- [ ] Reimportar o GLB da Casa-cogumelo em engines externas e conferir materiais, UVs e escala.
- [ ] Disponibilizar **Objetos de cena** no catálogo quando o gerador da categoria existir.

## Desempenho e validação

- [ ] Medir a frequência e o custo da reconstrução da cena durante o arraste de controles.
- [ ] Implementar invalidação incremental, uso de workers quando medido, instâncias e níveis de detalhe (LODs).
- [ ] Validar interações em outros navegadores, telas de toque e leitores de tela.
- [ ] Planejar a atualização do Three.js.

## Planejamento em análise

As frentes abaixo ainda não são um backlog de implementação; servem para analisar escopo, dependências e critérios de aceite antes de entrar na fila.

- [ ] [Animação de componentes](../ROADMAP.md#animação-de-componentes) e [exportação game-ready](../ROADMAP.md#exportação-game-ready)/[Three.js](../ROADMAP.md#exportação-threejs): portas, janelas, venezianas e persianas animadas; pacotes para engines e para Three.js.
- [ ] [Estúdio de sprites](../ROADMAP.md#estúdio-de-sprites) e [materiais por elemento](../ROADMAP.md#materiais-por-elemento): vistas isométrica, top-down e side-scroll; sobrescrita de materiais por elemento.
- [ ] [Personalização de interiores](../ROADMAP.md#personalização-de-interiores): paredes internas, cômodos, móveis, eletrônicos e acabamentos por ambiente.

## Expansão planejada

- [ ] Escolher e implementar a próxima ficha depois do A07. O [catálogo de 60 arquétipos](architecture/README.md) organiza as construções; o [roadmap de props e ambientes](roadmap-props-ambientes.md) acompanha as 138 famílias P0–P4.
- [ ] Terreno inclinado e fundação escalonada do chalé de montanha.
- [ ] Definir o contrato de `AssetRecipe` para a expansão procedural de props, reutilizando o PRNG determinístico e as receitas versionadas já existentes.