# Medieval — contrato de estilo arquitetônico

**ID proposto:** `medieval` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Enxaimel, telhados inclinados e volumes compactos. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: madeira, pedra, reboco. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: viga, arco, chaminé, telhado. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: densidade de vigas, inclinação, balanço. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A04](../imoveis/A04.md), [F08](../imoveis/F08.md), [A29](../imoveis/A29.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Vigas não atravessam janelas; apoios claros. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Medieval+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
