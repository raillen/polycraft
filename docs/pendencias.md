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

## Expansão planejada

- [ ] Escolher e implementar a próxima ficha depois do A02. O [catálogo de 60 arquétipos](architecture/README.md) organiza as ondas; o [pacote de 138 famílias de props](props/README.md) segue as prioridades P0–P4.
- [ ] Definir o contrato de `AssetRecipe` para a expansão procedural de props, reutilizando o PRNG determinístico e as receitas versionadas já existentes.