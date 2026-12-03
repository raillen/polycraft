# Orgânica — contrato de estilo arquitetônico

**ID proposto:** `organic` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Continuidade de volumes e integração ao terreno. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: terra, madeira, reboco. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: loft, casca, abertura curva. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: bend, twist, taper, assimetria. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [O01](../imoveis/O01.md), [O02](../imoveis/O02.md), [O04](../imoveis/O04.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Deformação do host antes de acessórios rígidos. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Org%C3%A2nica+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
