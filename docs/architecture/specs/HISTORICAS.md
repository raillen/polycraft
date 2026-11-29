# Especificações detalhadas · Históricas, religiosas e fantásticas

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../CONVENCIONAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## A25 · Igreja e catedral

**Variantes/presets:** Capela; românica; gótica; catedral com transepto.

**Geometria editável (faixa e padrão):** Comprimento 10–65 m (28); largura 6–35 (14); naves 1–3 (3); tramos 2–12 (6); altura nave 5–25 (12); torres 0–2 (1); altura torre 8–45 (22); arco 1–5 m (2,5); rosácea 1–7 (3); contrafortes 0–12 (6).

**Arquitetura e opções discretas:** Planta basilical/cruz/central; arco redondo/ogival; cobertura gable/abóbada; torre quadrada/agulha/cúpula; vitral geométrico; portal único/triplo; cripta visual opcional.

**Componentes anexados e ornamentos:** Arcobotantes, contrafortes, pináculos, gárgulas originais, rosácea, nervuras, colunas, capitéis, sinos estáticos, altar fixo, escadaria, ferragens. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Calcário #c9bea5, pedra escura #817e75, chumbo #4b5054, vitrais #355b99/#b95149/#dbb958; erosão e juntas. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Nave, corredores, transepto, coro e capelas laterais; abóbada interna opcional, torre acessível apenas se escada modelada.

**Geração e dependências:** Módulos de tramos; pilares fora dos vãos; nervuras encontram apoios; rosácea recorta fachada; torres e contrafortes conectados. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar capela simples e três naves, rosácea e agulha; interior sem faces invertidas ou vitrais sobrepostos. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A26 · Templo clássico

**Variantes/presets:** Pórtico; períptero; templo circular; ruína controlada.

**Geometria editável (faixa e padrão):** Comprimento 8–40 m (20); largura 6–24 (12); colunas frente 4–10 (6); laterais 4–16 (10); altura coluna 3–12 (6); raio 0,25–1,2 (0,55); intercolúnio 1,5–4 (2,4); frontão 10–35° (20); degraus 1–8 (3); dano 0–35% (0).

**Arquitetura e opções discretas:** Dórico/jônico/coríntio estilizados; planta retangular/circular; pórtico/perímetro; cobertura intacta/parcial; frisos lisos/geométricos; coluna inteira/estriada; portal simples.

**Componentes anexados e ornamentos:** Capitéis, caneluras, entablamento, frontão, frisos originais, cornija, degraus, bases, blocos de ruína presos à estrutura, altar fixo opcional. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Mármore #e1d9c6, calcário #c9b79a, terracota #b66d50, bronze #9b815c; estrias, juntas e erosão. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Cella oca, pronaos, circulação perimetral; passagem principal sempre livre; ruína remove apenas peças permitidas.

**Geração e dependências:** Grade de colunas e níveis, frisos alinhados, frontão apoiado; dano determinístico mantém partes apoiadas e sem faces abertas acidentais. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar períptero, circular, dano máximo; nenhuma coluna isolada flutua; interior acessível. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A27 · Farol

**Variantes/presets:** Farol costeiro de pedra; torre listrada; farol moderno; farol com casa anexa.

**Geometria editável (faixa e padrão):** Altura 8–40 m (18); raio base 1,5–5 (2,8); taper 0–35% (15%); níveis 2–12 (5); galeria 0,5–1,8 (0,9); lanterna raio 0,8–3 (1,5); janelas por nível 0–4 (1); inclinação cobertura 15–60° (35); anexo 0–1 (1); faixa cores 0–6 (3).

**Arquitetura e opções discretas:** Seção circular/octogonal/quadrada; listrado/pedra/liso; lanterna envidraçada; cúpula/cone; galeria de metal/pedra; porta arqueada; anexos; luz estática ou rotação visual opcional.

**Componentes anexados e ornamentos:** Lentes estilizadas, montantes, guarda-corpos, escada interna helicoidal, portinholas, calhas, respiros, para-raios decorativo e placa fictícia. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Pedra #a79d8c, branco #e9e6d8, vermelho #ad493e, metal #46565e; salitre, tinta descascada, vidro e cobre patinado. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Piso, escada e lajes com abertura, sala de lanterna, anexo conectado; não simular alcance luminoso de navegação.

**Geração e dependências:** Revolution com espessura e recortes, escada acompanha taper; lanterna apoiada, galeria acessível; pivô da luz separado. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 40 m e taper máximo, escada e anexos; luz não atravessa paredes e não exporta palco. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A28 · Pagode oriental

**Variantes/presets:** Pagode de três níveis; cinco níveis; torre de jardim; pavilhão oriental.

**Geometria editável (faixa e padrão):** Níveis 3–7 (5); largura base 4–15 m (8); altura piso 2–4 (2,6); taper por nível 5–18% (10%); beiral 0,5–2 (1); curvatura beiral 0–0,6 (0,25); inclinação 15–40° (25); pilares 4–12 (8); galeria 0–1,4 (0,6); pináculo 0,5–3 (1,3).

**Arquitetura e opções discretas:** Planta quadrada/octogonal; cobertura hip curvada; caixilhos treliça; varanda anelar; porta dupla; coroa com anéis; pintura lisa ou policromada.

**Componentes anexados e ornamentos:** Vigas e consoles dougong estilizados, telhas, sino decorativo, balaústres, frisos, lanternas, pináculo e degraus. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Vermelhão #a74638, madeira #805638, telha #485955, ouro #c5a05b; madeira pintada, cerâmica, cobre patinado. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Níveis ocos opcionais, escada interna ou galeria, acesso de base; não alegar fidelidade a pagode histórico específico.

**Geração e dependências:** Taper mantém área útil visual; cada cobertura apoia no piso; curvas sem cruzamento; consoles e galerias não bloqueiam vãos. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 7 níveis e taper limite, curvatura máxima; perfis coerentes e sem telhas flutuantes. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A29 · Ferraria medieval

**Variantes/presets:** Ferraria de aldeia; oficina aberta; casa-oficina medieval; forja de pedra.

**Geometria editável (faixa e padrão):** Largura 6–15 m (8); profundidade 5–16 (10); pisos 1–2 (1); altura 2,7–4,5 (3,4); inclinação 25–55° (38); abertura oficina 1,8–4,5 (3); cobertura alpendre 0–3 (1,5); chaminé 0,8–3,5 (1,8); bancada 1–3 m (1,6); janelas 0–5 (2).

**Arquitetura e opções discretas:** Oficina aberta/porta dupla; telhado gable/shed; pedra/enxaimel; forja visual fixa; chaminé reta/curva; entrada residencial opcional; venezianas.

**Componentes anexados e ornamentos:** Bigorna e bancada fixáveis, forja estilizada sem funcionamento real, capuz, chaminé, ferragens, porta de estábulo, lanternas, letreiro, vigas e suportes. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Pedra #817d70, ferro #474b4d, madeira #755038, fuligem #3a3734; tijolo refratário visual, ferrugem, emissivo âmbar. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Área de trabalho e residência opcional, espaço frontal livre, divisão entre volumes; ferramentas soltas como props independentes.

**Geração e dependências:** Reserva de abertura ampla, capuz liga à chaminé visual, vigas não cruzam o volume de trabalho, emissão sem fogo simulado. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar oficina aberta e dois pisos, chaminé e acesso; sem props bloqueando vão. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A30 · Torre de mago

**Variantes/presets:** Torre de mago cilíndrica; poligonal; coroa de observatório; torre com anexos.

**Geometria editável (faixa e padrão):** Altura 8–35 m (16); raio 2–6 (3); pisos 2–8 (4); lados 6–48 (16); taper 0–25% (10%); torção total ±6° (0); balanço coroa 0–1,5 (0,5); janelas por piso 1–6 (3); varanda 0–1,5 (0,6); pináculos 0–6 (2).

**Arquitetura e opções discretas:** Coroa cone/cúpula/ameias; porta ogival/rúnica; vitrais; varanda circular; escada interna helicoidal; anexo de estudo; telescópio decorativo opcional.

**Componentes anexados e ornamentos:** Contrafortes, molduras, cornijas, cristais presos, brasões fictícios, runas, lanternas, beiral, chaminé, passarela curta e anéis ornamentais. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Pedra #777589, telha #464267, madeira #79543d, latão #c6a25b; cristal emissivo, vitral, pátina e musgo localizado. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Pisos com abertura de escada, sala de estudo, galeria e coroa; anexo conectado só com portal real.

**Geração e dependências:** Revolution/polígono com vãos por piso; contorção suave normalizada; coroa não cruza varanda; reservas para telescópio e escada. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar raio mínimo, oito pisos, torção máxima e anexo; passagem vertical e estabilidade visual. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

