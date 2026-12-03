# Scrap Punk — contrato de estilo arquitetônico

**ID proposto:** `scrap-punk` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Montagem irregular, reaproveitamento e reparos. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: metal oxidado, madeira, chapa. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: painel remendado, reforço, duto. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: assimetria, densidade de remendos, desgaste. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A06](../imoveis/A06.md), [A21](../imoveis/A21.md), [S07](../imoveis/S07.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Assimetria controlada; apoio lógico e acesso preservados. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Scrap+Punk+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
