# High Fantasy — contrato de estilo arquitetônico

**ID proposto:** `high-fantasy` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Silhuetas de castelo, torres e motivos mágicos. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: pedra, madeira, cristal. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: torre, arco, ponte, cristal. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: altura de torre, ornamentação, distribuição de cristais. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [F03](../imoveis/F03.md), [F06](../imoveis/F06.md), [F07](../imoveis/F07.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Não copiar IP; estruturas apoiadas. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=High+Fantasy+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
