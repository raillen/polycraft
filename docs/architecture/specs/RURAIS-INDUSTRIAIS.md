# Especificações detalhadas · Rurais e industriais

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../CONVENCIONAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## A19 · Celeiro

**Variantes/presets:** Celeiro americano; celeiro de pedra; madeira vertical; celeiro com silo.

**Geometria editável (faixa e padrão):** Largura 6–20 m (10); profundidade 8–28 (15); altura 3–9 (5); telhado 25–60° (40); beiral 0,3–1,3 (0,6); portão 2–6 m (3); níveis 1–2 (1); silo raio 0–3 (1,5); altura silo 3–12 (6); lanternim 0–3 (1).

**Arquitetura e opções discretas:** Telhado gable/gambrel; porta dupla/deslizante; madeira/pedra; silo cilíndrico opcional; ventilação em grelha; janelas pequenas; mezanino feno.

**Componentes anexados e ornamentos:** Travessas X, dobradiças, trilhos, lanternim, calhas, chaminé/respiro, escada fixa, tubo de silo visual, janela de feno e rampinha. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Madeira vermelha #a94c3d, madeira natural #a68255, pedra #8d8170, metal #777f83; tábuas, telha e ferrugem. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salão amplo, mezanino e divisórias de armazenamento simples; sem fardos soltos ou máquinas.

**Geração e dependências:** Corte de portão na parede, tesouras de telhado fora do vão, silo separado ou conectado; mezanino acessível. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar gambrel e silo máximo, portão aberto, mezanino; apoio e recorte sem degeneração. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A20 · Galpão logístico

**Variantes/presets:** Depósito; centro de distribuição; galpão modular; galpão com escritório frontal.

**Geometria editável (faixa e padrão):** Largura 15–70 m (32); profundidade 15–90 (45); módulo 5–12 (8); altura 5–14 (8); docas 0–16 (6); largura doca 2,5–4 (3); shed 0–8 (3); inclinação 5–30° (12); escritório 0–25% (12%); marquise 0–5 (2).

**Arquitetura e opções discretas:** Estrutura pórtico/arco/shed; chapa corrugada/painel pré-moldado; doca nivelada/recuada; portão enrolável; escritório anexo; cobertura solar/claraboia; venezianas altas.

**Componentes anexados e ornamentos:** Tesouras, pilares, docas, batentes, escadas, rampas, lanternins, grelhas, dutos, placas genéricas, calhas e portas de serviço. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal #a3aeb3, concreto #b8b7af, azul #48738b, borracha #424447; corrugação, desgaste de rodapé, ferrugem localizada. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salão livre, mezanino escritório opcional, passarela técnica; sem prateleiras soltas obrigatórias.

**Geração e dependências:** Pórticos por módulo, porta reservada em cada baia, docas alinhadas com laje, shed sem cruzar vigas; reduzir repetição por instância. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 16 docas e shed, limites 70 m; contagem de draw calls, acessos e cobertura. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A21 · Fábrica

**Variantes/presets:** Fábrica histórica de tijolo; oficina moderna; complexo modular; fábrica com sheds.

**Geometria editável (faixa e padrão):** Largura 15–60 m (28); profundidade 12–70 (36); alas 1–5 (2); pisos 1–5 (2); altura 4–12 (6); sheds 0–10 (4); chaminés 0–4 (1); altura chaminé 4–25 (12); tubos aparentes 0–8 (3); passarelas 0–3 (1).

**Arquitetura e opções discretas:** Fachada tijolo/painel; janelas industriais arqueadas/retangulares; telhado shed/plano; chaminé circular/quadrada; anexo técnico; passarelas; portas industriais.

**Componentes anexados e ornamentos:** Tubulações externas decorativas, cotovelos, flanges, chaminés, venezianas, escadas marinheiro, grelhas, letreiro, trilhos e passarela; sem processos produtivos operacionais. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Tijolo #995c49, aço #6d7376, cobre #b5794a, concreto #989995; metal oxidado, fuligem, chapa e vidro industrial. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salão, corredores e mezaninos, alas conectadas; máquinas soltas separadas; nenhum processo industrial real modelado.

**Geração e dependências:** Grafo de alas, conectar tubos a sockets visuais sem cruzar vãos, chaminés apoiadas, sheds orientados e repetidos. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar cinco alas e quatro chaminés, conexão de passarela e dutos; nenhuma tubulação atravessa janela. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A22 · Estufa agrícola

**Variantes/presets:** Estufa túnel; duas águas; estufa vitoriana; módulos conectados.

**Geometria editável (faixa e padrão):** Largura 3–20 m (8); profundidade 4–40 (16); altura 2,4–8 (4); vãos 2–20 (8); espaçamento 0,8–3 (1,6); curvatura 0–1 (0,7); ventiladores 0–8 (2); abertura painéis 0–45° (10); base 0–0,8 (0,3); módulos 1–4 (1).

**Arquitetura e opções discretas:** Arco/gable/curva segmentada; vidro/policarbonato; caixilho metal/madeira; porta dupla/deslizante; lanternim; venezianas; base de alvenaria; corredor central.

**Componentes anexados e ornamentos:** Costelas, contraventamentos, perfis, dobradiças, calhas, ventiladores decorativos, bancadas fixas, irrigação visual não funcional e luminárias. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Vidro #c8e3d8, alumínio #a6b0b4, verde #587767, pedra #b9b09b; policarbonato fosco, metal e condensação em mapa. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Interior livre ou bancadas fixas; circulação central; cultivos livres reservados ao compositor.

**Geração e dependências:** Curvas com frames consistentes, vidros segmentados, painéis de ventilação articulados em pivô, módulos conectados por vãos. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 20 vãos e quatro módulos, ventilação aberta; transparência e normais sem duplicação. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A23 · Hangar

**Variantes/presets:** Hangar em arco; hangar shed; hangar de estrutura metálica; oficina de manutenção.

**Geometria editável (faixa e padrão):** Vão 20–80 m (36); comprimento 15–90 (42); altura 6–22 (10); módulos 4–12 m (7); raio 10–50 (20); largura portão 8–55 (24); abertura 0–100% (0%); beiral 0–2 (0,5); janelas altas 0–16 (6); anexos 0–2 (1).

**Arquitetura e opções discretas:** Arco semicircular/elíptico/shed; portão deslizante/painéis dobráveis/enrolável visual; fachada corrugada/lisa; janelas altas; escritório lateral; ventilação e cobertura solar.

**Componentes anexados e ornamentos:** Treliças, vigas, guias de portão, calhas, luminárias altas, grelhas, placa genérica, escadas técnicas, suportes de equipamentos. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal #85939a, concreto #b3b4ae, cinza escuro #4d565e, laranja #c57b40; chapa, borracha e metal galvanizado. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Vão central desobstruído, escritório anexo e mezanino opcional; sem aeronaves ou equipamentos móveis.

**Geração e dependências:** Loft de arco e pórticos repetidos; recortar portão, folhas articuladas/deslizantes com envelope livre; garantir piso contínuo. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 80 m e abertura total; sem treliça cruzando portão; exportar variantes por LOD. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A24 · Fazenda e estábulo

**Variantes/presets:** Estábulo em linha; haras em U; rancho rural; casa de fazenda com ala de baias.

**Geometria editável (faixa e padrão):** Largura 8–30 m (16); profundidade 8–45 (22); baias 2–18 (8); módulo baia 2,5–4 (3); altura 2,8–6 (3,8); corredor 2–4 (3); alas 1–3 (2); inclinação 20–50° (32); beiral 0,4–2 (1); anexo 0–30% (15%).

**Arquitetura e opções discretas:** Pórtico de madeira/pedra; telhado gable/gambrel; porta de baia meia-altura/dupla/deslizante; veneziana; galeria; anexo depósito; cercas apenas conectadas ao prédio.

**Componentes anexados e ornamentos:** Divisórias de baias, comedouro fixo, trincos, grades, lanternim, calhas, cocho, escada de feno e cobertura de galeria. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Madeira #a78155, pedra #9d8f78, telha #8f5540, metal #4e5757; palha visual em textura opcional, madeira gasta. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Baias abertas/fechadas, corredor, depósito e mezanino; sem animais, pasto ou lavoura.

**Geração e dependências:** Layout de baias e corredor, portas não cruzam divisórias, cochos apoiados; telhado e pátio interno sem interseção. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 18 baias e U, portas abertas, acesso a depósito; nenhuma cerca externa autogerada. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

