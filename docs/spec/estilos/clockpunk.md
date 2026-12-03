# Clockpunk — contrato de estilo arquitetônico

**ID proposto:** `clockpunk` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Mecânica de relojoaria, estruturas ornamentais. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: latão, madeira, bronze. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: engrenagem, anel, eixo. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: dentes, raio, espaçamento. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [F10](../imoveis/F10.md), [A30](../imoveis/A30.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Engrenagens com eixo e folga; testar movimento. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Clockpunk+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
