# Especificações detalhadas · Residenciais

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../CONVENCIONAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## A01 · Mansão contemporânea

**Variantes/presets:** Villa pátio; mansão escalonada; residência tropical; minimalista brutalista.

**Geometria editável (faixa e padrão):** Largura 12–30 m (20); profundidade 10–28 (18); pisos 1–3 (2); pé-direito 2,7–4,5 (3,2); recuo superior 0–4 (1); alas 1–3 (2); pátio 0–40% (20%); balanço 0–2 m (0,8); terraço 0–5 m (2); altura platibanda 0,3–1,2 (0,5).

**Arquitetura e opções discretas:** Planta L/U/H/retangular; telhado plano/borboleta/verde; fachada ventilada/vidro de canto/brises; garagem simples/dupla; porta pivotante/dupla; sacadas vidro/metal; pergolado; piscina integrada opcional com cuba vazada, não cenário.

**Componentes anexados e ornamentos:** Pérgola, escada flutuante, brises orientáveis, painéis solares, floreira integrada, marquise, lareira, guarda-corpo, claraboia, deck, garagem com portão articulado. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Concreto branco #e2ded5, travertino #bea78c, madeira #8b6546, metal grafite #363c41; mármore, ripado, microcimento e vidro fumê; manchas de chuva sob pingadeiras. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Hall, estar de pé-direito duplo, suítes, circulação para pátio, garagem e terraço; opção de planta aberta/compartimentada; paredes internas e escada com abertura de laje.

**Geração e dependências:** Assembly de alas e reserva de pátio; vidro de canto sem pilar falso; limitar balanço por volume de apoio; escada chega a laje; recuos não cruzam pergolado. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Villa térrea U e três níveis com balanço máximo; testar vidro de canto, recortes da piscina e conexões; exportar sem lote. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A02 · Chalé de montanha

**Variantes/presets:** Alpino de madeira; A-frame; refúgio de pedra; chalé escandinavo.

**Geometria editável (faixa e padrão):** Largura 6–14 m (8); profundidade 6–18 (10); pisos 1–3 (2); inclinação 30–65° (50); beiral 0,3–1,5 m (0,7); altura embasamento 0–2 (0,4); varanda 0–3 (1,4); mansardas 0–4 (1); chaminé 0,5–2,5 (1,2); neve 0–100% (0).

**Arquitetura e opções discretas:** Telhado duas águas/A-frame/quebrado; cumeeira axial/transversal; janelas triangulares/arqueadas/panorâmicas; porta madeira/vidro; varanda frontal/lateral; chaminé pedra/metal/tijolo; neve e venezianas opcionais.

**Componentes anexados e ornamentos:** Vigas aparentes, mãos francesas, sacada alpina, calhas, cortadores de neve, lanternas, lenheira fixada, jardineiras, escada externa, claraboia, respiro de telhado. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Pinho #bd9464, pedra #77736a, telha #5d4b43, neve #e9edf1; casca, tábuas envelhecidas, ardósia e gelo; desgaste em beirais. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Sala com lareira, mezanino, dormitório sob telhado, escada compacta e acesso a varanda; opção de piso elevado.

**Geração e dependências:** Gerar frontão inclinado e recortar janela triangular; preservar altura útil visual do mezanino; neve segue inclinação, não cobre vidro/porta; vigas apoiadas. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar inclinação mínima/máxima e A-frame com mezanino, mansarda e neve; sem vigas atravessando a janela. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A03 · Casa japonesa

**Variantes/presets:** Machiya urbana; minka rural; casa de pátio contemporânea.

**Geometria editável (faixa e padrão):** Largura 5–15 m (7,2); profundidade 6–24 (12,6); módulo 0,9–1,8 (0,9); pisos 1–2 (1); altura 2,3–3,5 (2,7); inclinação 20–50° (32); beiral 0,4–1,8 m (0,9); engawa 0,6–2 (1,2); pátio 0–35% (15%); painéis 2–12 por fachada (6).

**Arquitetura e opções discretas:** Irimoya/duas águas/uma água; portas shoji/fusuma/madeira; janelas treliça/quadriculadas; cobertura kawara/colmo; engawa contínuo/parcial; entrada genkan; painéis deslizantes; tokonoma opcional.

**Componentes anexados e ornamentos:** Ripas, grades koshi, lanternas de papel, calhas correntes, alpendre, lanternim, vigas e encaixes visuais, soleiras, treliças de bambu, banco fixo. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Cedro #ae8058, reboco #e8dfca, telhas #4b555a, papel #f2e6cb; textura tatami, washi translúcido, bambu; madeira escurecida por umidade. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Genkan rebaixado, salas tatami modulares, divisórias móveis, corredor lateral, pátio de luz; apenas vegetação fixada opcional.

**Geração e dependências:** Grade modular alinha pilares, portas e painéis; shoji desliza sem cruzar pilar; engawa encontra piso; sobreposição de telhas sob cumeeira. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar planta estreita e pátio, porta aberta/fechada, telhado irimoya e módulo 1,8 m; não copiar monumento específico. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A04 · Casa medieval

**Variantes/presets:** Enxaimel urbano; casa de aldeia; comerciante medieval; sobrado em balanço.

**Geometria editável (faixa e padrão):** Largura 4–12 m (6); profundidade 5–16 (8); pisos 1–3 (2); altura 2,3–3,4 (2,7); balanço por piso 0–0,7 (0,25); telhado 30–60° (45); vigas 2–8 por face (4); assimetria 0–0,2 (0,07); beiral 0,2–1 (0,5); mansardas 0–3 (1).

**Arquitetura e opções discretas:** Enxaimel X/K/vertical; telhado gable/quebrado; porta arqueada/retangular/dupla; janelas chumbo/losango/veneziana; loja térrea opcional; chaminé reta/torta suave; base pedra/tijolo; reboco entre vigas.

**Componentes anexados e ornamentos:** Cintas, rebites, dobradiças, peitoris, sacada de madeira, beiral esculpido, letreiro em suporte, lanternas, goteiras, cornija, escada externa, toldo de loja. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Madeira escura #563e2c, cal #e0c89e, pedra #8d8576, telha #97533b; padrões de rachadura, fibras e ferrugem; paletas borgonha/verde/ocre. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Térreo de oficina ou residência, escada junto à parede, lajes, compartimentos superiores; porta articulada e divisórias.

**Geração e dependências:** Fachada em painéis reservados, vigas não atravessam vidro; balanço com mísulas; deformação comum suave; recortes antes da decoração. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar três pisos, balanço 0,7, fachadas estreitas e mansardas; nenhuma viga invade vãos. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A05 · Vila mediterrânea

**Variantes/presets:** Hacienda com pátio; villa costeira; casa branca em terraços; palacete com arcadas.

**Geometria editável (faixa e padrão):** Largura 8–25 m (15); profundidade 8–30 (18); alas 1–4 (3); pisos 1–3 (2); pátio 10–45% (25%); arcadas 2–10 (5); largura arco 1,2–3 (1,8); inclinação 10–35° (22); terraço 0–4 (2); escada externa 0–2 (1).

**Arquitetura e opções discretas:** Planta L/U/quadrangular; telha colonial/plano; arcada redonda/ferradura; venezianas lisas/trançadas; balcão de ferro/madeira; porta dupla/portão; cúpula pequena; pátio coberto ou aberto.

**Componentes anexados e ornamentos:** Pórtico, colunas, azulejos, fontes murais integradas, pérgola, pergolado de vinha, floreiras, nichos, toldos, lampiões, venezianas e chaminés. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Cal #f1e6d2, telha #b95b3f, azul #38698d, pedra #c8a779; terracota, mosaico, estuque irregular, ferro oxidado; salitre sutil. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Galeria ao redor do pátio, salão, alas privadas, escadas e terraços; portas voltadas para circulação interna.

**Geração e dependências:** Layout fecha alas sem bloquear pátio; arcadas recortadas com pilares entre vãos; conexão de telhas em rincões; escada não invade arcada. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar quatro alas e pátio pequeno, 10 arcos, telhas em encontros; pátio permanece vazio e acessível. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A06 · Casa contêiner

**Variantes/presets:** Contêiner individual; dois módulos paralelos; empilhado cruzado; residência com pátio.

**Geometria editável (faixa e padrão):** Comprimento 6–12 m (12); largura 2,4–3,2 (2,44); altura 2,6–3,2 (2,9); módulos 1–8 (3); pisos 1–3 (2); deslocamento 0–3 m (0,6); rotação 0/90° (0); profundidade deck 0–4 (1,5); corrugação 0,02–0,08 (0,04); recorte lateral 0–70% (35%).

**Arquitetura e opções discretas:** Planta linear/L/U/cruz; portas de carga duplas/deslizantes/pivotantes; janela industrial/panorâmica; telhado plano/solar/verde; revestimento corrugado liso; conectores laterais/extremidade; pilhas com suportes.

**Componentes anexados e ornamentos:** Cantoneiras ISO estilizadas, perfis de reforço nos recortes, travessas, suportes, escada metálica, grades, marquise, dutos, unidades de ar, painéis solares, plataforma. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Aço pintado #526c73, ferrugem #9d593c, compensado #b89163, cinza #b7bdc0; chapa corrugada, riscos, adesivos fictícios; metalness por área. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Módulos ocos com paredes internas, passagens entre células, cozinha/estar e escada; remover divisórias apenas em faces conectadas.

**Geração e dependências:** Grade de módulos e grafo; recortar corrugação no vão, manter canto e moldura; limites de balanço visual; suportes nas extremidades. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar oito módulos e cruz de 90°, duas portas articuladas, corredor contínuo; sem malhas sobrepostas nas faces ligadas. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

