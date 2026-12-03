# Atlante / Aquática — contrato de estilo arquitetônico

**ID proposto:** `atlantean` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Formas marinhas, conchas, colunas e luz filtrada. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: cerâmica, madrepérola, vidro. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: ramo coralino, arco, membrana. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: curvatura, distribuição, translucidez. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [O10](../imoveis/O10.md), [S06](../imoveis/S06.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Não copiar coral real como asset sem licença; vãos livres. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Atlante+%2F+Aqu%C3%A1tica+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
