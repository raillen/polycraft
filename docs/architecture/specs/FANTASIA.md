# Especificações detalhadas · Fantasia

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../EXPERIMENTAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## F01 · Casa de conto de fadas

**Variantes/presets:** Cottage cozy; casa torta suave; telhado exagerado; casa de bruxa.

**Geometria editável (faixa e padrão):** Largura 4–12 m (7); profundidade 5–14 (9); pisos 1–3 (2); altura 2,4–3,4 (2,7); telhado 30–65° (48); beiral 0,3–1,5 (0,8); bend ±0,25 m (0,08); torção ±6° (0); mansardas 0–3 (1); chaminé altura 0,8–3 (1,6).

**Arquitetura e opções discretas:** Telhado gable/curvo/sino; porta circular/arqueada/folha/rúnica; janela oval/rosácea/ogival; ferragens, vitrais; chaminé reta/curva/espiral; toldo; varanda; anexo pequeno; temas bruxa/floresta/inverno.

**Componentes anexados e ornamentos:** Vigas sinuosas, telhas irregulares, rebites, peitoris, raízes presas à fundação, lanternas de galho/cristal, letreiros fixos, floreiras, chaminé, escada e mansarda. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Reboco #e1c6a4, telha #9d4f42, madeira #795137, musgo #718d4f; pátina localizada, madeira envelhecida, vidro colorido e cobre; paleta violeta opcional. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Interior oco, lareira fixa, mezanino, escada e quartos opcionais; anexo tem portal real; porta articulada.

**Geração e dependências:** Reusar A04 e componentes O04, aplicar deformação comum suave após recortes; reserva de mansardas e chaminés; sem telhas cruzando vãos. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar três pisos, bend limite, telhado curvo e porta aberta; conferir junções e telhas em LOD. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F02 · Casa de colina circular

**Variantes/presets:** Toca circular; casa de colina; residência de pátio curvo; dupla toca.

**Geometria editável (faixa e padrão):** Raio 3–10 m (4); profundidade 4–14 (7); altura 2,4–4,5 (3); espessura casca 0,2–0,6 (0,3); diâmetro porta 1,4–2,4 (1,9); janelas 1–6 (3); cobertura vegetal 0–100% (70%); pátio 0–20% (0); anexos 0–2 (0); inclinação colina 0–35° (15).

**Arquitetura e opções discretas:** Portal redondo/oval; janela circular/oval/losango; fachada pedra/reboco/madeira; cobertura grama ou terra; chaminé baixa; claraboia; entrada em arco; anexo conectado; banco fixo.

**Componentes anexados e ornamentos:** Molduras radiais, dobradiças, maçaneta central/lateral, tijolos de arco, raízes, floreiras, lanternas, degraus, toldo e duto de ventilação visual. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Madeira verde #526e42, pedra #a49b82, terra #9c7b57, relva #7e9957; fibras, pedra irregular e musgo; vidro âmbar. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Câmara oca, corredores, quartos pequenos e pátio; portal articulado; berma opcional removível, nunca terreno completo.

**Geração e dependências:** Reusar O02 shell e O04 recortes; volume de colina local não preenche interior; portal e anexos no grafo de acesso. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar raio mínimo, dupla toca, cobertura total; piso e vãos livres sem colina atravessando vidro. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F03 · Palácio élfico

**Variantes/presets:** Palácio florestal; cristalino; pavilhão de arcos; residência elevada.

**Geometria editável (faixa e padrão):** Largura 12–40 m (22); altura 8–30 (16); torres 1–6 (3); níveis 1–5 (3); arcos por ala 2–10 (5); curvatura pilares 0–0,5 m (0,15); largura ponte 0,9–2,5 (1,5); vãos 3–12 (6); cúpulas 0–3 (1); emissão 0–1 (0,15).

**Arquitetura e opções discretas:** Ogivas folha/arco lanceta; torres cônicas/cúpulas; cobertura folha/metal/vidro; janelas vitral/filigrana; passarelas curvas; pilares ramificados; terraços; ornamento dourado ou prata; tema floresta/cristal.

**Componentes anexados e ornamentos:** Filigranas, nervuras, raízes de apoio, frisos, cristais encaixados, lanternas, grades de folhas, escadas helicoidais, pontes, claraboias e fontes murais fixas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Marfim #e4ddc4, verde #527a68, ouro #bfa264, azul #81b8c6; madeira fina, pedra polida, vidro colorido e metal; emissivo discreto. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salões, galerias, torres e passarelas conectadas; escada ou núcleo visual; varandas acessíveis por portas.

**Geração e dependências:** Loft pilares e arcos com espessura, grafo de plataformas, sockets no topo dos apoios; reservar passagem; ornamentos instanciáveis. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar seis torres e pontes, curvatura máxima; nenhum arco flutuante, todos os pisos conectados. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F04 · Fortaleza anã subterrânea

**Variantes/presets:** Fortaleza de montanha; mina estilizada; salão subterrâneo; complexo escavado.

**Geometria editável (faixa e padrão):** Salas 2–12 (5); largura sala 4–15 m (8); altura 3–10 (5); corredor 1,5–4 (2,5); níveis 1–4 (2); pilares por salão 2–12 (6); espessura rocha 0,4–2 (0,8); largura portal 2–7 (4); escada desnível 0–4 (1,5); ornamentação 0–100% (45%).

**Arquitetura e opções discretas:** Portão quadrado/hexagonal/arqueado; pilares prismáticos; corredor reto/curvo; abóbada/tesoura; parede rocha/bruto/bloco; salão central; ponte interna; escadaria; runas; seção de rocha removível.

**Componentes anexados e ornamentos:** Portas maciças, ferragens, pilares esculpidos, luminárias, cristais presos, grades, vigas, relevos originais, corrimãos e escadarias. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Granito #77736e, basalto #454a50, cobre #ac784e, ouro #c1a05c; rocha estratificada, metal e fuligem, emissivo âmbar. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Grafo de salas e corredores, lajes e escadas; rocha externa separada para visualização por corte; sem túneis soltos de cenário.

**Geração e dependências:** Layout primeiro, casca rochosa externa depois; paredes voltadas para dentro, corredor unido sem tampas nas conexões; suporte visual. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 12 salas e quatro níveis; todas alcançáveis, corte interno revela faces corretas; sem blocos dentro de corredor. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F05 · Castelo flutuante

**Variantes/presets:** Torre aérea; castelo sobre rocha; cidadela em plataformas; ilha arquitetônica mínima.

**Geometria editável (faixa e padrão):** Raio suporte 4–20 m (9); altura rocha 3–14 (6); torres 1–6 (3); níveis 1–5 (3); largura muralha 0,4–1,5 (0,8); plataformas 1–3 (1); ponte largura 0,9–2,8 (1,5); distância módulos 2–10 (4); altura pináculo 1–8 (3); flutuação visual 0–100% (100%).

**Arquitetura e opções discretas:** Suporte rochoso invertido/cristal/plataforma; castelo compacto ou pátio; torres quadradas/circulares; cobertura cone/ameia; pontes suspensas/arcadas; portal elevado; opção sem rocha para kit.

**Componentes anexados e ornamentos:** Muralhas, torres, contrafortes, pontes, correntes decorativas, cristais de sustentação fictícia, escadas, bandeiras genéricas e lanternas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Rocha #79717e, calcário #c6bca7, telha #5f5b91, cristal #8cd9e0; estrias, erosão, metal e emissivo. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salões, pátio interno, escadas, torres e passagens; suporte rocha não ocupa interior; flutuação é estilo fictício.

**Geração e dependências:** Assembly do castelo X01 e suporte local; grafo liga plataformas; tag intentionalFloating; não gerar paisagem/céu ou cidade. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar seis torres, três plataformas e exportação sem rocha; todas apoiadas no suporte visual e conectadas. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F06 · Academia arcana

**Variantes/presets:** Academia em pátio; biblioteca arcana; escola de torres; observatório conectado.

**Geometria editável (faixa e padrão):** Alas 2–6 (3); largura ala 5–14 m (9); níveis 1–5 (3); altura 3–5 (3,6); torres 0–4 (2); cúpulas 0–4 (1); pátio 10–40% (25%); galerias 2–10 vãos (5); passarela largura 1–2,5 (1,5); densidade runas 0–100% (25%).

**Arquitetura e opções discretas:** Planta U/anel/estrela; arcos ogivais/românicos; cúpula/torre; portas rúnicas/duplas; vitrais; passarela elevada; cobertura gable/curva; biblioteca integrada; tema astral/elemental.

**Componentes anexados e ornamentos:** Estantes fixas, brasões originais, lanternas, pináculos, anéis, escadas, guarda-corpos, relógio astral, claraboias e bancos de parede. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Pedra #a39aae, telha #51587b, madeira #80624c, ouro #c7a764; vitral, cristal emissivo, mármore e pátina. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salas, biblioteca, corredores, torres conectadas e pátio; interiores opcionais por ala; mobiliário solto separado.

**Geração e dependências:** Layout de alas antes de torre, conectar por portas e passarelas, reservar pátio e circulação; instanciar arcos. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar seis alas e quatro torres, pátio mínimo; nenhum corredor termina em parede sem saída. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F07 · Templo de cristal

**Variantes/presets:** Templo monolítico; salão cristalino; gruta de cristal; santuário facetado.

**Geometria editável (faixa e padrão):** Raio núcleo 3–12 m (6); altura 4–18 (9); cristais 4–24 (12); raio cristal 0,25–2 (0,7); altura cristal 0,5–8 (2,5); inclinação ±15° (5); facetas 4–10 (6); abertura portal 1,2–4 (2); emissão 0–1 (0,4); níveis 1–3 (1).

**Arquitetura e opções discretas:** Cristal quartzo/prisma/cluster; disposição radial/assimétrica; portal facetado/ogival; cúpula prismática; vitral; altar fixo; escada; cristal opaco/translúcido aproximado; paletas ametista/citrino/gelo.

**Componentes anexados e ornamentos:** Cristais ancorados, anéis metálicos, frisos, pilares, lanternas facetadas, grades, altar, nervuras e claraboias. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Ametista #9277b8, gelo #84c9e1, citrino #dab25e, pedra #777180; cristal com normal facetada, refração aproximada, emissivo, metal; evitar dupla transparência. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleo livre, salão, altar e acesso; passarela opcional; cristais fora da faixa central.

**Geração e dependências:** Gerar volumes convexos com base apoiada; reservar portal e corredores, usar envelopes de cristais; materiais por face, não ruído de geometria excessivo. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 24 cristais e raio mínimo, emissão desligada/máxima; caminho central livre e exportação sem material customizado obrigatório. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F08 · Taverna fantástica

**Variantes/presets:** Taverna medieval; estalagem florestal; taverna portuária; salão com varanda.

**Geometria editável (faixa e padrão):** Largura 6–18 m (10); profundidade 6–22 (12); pisos 1–3 (2); altura térreo 3–5 (3,6); telhado 25–55° (40); varanda 0–3 (1,5); janelas por face 1–8 (4); chaminés 0–2 (1); letreiro 0,5–2 (1); anexo 0–30% (10%).

**Arquitetura e opções discretas:** Enxaimel/pedra/madeira; porta dupla ou arqueada; janela losangular/vitral; varanda; cobertura curva/gable; letreiro editável; lareira, cozinha, balcão; quartos de estalagem; tema floresta/porto/bruxaria.

**Componentes anexados e ornamentos:** Letreiro suspenso, ferragens, lanternas, vigas, balcão fixo, lareira, chaminé, floreiras, sacada, toldo, janela saliente e bancos fixos. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Madeira #775033, reboco #d9ba91, pedra #827a6b, vidro âmbar #d7a352; telha, metal envelhecido, fuligem e umidade. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salão, balcão, cozinha e quartos; escada e lajes com passagem; mesas e barris soltos como props separados.

**Geração e dependências:** Reusar A04/A07, modular salão e quartos; reservar portas, chaminé alinhada à lareira; varanda apoiada. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar três pisos, salão aberto e anexo; letreiro não cruza vãos, corredores livres. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F09 · Mercado de caravanas

**Variantes/presets:** Banca coberta individual; galeria de mercado; pavilhão de oásis; entreposto.

**Geometria editável (faixa e padrão):** Baias 1–12 (4); largura baia 2–4 m (3); profundidade 2–6 (3,5); altura 2,5–5 (3,2); corredor 1,5–4 (2,4); cobertura 0,3–2 (0,8); curvatura tecido 0–0,6 (0,2); pilares 2–12 (6); níveis 1–2 (1); letreiros 0–12 (4).

**Arquitetura e opções discretas:** Módulo individual ou galeria fixa; toldo tecido/folha/madeira; abertura frontal; balcão fixo; portão de fechamento; cobertura gable/arco/tenda; tema deserto/medieval/mágico.

**Componentes anexados e ornamentos:** Toldos, postes, cordas, travessas, balcões, prateleiras fixas, letreiros genéricos, lanternas e portas de depósito; mercadorias e tendas soltas fora do gerador. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Tecido #c88d62/#527b81, madeira #9b774e, pedra #bcaa8d, metal #696565; trama, costuras e desgaste de borda. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Baias com área de vendedor, corredor contínuo da galeria, depósito opcional; sem feira inteira ou terreno.

**Geração e dependências:** Assembly de baias conectadas, reserva corredor antes de balcões, tecido com borda suportada; exportar kit por módulo. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 12 baias e toldos extremos; balcões apoiados e corredor livre. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## F10 · Observatório celeste mágico

**Variantes/presets:** Torre astral; cúpula observatório; esfera armilar; pavilhão celeste.

**Geometria editável (faixa e padrão):** Altura 6–25 m (12); raio 2–8 (4); níveis 1–5 (3); anéis 1–6 (3); raio anel 1–5 (2,5); abertura cúpula 0–90° (25); inclinação anéis ±45° (15); coroa 1–5 m (2); janelas 1–8 por piso (4); emissão 0–1 (0,2).

**Arquitetura e opções discretas:** Cúpula hemisférica/facetada; esfera armilar ou telescópio ornamental; anéis móveis como pose; porta ogival; janelas vitral; varanda circular; escada interna; mapa celeste original.

**Componentes anexados e ornamentos:** Anéis com suportes, engrenagens visuais, estrelas gravadas, telescópio estilizado, corrimãos, lanternas, brasão astral, pivôs, vitrais e escada. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Latão #bb9956, pedra #a5a0ae, vidro azul #527baf, telha #4c4c73; metal patinado, emissivo estrelas, mosaico. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salas de observação, lajes e escada; cúpula aberta sem cruzar estrutura; equipamento decorativo sem função científica.

**Geração e dependências:** Revolution da torre e Sweep de anéis; calcular envelopes de rotação; separar pivôs; reservar fenda da cúpula e acesso. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar seis anéis, cúpula aberta, rotação limite; nenhum anel atravessa a torre; GLB com pose estática. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

