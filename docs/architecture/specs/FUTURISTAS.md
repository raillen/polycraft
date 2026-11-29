# Especificações detalhadas · Futuristas e ficção científica

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../EXPERIMENTAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## S01 · Casa cápsula modular

**Variantes/presets:** Cápsula individual; pilha modular; colônia conectada; pod panorâmico.

**Geometria editável (faixa e padrão):** Comprimento 3–10 m (6); largura 2,5–5 (3,5); altura 2,5–4 (3); módulos 1–16 (4); níveis 1–4 (2); chanfro/raio 0,15–1 (0,5); recuo 0–2 (0,4); diâmetro conector 1–2,2 (1,4); parede 0,12–0,4 (0,2); janela 15–60% (35%).

**Arquitetura e opções discretas:** Cápsula arredondada/oval/prismática; janela panorâmica/escotilha; porta deslizante/dupla; conector axial/lateral/vertical; suporte pernas/plataforma; acabamento metal/cerâmica; deck e painel solar opcionais.

**Componentes anexados e ornamentos:** Anéis de vedação, juntas, dobradiças, painéis técnicos, aletas, luz de status, escada, guarda-corpo, grelhas, dutos, brises e painéis solares. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal branco #dbe0e0, grafite #414b54, azul #5b98b3, laranja #d18747; chapa pintada, cerâmica, polímero e vidro; riscos e juntas. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Cápsulas ocas, passagem entre módulos, piso e núcleo vertical; divisão interna por módulo; escotilha em pose.

**Geração e dependências:** Assembly de casca e grafo de sockets; desativar parede só na face ligada, testar envelopes de pilhas e recuos; instanciar peças. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 16 módulos, 4 níveis e cápsula única; conectores coincidentes, vãos livres e exportação individual/assembly. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S02 · Casa futurista paramétrica

**Variantes/presets:** Villa paramétrica; pod branco; casa solar; residência de casca dupla.

**Geometria editável (faixa e padrão):** Comprimento 6–25 m (13); largura 5–18 (9); altura 3–10 (5); níveis 1–3 (2); curvatura 0–0,8 (0,35); assimetria 0–0,2 (0,08); parede 0,15–0,5 (0,24); abertura vidro 20–75% (45%); beiral 0–3 (1); deck 0–4 (1,6).

**Arquitetura e opções discretas:** Loft elíptico/onda/assimetria suave; fachada vidro em fita/panorâmica; porta deslizante; claraboia; brise paramétrico; cobertura solar/cerâmica; sacada integrada; casca dupla opcional.

**Componentes anexados e ornamentos:** Nervuras internas, caixilhos curvos, brises, luzes lineares, painéis solares, escadas, garde-corps, grelhas, junta de borda e floreira integrada. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Cerâmica #e1e2db, concreto #bebfbc, vidro #87b6c9, metal #64727c; microcimento, metal escovado, materiais solares e pátina sutil. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Pisos e divisórias curvas, acesso ao deck e escada; interior não ocupado pela casca; fachada de vidro removível para inspeção.

**Geração e dependências:** Shell espesso por Loft com recorte real; controlar curvatura e costuras; reservar lajes, acesso e vidro; não aplicar bend exagerado. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar curvatura máxima, três pisos e vidro amplo; bordas fechadas, normais e conexão do deck. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S03 · Habitat lunar

**Variantes/presets:** Habitat de regolito; domo inflável; módulos enterrados; laboratório lunar.

**Geometria editável (faixa e padrão):** Módulos 1–12 (4); diâmetro 3–10 m (5); comprimento 4–14 (8); espessura visual 0,2–0,9 (0,4); cobertura regolito 0–80% (25%); airlocks 1–3 (1); túnel diâmetro 1,2–2,8 (1,8); solar 0–8 painéis (4); pernas altura 0–1,8 (0,6); domo raio 2–7 (4).

**Arquitetura e opções discretas:** Cilindro/domo/inflável; camada regolito removível; airlock fictício com duas portas visuais; conexão lateral/axial; escotilha circular; painéis solares articulados em pose; antena decorativa; pernas ou berma.

**Componentes anexados e ornamentos:** Costelas de tecido técnico, anéis, painéis, válvulas fictícias, luzes, escadas, suportes, radiadores visuais, dutos e conectores. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Regolito #99968c, tecido #d5d6d0, metal #8e969f, laranja #cb8f50; grão lunar, costuras, alumínio, solar e vidro escuro. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Módulos com piso, corredores e antecâmara visual; laboratório e alojamento genéricos; sem simulação de pressão ou suporte de vida.

**Geração e dependências:** Grafo S01 e Shell; camada de regolito local não invade interior; apoio e conectores alinhados; peças móveis com pivô. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 12 módulos e cobertura máxima; corredor contínuo, suporte visual, painel solar sem atravessar módulo. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S04 · Base marciana

**Variantes/presets:** Base marciana impressa; módulos cerâmicos; laboratório; habitat com estufa.

**Geometria editável (faixa e padrão):** Módulos 1–10 (4); diâmetro 4–15 m (7); altura 3–8 (4,5); espessura casca 0,2–0,9 (0,45); passo de estrato 0,03–0,2 (0,08); corredor 1,2–3 (1,8); estufa 0–2 (1); raio cúpula 2–6 (3); solar 0–12 (6); berma 0–60% (15%).

**Arquitetura e opções discretas:** Casca impressa/cúpula/cápsula; estratos em textura ou macrogeometria; airlock fictício; janela estreita/oval; estufa envidraçada; túnel axial/lateral; proteção solar; pernas ou fundação.

**Componentes anexados e ornamentos:** Nervuras, juntas de impressão, anéis de portas, painéis técnicos, grelhas, luzes de status, escada, antena, suportes, radiadores visuais e solar. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Regolito vermelho #ad6e4e, cerâmica #c18e70, metal #89929a, vidro #a1c3bb; estratos, pó e abrasão, solar; materiais originais. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salas e módulos conectados, estufa com bancadas fixas opcionais, piso interno; sem cultivos livres ou terreno marciano.

**Geração e dependências:** Shell com estratos preservando UV, grafo de corredores, recorte de airlock e janela antes do detalhe; berma local removível. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar dez módulos, dois domos e estratos finos; sem solo interno, junções livres, triângulos dentro do orçamento. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S05 · Biodomo geodésico

**Variantes/presets:** Estufa geodésica; biodomo individual; biosfera modular; domo de painéis opacos.

**Geometria editável (faixa e padrão):** Raio 5–50 m (12); frequência geodésica 1–5 (3); corte esfera 35–70% (50%); espessura barra 0,03–0,35 (0,12); painel espessura 0,01–0,12 (0,035); entradas 1–4 (2); painéis abertos 0–15% (3%); base altura 0–2 (0,5); opacidade 0–100% (30%); anexos 0–3 (1).

**Arquitetura e opções discretas:** Icosaedro subdividido; painéis vidro/metal/solar; anel base; porta modular com vestíbulo; claraboia/ventilação; domo único ou conector lateral; piso parcial; treliça interna opcional.

**Componentes anexados e ornamentos:** Nós e barras, molduras triangulares, juntas, anel de base, dutos e grelhas visuais, portas, escada, iluminação e suporte de painéis. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Vidro #b7d8dc, metal #9aa8b0, painel #d9dfd4, solar #394b69; vidro fosco/transparente, metal e condensação. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Área interna livre, bancadas fixas ou passarelas; entradas conectadas a piso; plantas livres ficam no compositor.

**Geração e dependências:** Subdividir icosaedro, soldar nós e recortar por plano; anel fecha corte; deduplicar arestas, reservar células de entrada sem barras atravessando; LOD por frequência. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar frequência 1/5 e raio 50, múltiplas entradas; nós coincidem, anel fechado, painéis não duplicados. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S06 · Base submarina

**Variantes/presets:** Habitat submarino; laboratório modular; posto abissal; torre de observação.

**Geometria editável (faixa e padrão):** Módulos 1–10 (4); diâmetro 3–10 m (5); comprimento 4–14 (8); altura apoio 0,5–5 (2); túnel diâmetro 1,2–3 (1,8); janelas 1–8 (4); espessura visual 0,15–0,6 (0,3); torres 0–2 (1); emissão 0–1 (0,35); corrosão 0–100% (15%).

**Arquitetura e opções discretas:** Cilindro/esfera/cápsula; conexão por túnel reto/curvo; escotilha; janela circular/panorâmica; pernas/pedestal; cúpula observação; airlock fictício; iluminação externa.

**Componentes anexados e ornamentos:** Flanges, anéis, parafusos, luzes de trabalho, antenas, dutos visuais, suportes, escada, grades, corrimãos e painéis técnicos. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal #5d7885, branco #ccd8da, amarelo #d2a244, vidro #80c4cb; corrosão localizada, borracha, metal pintado; emissivo frio. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Cápsulas ocas, passagens entre volumes, sala de observação e acesso técnico visual; sem água, fauna ou simulação de pressão.

**Geração e dependências:** Reusar S01 e Sweep de túnel; grafo de portas; evitar cruzamento de tubos; apoios no plano base; exportar sem ambiente aquático. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar dez módulos e túnel curvo, apoio máximo; portas livres, ausência de interseção e emissivo exportável. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S07 · Edifício cyberpunk

**Variantes/presets:** Torre neon; edifício misto; mercado vertical; bloco cyberpunk escalonado.

**Geometria editável (faixa e padrão):** Pisos 5–40 (15); largura 8–30 m (16); profundidade 8–35 (18); altura piso 2,7–4,2 (3,3); módulos fachada 3–14 (7); recuos 0–3 (0,8); anexos 0–8 (3); dutos 0–10 (4); letreiros 0–16 (6); emissão 0–1 (0,45).

**Arquitetura e opções discretas:** Fachada metal/concreto/vidro; placas emissivas editáveis sem marcas; janelas em fita; marquise; passarelas técnicas; painéis corrugados; escadas externas; telhado equipamento; tema neon frio/quente/industrial.

**Componentes anexados e ornamentos:** Dutos, cabos ancorados, grelhas, condensadores, letreiros, antenas, brises, escadas, balcões fixos, painéis técnicos e lâmpadas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Concreto #777980, metal #4b5362, ciano #31b8c5, magenta #b74c94; riscos, água visual, emissivo, vidro fumê e metal oxidado. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleo, andares modulares, lojas de térreo opcionais; passarelas com portas; sem rua, veículos ou névoa de cenário.

**Geração e dependências:** Tiling de pisos; reservar entrada, vãos e faixa de letreiro; cabos em sockets; emissivos limitados e LOD com mapas. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 40 pisos e letreiros máximos; fachadas legíveis de dia/noite, dutos não atravessam porta; orçamento. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S08 · Cidade sobre plataformas flutuantes

**Variantes/presets:** Plataforma habitável individual; módulo oceânico; conector de bairros; estação flutuante.

**Geometria editável (faixa e padrão):** Largura plataforma 10–60 m (20); lados 4–12 (6); espessura 0,5–3 (1,2); módulos edifício 1–8 (3); níveis 1–3 (1); conectores 1–6 (3); largura ponte 1–4 (2); altura apoio 0–3 (1); deck livre 15–50% (30%); painéis solares 0–12 (4).

**Arquitetura e opções discretas:** Plataforma hexagonal/retangular; módulos cápsula ou casas integradas; sockets de bordo; conector articulado visual; guarda-corpo; deck técnico; escada; cobertura solar; exportar módulo individual ou pequeno assembly.

**Componentes anexados e ornamentos:** Pontões visuais, juntas, anéis, passarelas, suportes, corrimãos, antenas, painéis, grelhas, luminárias e escadas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal #87999c, madeira #ac9475, concreto #bac2bf, vidro #84b6c1; corrosão, borracha, solar e emissivo. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Plataforma com circulação e módulos acessíveis; sem água, ruas, bairros ou geração de cidade; flutuação fictícia declarada.

**Geração e dependências:** Tiling de polígonos e sockets; envelopes de módulos e borda; pontes encontram níveis; limitar escopo ao kit arquitetônico. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar seis conectores e oito módulos; rota contínua, pontos de conexão exportados e ausência de peças soltas. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S09 · Estação espacial orbital

**Variantes/presets:** Estação em anel; núcleo radial; módulo orbital; estação de dois anéis.

**Geometria editável (faixa e padrão):** Raio anel 20–200 m (45); seção tubo 3–15 (6); braços 2–8 (4); módulos 4–24 (12); segmentos anel 24–128 (48); núcleo raio 4–18 (8); anéis 1–2 (1); solar 0–12 pares (4); rotação pose 0–360° (0); conector 1,5–4 (2,5).

**Arquitetura e opções discretas:** Anel contínuo/segmentado; núcleo esfera/cilindro; braços radiais; módulos cápsula; portas e escotilhas fictícias; painéis solares; antenas; anel em pose ou separado; docas genéricas.

**Componentes anexados e ornamentos:** Treliças, nervuras, juntas, flanges, portas, suportes de painéis, antenas, radiadores visuais, luzes de status e escadas internas opcionais. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal #aab5bd, cerâmica #d9dedf, grafite #4b535e, solar #364c75; chapa pintada, juntas e emissivo; sem desgaste atmosférico. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Corredores do anel e braços, núcleo e módulos ocos opcionais; grafo garante ligação; sem simulação de gravidade ou operação espacial.

**Geração e dependências:** Revolution/Sweep de seção oca, fechar costura, grafo radial, anel e solar com pivôs; exportar em escala real e kit reduzido opcional. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar dois anéis e 24 módulos, raio máximo; anel fechado, conectores coincidentes, pivôs e LOD. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## S10 · Habitação biotecnológica alienígena

**Variantes/presets:** Habitat ovo; organismo colonial; casca viva; torre biotecnológica.

**Geometria editável (faixa e padrão):** Lóbulos 1–12 (4); raio 2–7 m (3); altura 3–18 (7); espessura 0,15–0,6 (0,3); nervuras 6–32 (16); ondulação 0–0,2 (0,08); bend ±0,25 m (0); emissão 0–1 (0,45); membrana 0–80% (35%); conectores 0–8 (3).

**Arquitetura e opções discretas:** Ovo/colônia/casca lobulada; nervuras externas/internas; portas íris/oval; janelas membrana/bolha; ponte orgânica; claraboia; pulsação visual opcional; tema âmbar/turquesa/violeta.

**Componentes anexados e ornamentos:** Anéis de íris, veios, gavinhas de suporte, luzes biológicas, membranas, lanternas presas, escadas orgânicas, flanges vivos e molduras. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Turquesa #4e9994, violeta #7764a5, âmbar #c5a66f, marfim #c4d0bd; membrana, veios, microfibras, poros e emissivo; translucência aproximada. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleos com piso, portas reais, corredores e divisão modular; íris em pose, sem funcionamento biológico; partes vivas não ocupam circulação.

**Geração e dependências:** Shell/Loft de volumes ocos, grafo e reservas; limitar deformação, modular nervuras e membranas; exportar pose estática e slots. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 12 lóbulos, íris e conectores máximos, membrana transparente; caminho livre, normais, material portável. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

