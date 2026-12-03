# Clássica — contrato de estilo arquitetônico

**ID proposto:** `classical` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Eixo, simetria, ordens de colunas e frontões. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: pedra, reboco, bronze. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: coluna, capitel, cornija, frontão. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: intercolúnio, proporção de coluna, perfil de cornija. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A18](../imoveis/A18.md), [A26](../imoveis/A26.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Evitar coluna decorativa sem base e entablamento descontínuo. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Cl%C3%A1ssica+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
