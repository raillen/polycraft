# Japonesa — contrato de estilo arquitetônico

**ID proposto:** `japanese` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Grade, engawa, beirais e divisórias leves. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: madeira, papel, telha. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: shoji, pilar, cobertura curva. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: módulo, transparência, recuo. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A03](../imoveis/A03.md), [A28](../imoveis/A28.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Distinguir variantes regionais e históricas; não misturar indiscriminadamente. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Japonesa+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
