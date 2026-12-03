# Industrial Sci-Fi / Used Future — contrato de estilo arquitetônico

**ID proposto:** `industrial-sci-fi` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Módulos funcionais, reforços, painéis técnicos. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: aço, polímero, vidro. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: airlock, duto, chapa, conector. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: espessura, ritmo, folga de conexão. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [S06](../imoveis/S06.md), [S09](../imoveis/S09.md), [S03](../imoveis/S03.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Corredores e interfaces encaixados; desgaste separado. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Industrial+Sci-Fi+%2F+Used+Future+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
