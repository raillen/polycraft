# Paramétrica — contrato de estilo arquitetônico

**ID proposto:** `parametric` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Superfícies contínuas e padrões adaptativos. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: concreto, cerâmica, vidro. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: casca, nervura, painel. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: curvas de controle, frequência, espessura. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [O07](../imoveis/O07.md), [S02](../imoveis/S02.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Parâmetros têm limites de curvatura e tesselação. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Param%C3%A9trica+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
