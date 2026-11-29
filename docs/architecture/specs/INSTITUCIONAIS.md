# Especificações detalhadas · Institucionais

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../CONVENCIONAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## A13 · Hospital

**Variantes/presets:** Clínica; hospital de bloco; pavilhões conectados; hospital contemporâneo.

**Geometria editável (faixa e padrão):** Frente 15–60 m (32); profundidade 12–50 (24); pisos 2–12 (5); alas 1–4 (2); módulo quarto 3–6 (4); pé-direito 3–4,5 (3,5); corredor 1,8–3,5 (2,4); marquise 1–6 (3); pátio 0–25% (10%); passarelas 0–3 (1).

**Arquitetura e opções discretas:** Fachada modular/vidro/painel; entrada principal e serviço; marquise; alas com núcleo; cobertura técnica; rampa visual; janelas maxim-ar/retangulares; sinalização fictícia.

**Componentes anexados e ornamentos:** Brises, grelhas HVAC, placas genéricas, portas automáticas, corrimãos, escadas externas, dutos de cobertura, doca e floreiras integradas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Branco #e1e5e1, verde #789b92, vidro #87adbd, concreto #b0b6b8; revestimento cerâmico, metal e vidro fosco. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Lobby, corredores, salas/quartos genéricos, núcleos e apoio; sem equipamentos clínicos funcionais ou alegação de conformidade hospitalar.

**Geração e dependências:** Layout conecta alas e entrada, separa acesso de serviço visual; reservar aberturas de passarela; módulos de fachada repetíveis. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar quatro alas, 12 níveis e passarela; corredores conectados e fachada sem sobreposição. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A14 · Escola e universidade

**Variantes/presets:** Escola térrea; bloco de salas; faculdade em pátio; biblioteca de campus integrada.

**Geometria editável (faixa e padrão):** Frente 12–50 m (24); profundidade 10–40 (20); pisos 1–5 (2); salas por ala 2–14 (6); módulo sala 4–9 (6); alas 1–4 (2); corredor 1,8–4 (2,5); pátio 0–35% (20%); altura 2,8–4,5 (3,4); marquise 0–3 (1,5).

**Arquitetura e opções discretas:** Pátio central/galeria/barra; cobertura gable/plana/shed; janelas largas/brises; porta dupla; entrada com pórtico; escada e rampa; quadra coberta integrada opcional.

**Componentes anexados e ornamentos:** Relógio, quadro mural, sinalização de sala, bancos fixos, beiral, guarda-corpos, bebedouro decorativo, brises e calhas; sem mobiliário solto obrigatório. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Tijolo #aa7058, creme #e3d7b9, azul #487a9d, metal #707c83; madeira, concreto, linóleo e vidro; temas contemporâneo/tradicional. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salas genéricas, corredor contínuo, escada, biblioteca compacta e pátio acessível.

**Geração e dependências:** Grade salas, reserva corredor, pátio e escadas; repetição de janelas alinhada com salas; galeria apoiada. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 14 salas por ala e cinco níveis; acesso às salas, pátio livre e janelas sem pilares. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A15 · Corpo de bombeiros

**Variantes/presets:** Quartel compacto; estação urbana; pavilhão com torre de treino visual.

**Geometria editável (faixa e padrão):** Frente 12–36 m (22); profundidade 10–25 (16); baias 2–6 (3); largura baia 3,5–5 (4,2); altura baia 3,8–6 (4,8); pisos 1–3 (2); torre 0–16 m (8); beiral 0–2 (0,8); portão aberto 0–100% (0%); largura ala 4–12 (7).

**Arquitetura e opções discretas:** Portão seccional/enrolável/duplo; fachada tijolo/metal; torre quadrada/cilíndrica/ausente; marquise; entrada lateral; janelas industriais; cobertura plana/gable.

**Componentes anexados e ornamentos:** Portões com trilhos, grelha, sirene decorativa, placa fictícia, escada de torre, calhas, luminárias, ventilação e bancada fixa opcional. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Tijolo vermelho #a44f3c, metal #555b62, creme #ded8c7, sinalização #c03932; concreto, chapa e vidro; desgaste em rodapés. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Baias vazias e conectadas, ala administrativa, circulação e escada; sem viaturas, equipamentos soltos ou procedimentos reais.

**Geração e dependências:** Reservar envelope de portão aberto, pilares entre baias; torre apoiada; separar acesso pedestre e vãos largos. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 2/6 baias, portão aberto/fechado e torre; sem cruzar trilhos ou pilares. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A16 · Delegacia

**Variantes/presets:** Posto local; edifício municipal; unidade histórica; módulo administrativo.

**Geometria editável (faixa e padrão):** Frente 8–28 m (16); profundidade 8–24 (14); pisos 1–4 (2); alas 1–3 (1); altura 2,7–4 (3,2); janelas por face 2–10 (5); marquise 0–2,5 (1); pátio 0–25% (0); escada externa 0–2 (0); altura platibanda 0,3–1 (0,5).

**Arquitetura e opções discretas:** Fachada clássica/modernista; porta dupla/vidro; pórtico, rampa, entrada de serviço genérica; janelas gradeadas ou simples; cobertura plana/gable; placa fictícia.

**Componentes anexados e ornamentos:** Brises, grades decorativas, placa de identificação fictícia, antena visual, luminárias, corrimão, portão e floreiras fixas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Concreto #b9bcb9, azul #3d5976, pedra #9b9789, madeira #8a6145; pintura lavável, metal escovado, vidro fosco. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Recepção e salas administrativas genéricas, corredor e escada; não modelar instalações sensíveis reais nem sistemas de segurança funcionais.

**Geração e dependências:** Reservar entradas e corredores, alinhar janelas à modulação; grade decorativa não ocupa passagem. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar quatro pisos, rampa e fachada clássica; circulação e exportação sem cenário. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A17 · Museu e biblioteca

**Variantes/presets:** Museu clássico; galeria moderna; biblioteca de pavilhão; museu de casca curva.

**Geometria editável (faixa e padrão):** Largura 8–35 m (20); profundidade 10–40 (26); pisos 1–4 (2); altura salão 4–12 (6); galerias 1–8 (4); pilares 2–12 (6); claraboia 0–50% (20%); largura escada 1,5–5 (2,4); vão 8–30 (16); mezanino 0–45% (25%).

**Arquitetura e opções discretas:** Pórtico clássico/volume caixa/casca; fachada pedra/vidro; claraboia linear/quadriculada; porta dupla; escada monumental; mezanino; cobertura shed/plana/cúpula.

**Componentes anexados e ornamentos:** Colunas, cornijas, nichos, luminárias, letreiro, guarda-corpo, estantes fixas opcionais, pedestais integrados, brises e painéis acústicos. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Calcário #d3c4a5, mármore #dedbd4, madeira #967754, bronze #8b7354; vidro fosco, concreto e cerâmica; pátina leve. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Átrio, galerias vazias, salas conectadas, biblioteca com estantes fixas, circulação vertical; exposições e mobiliário avulso fora do asset.

**Geração e dependências:** Layout galerias/átrio, pilar fora de corredor, claraboia recorta cobertura; mezanino com guarda-corpo. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar pórtico e claraboia máxima, mezanino e escada; acesso ao salão e luz geométrica. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A18 · Prefeitura

**Variantes/presets:** Prefeitura clássica; paço moderno; edifício cívico com torre.

**Geometria editável (faixa e padrão):** Frente 12–40 m (24); profundidade 10–35 (20); pisos 1–5 (3); eixo 1–3 alas (3); colunas 2–10 (6); altura torre 0–18 (9); escadaria 0–2,4 (0,9); largura entrada 2–6 (3); largura balcão 0–4 (2); frontão 10–40° (22).

**Arquitetura e opções discretas:** Simétrico/assimétrico moderno; pórtico dórico/jônico/simplificado; torre relógio opcional; cobertura plana/hip/gable; porta dupla; janelas arqueadas/retangulares; balcão central.

**Componentes anexados e ornamentos:** Brasão fictício, relógio, bandeiras genéricas opcionais, balaústres, cornijas, pilastras, lampiões, corrimãos e rampa; sem praça. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Pedra #c7b99c, reboco #e7ddca, bronze #7d684f, telha #76544a; granito, vidro e madeira; envelhecimento em cornija. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Hall, salão cívico, corredores, salas e escada; torre interna simplificada quando habilitada.

**Geração e dependências:** Eixo central reserva entrada e escada, colunas não interceptam porta, torre tem volume de apoio; rampa conectada visualmente. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar torre alta e pórtico dez colunas, entrada e pisos; nenhum adorno flutuante. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

