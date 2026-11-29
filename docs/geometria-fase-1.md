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

As quatro receitas JSON preservaram o mesmo conteúdo. O OBJ do Sobrado Atual preservou o hash completo. Nos outros modelos, a alteração se concentra nos painéis solares e seus apoios. A comparação remove somente os objetos solares e ajusta os índices das faces restantes para verificar a integridade da outra geometria. [Referência histórica da cobertura](../tests/fixtures/roof-corrections.json)

### Referência após os novos encaixes

A comparação parte da revisão `ffe48d1`. Mudaram as portas de sacada, paredes, janelas, frisos, ripados, descidas de calha e detalhes de acesso. A tabela mostra quantas peças permaneceram idênticas após excluir os grupos de objetos com mudanças.

| Modelo | Peças atuais | Triângulos atuais | Peças preservadas |
| --- | ---: | ---: | ---: |
| Casa Moderna | 312 | 7.968 | 162 |
| Sobrado Atual | 405 | 9.824 | 122 |
| Prédio Urbano | 1.396 | 32.400 | 442 |
| Loft Estúdio | 192 | 9.309 | 82 |

O teste confere o hash do OBJ completo e o hash da geometria compartilhada com a revisão anterior. As receitas continuam sendo comparadas com o arquivo original. [Testes dos presets](../tests/presets.test.ts) · [Referência dos encaixes](../tests/fixtures/facade-corrections.json)

## Encaixes em três dimensões

| Caso | Como o gerador resolve |
| --- | --- |
| Escada externa | Calcula pisos e espelhos pelo desnível. Usa volumes por degrau e patamar para reservar altura livre junto ao alpendre, ao anexo e à sacada superior. Tenta inverter o lance e depois mudar de lado. Se nenhuma posição permitir a passagem, omite a escada e o vão correspondente. |
| Porta e guarda-corpo | Usam a posição do patamar. A porta abre para dentro e o guarda-corpo deixa uma passagem na sacada lateral ou no terraço recuado. O terreno inclui o patamar inferior quando a base está ativa. |
| Sacadas por fachada | Cada lado selecionado usa uma faixa junto à parede. Se o anexo ocupar parte dessa faixa, o piso procura espaço livre no mesmo lado. A posição final orienta a porta, os retornos do guarda-corpo e o acesso da escada. No visor, **Ver encaixes** mostra a faixa original quando o anexo exige ajuste. |
| Giro da veneziana | Cada folha e dobradiça usam caixas orientadas pela rotação. A checagem compara as caixas na horizontal e as alturas na vertical. O percurso é dividido em etapas de até 5°, com uma folga que cobre o movimento entre os pontos de checagem. A folha para no último ângulo livre. Se já houver interferência na posição fechada, o gerador omite a folha. |
| Fachadas vizinhas | A geração converte as reservas de cada parede para o sistema de coordenadas do pavimento. A grade espacial filtra as reservas fixas próximas e a checagem orientada decide o contato. As folhas móveis de ambas as paredes também entram na consulta. |
| Portas e portões | Entrada, escada e garagem usam o mesmo cálculo de rotação. O portão basculante consulta a faixa livre da escada e as colunas do alpendre. A parede, a moldura e o visor compartilham os perfis em arco e ogiva. |
| Fachada detalhada | A reserva bloqueia a abertura quando as faixas de altura e profundidade se cruzam. As molduras das janelas usam o mesmo contorno do recorte e uma seção chanfrada. O visor identifica obstáculos para janelas comuns, salientes, de canto e para o ripado. |
| Telhado com chanfros | O gerador divide um contorno convexo em águas planas que se encontram nas linhas de mesma distância aos beirais. O chanfro fica dentro do beiral para cobrir todos os cantos das paredes. A malha e o cálculo de apoio usam os mesmos planos, inclusive nas arestas entre águas. |
| Telhados reentrantes | Os perfis em L, T e U usam a menor distância chanfrada aos segmentos do contorno. Isso gera águas planas, cumeeiras e rincões. A triangulação subdivide as bordas compartilhadas e a consulta de apoio usa os mesmos planos. Uma laje inferior fecha a parte reentrante do edifício. |
| Escadas com mudança de direção | Cada traçado fornece seus degraus, patamares e espaços livres. Guarda-corpos, acesso superior, terreno e portões consultam esse traçado. Os degraus em balanço usam uma longarina central. |
| Corrimão chanfrado | O perfil segue a bissetriz nas quinas da sacada e dos terraços. Quando o patamar da escada abre uma passagem, os trechos terminam nas bordas do vão. |
| Laje compacta | Claraboia, climatização, jardineira e outros acessórios procuram apoio dentro do parapeito e fora das áreas reservadas. O visor mostra posições recusadas e identifica as reservas que interferiram. |

Nesta etapa de encaixes, a climatização e a jardineira da Casa Moderna mudaram de posição. No Prédio Urbano, a climatização mudou de posição. [Testes de geometria](../tests/geometry-corrections.test.ts) · [Testes da cobertura](../tests/roof-placement.test.ts)

Em uma amostra determinística com 360 reservas e 25 consultas, a grade examinou 29,6 candidatas em média e 43 no pior caso. O teste compara o resultado da colisão orientada com a busca direta. [Verificações de encaixes e geometria](../tests/remaining-geometry.test.ts)

Na revisão seguinte, as mudanças se concentram nas janelas em arco do Loft Estúdio e nos pisos, tetos, frisos e estrados dos outros três modelos. Os recortes perimetrais deixam o interior livre, e a elevação do piso de acabamento sobre a laje evita que as faces dividam o mesmo plano. As venezianas usam o contorno do vidro para recortar as folhas e cada ripa, e a abertura reserva a projeção da folha que gira sobre a dobradiça. [Testes da fachada](../tests/detailed-facade.test.ts)

## Medição visual

Cada modelo foi capturado no Chromium com WebGL em cinco vistas ortográficas. As revisões usam o mesmo enquadramento, resolução de 600 × 470, iluminação diurna, material Standard e mapa de sombras de 512 × 512. As capturas mostram o gerador e a iluminação de estúdio em um canvas isolado.

As métricas separam as peças do OBJ dos meshes, que incluem partículas de fumaça. A contagem de chamadas de desenho inclui as passagens de sombra e cor do ensaio. O tempo de geração é a mediana de três reconstruções depois do aquecimento. O tempo de renderização de cada vista inclui a espera pela conclusão dos comandos WebGL. Os tempos medem uma sessão com SwiftShader. Houve variação inclusive no Sobrado Atual, cuja malha e contagem de chamadas de desenho são idênticas. Isso limita a comparação de desempenho entre as duas revisões.

A [suíte de regressões geométricas](../tests/geometry-corrections.test.ts) valida dimensões, afastamentos, inclinação, apoios e soleiras. Execute com `npm test`.
