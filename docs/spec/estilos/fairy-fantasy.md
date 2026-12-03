# Fairy Fantasy — contrato de estilo arquitetônico

**ID proposto:** `fairy-fantasy` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Silhuetas lúdicas, flores e volumes orgânicos. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: madeira, cerâmica, fibras. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: pétala, cap, arco, lanterna. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: assimetria, curvatura, densidade. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [F01](../imoveis/F01.md), [O04](../imoveis/O04.md), [O05](../imoveis/O05.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Preservar vãos e apoio; evitar overdesign. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Fairy+Fantasy+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
