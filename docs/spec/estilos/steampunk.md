# Steampunk — contrato de estilo arquitetônico

**ID proposto:** `steampunk` · versão 1 · planejado como identidade independente de renderização.

## Gramática

Linguagem vitoriana industrial e mecanismos aparentes. A silhueta, ritmo e encontros devem ser reconhecíveis em clay, antes da texturização.

- Materiais preferenciais: latão, cobre, ferro, madeira. Defaults editáveis, sem sobrescrever materiais autorais.
- Componentes preferenciais: tubo, rebite, engrenagem, arco. Reutilizar seus geradores e schemas; adicionar novo componente apenas por necessidade topológica.
- Parâmetros específicos/overrides: raio de tubo, passo de rebite, ornamentação. Definir IDs, unidades, ranges e dependências após protótipo; compartilhar IDs quando semântica idêntica.
- Parâmetros comuns: dimensões do host, material por slot, ritmo, espessura, seed, condição, LOD, escala de textura, ornamentDensity quando aplicável.
- Aplicações candidatas: [A21](../imoveis/A21.md), [F08](../imoveis/F08.md), [F10](../imoveis/F10.md). Não é matriz de compatibilidade implementada; verificar por arquétipo e modo interior.

## Regras de composição e aceite

Mecanismos ancorados; evitar excesso de engrenagens sem função visual. Resolver estrutura e superfícies antes de selecionar componentes; se um detalhe for incompatível, escolher alternativa permitida ou emitir diagnóstico. Variar pelo menos três composições/receitas, preservando o núcleo formal e sem repetir geometria apenas com outra cor. Testar troca de estilo sem perder dimensões e overrides compatíveis; verificar clay, Realistic Low Poly, PS1/estilizado e LODs com câmera fixa.

[Referências visuais — busca temática](https://www.google.com/search?tbm=isch&q=Steampunk+architecture+facade+construction+details). Usar como estudo, não copiar projetos ou assets.
