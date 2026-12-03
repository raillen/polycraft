# Dieselpunk — contrato de estilo arquitetônico

**ID proposto:** `dieselpunk` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Massas industriais, aerodinâmica e rebites. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: aço, concreto, vidro. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: chapa, grelha, torre, tubo. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: angularidade, densidade de rebites, espessura. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A21](../imoveis/A21.md), [A23](../imoveis/A23.md), [S04](../imoveis/S04.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Não depender apenas de desgaste. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Dieselpunk+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
