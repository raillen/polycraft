# Linha de base visual e correções geométricas

A linha de base usa a revisão `7fd29b3` e os quatro modelos do catálogo. O gerador já recortava as paredes para vitrines, janelas de canto, janelas salientes e acessos opcionais. As janelas e portas comuns dos modelos padrão ainda usam a estrutura de volumes sólidos.

## Correções verificadas

| Caso | Verificação |
| --- | --- |
| Janela arqueada larga | A abertura de 2,4 × 0,7 conserva essas dimensões. Os semieixos da curva são independentes. |
| Faixa panorâmica com ripado | As aberturas e o painel reservam trechos da fachada. A janela usa o maior trecho disponível, com folga para moldura e peitoril. |
| Painéis solares | A orientação acompanha a face da cobertura. Os quatro apoios de cada painel terminam na geometria do telhado. As posições evitam as áreas reservadas dos acessórios avaliados. |
| Jardim e chaminé | Quando ambos estão ativos, a jardineira procura um espaço livre no interior do deck. Sem espaço para a peça inteira, a jardineira fica ausente. |
| Acesso à sacada em L | O vão usa a faixa ocupada pelo piso da sacada. A soleira fica na altura desse piso e mantém folga nas bordas da fachada. |

Águas-furtadas e apoios de caixas d’água, torres e antenas também consultam a superfície construída. A reserva de cobertura desta etapa contempla painéis solares, chaminé, jardim, claraboia e climatização. O acesso por porta de correr continua seguindo a opção configurada no editor.

## Compatibilidade dos modelos

| Modelo | Peças antes → depois | Triângulos antes → depois |
| --- | ---: | ---: |
| Casa Moderna | 263 → 267 | 6.568 → 6.744 |
| Sobrado Atual | 454 → 454 | 10.612 → 10.612 |
| Prédio Urbano | 1.334 → 1.338 | 29.532 → 29.708 |
| Loft Estúdio | 142 → 150 | 5.228 → 5.452 |

As quatro receitas JSON preservaram o mesmo conteúdo. O OBJ do Sobrado Atual preservou o hash completo. Nos outros modelos, a alteração se concentra nos painéis solares e seus apoios. A comparação remove somente os objetos solares e ajusta os índices das faces restantes para verificar a integridade da outra geometria. A referência original continua no repositório. [Testes dos presets](../tests/presets.test.ts) · [Referência desta correção](../tests/fixtures/roof-corrections.json)

## Medição visual

Cada modelo foi capturado no Chromium com WebGL em cinco vistas ortográficas. As revisões usam o mesmo enquadramento, resolução de 600 × 470, iluminação diurna, material Standard e mapa de sombras de 512 × 512. As capturas mostram o gerador e a iluminação de estúdio em um canvas isolado.

As métricas separam as peças do OBJ dos meshes, que incluem partículas de fumaça. A contagem de chamadas de desenho inclui as passagens de sombra e cor do ensaio. O tempo de geração é a mediana de três reconstruções depois do aquecimento. O tempo de renderização de cada vista inclui a espera pela conclusão dos comandos WebGL. Os tempos medem uma sessão com SwiftShader. Houve variação inclusive no Sobrado Atual, cuja malha e contagem de chamadas de desenho são idênticas. Isso limita a comparação de desempenho entre as duas revisões.

A [suíte de regressões geométricas](../tests/geometry-corrections.test.ts) valida dimensões, afastamentos, inclinação, apoios e soleiras. Execute com `npm test`.
