# Industrial — contrato de estilo arquitetônico

**ID proposto:** `industrial` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Estrutura aparente, chapas, dutos e repetição. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: aço, tijolo, concreto. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: tesoura, tubo, chapa, portão. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: passo estrutural, raio de duto, corrugação. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A20](../imoveis/A20.md), [A21](../imoveis/A21.md), [A23](../imoveis/A23.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Dutos e estruturas conectados; aberturas livres. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Industrial+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
