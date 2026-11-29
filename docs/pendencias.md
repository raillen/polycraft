# Pendências ativas

[README](../README.md) · [Roadmap](../ROADMAP.md) · [Changelog](../CHANGELOG.md)

**Atualizado em 29/11/2026.** Este é o backlog acionável para retomar o projeto. Ao concluir um item, marque-o aqui, registre a entrega no [changelog](../CHANGELOG.md) e mova o resumo para **Entregue** no [roadmap](../ROADMAP.md).

## Próxima implementação

- [ ] **A02 · Chalé de montanha.** Criar uma tipologia residencial alpina com telhado de duas águas, beirais, varanda de madeira e fundação. Reutiliza os geradores atuais de telhado, fachada, acessos e materiais. Complexidade baixa. Ficha e critérios em [Arquitetura convencional](architecture/CONVENCIONAL.md#a02--chalé-de-montanha).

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

- [ ] Escolher e implementar a próxima ficha depois do A02. O [catálogo de 60 arquétipos](architecture/README.md) organiza as construções; o [roadmap de props e ambientes](roadmap-props-ambientes.md) acompanha as 138 famílias P0–P4.
- [ ] Definir o contrato de `AssetRecipe` para a expansão procedural de props, reutilizando o PRNG determinístico e as receitas versionadas já existentes.