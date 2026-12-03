# Modernismo brasileiro — contrato de estilo arquitetônico

**ID proposto:** `brazilian-modernism` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Pilotis, brise-soleil, coberturas livres e curvas. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: concreto, vidro, madeira. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: pilotis, brise, laje curva, rampa. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: ritmo de brise, curvatura, altura de pilotis. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A01](../imoveis/A01.md), [A18](../imoveis/A18.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Manter térreo e circulação; suportes visuais. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Modernismo+brasileiro+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
