# Atompunk / Googie — contrato de estilo arquitetônico

**ID proposto:** `atompunk` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Curvas Space Age, marquises e pontas expressivas. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: esmalte, cromo, vidro. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: cápsula, marquise, friso. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: curvatura, projeção, espessura de friso. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A07](../imoveis/A07.md), [A08](../imoveis/A08.md), [S01](../imoveis/S01.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Silhueta retrô sem depender de cor laranja. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Atompunk+%2F+Googie+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
