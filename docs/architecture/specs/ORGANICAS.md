# Especificações detalhadas · Orgânicas e biomiméticas

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../EXPERIMENTAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## O01 · Casa-concha espiral

**Variantes/presets:** Náutilo; caracol terrestre; concha aberta; espiral em pé.

**Geometria editável (faixa e padrão):** Raio externo 3–12 m (5); voltas 0,5–1,5 (0,9); crescimento por volta 1,2–2,4× (1,65); seção elíptica 0,7–1,5× (1); espessura 0,12–0,6 m (0,24); nervuras 8–48 (24); abertura 45–120° (75); elevação 0–2 m (0,5); bend 0–0,25 m (0); torção ±6° (0).

**Arquitetura e opções discretas:** Espiral logarítmica/regular; concha fechada/com boca aberta; porta oval/ogival; janela radial/olho de boi; claraboia no ápice; borda enrolada; pedestal integrado; sacada curva; divisórias de câmaras; material interior independente.

**Componentes anexados e ornamentos:** Nervuras, pérolas decorativas presas, dobradiças, anéis de moldura, lanternas náuticas, espiral interna, degraus, balaústres, grelhas e escotilhas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Madrepérola #e6d5cd, nácar azul #84b6bd, areia #d7b58d, coral #b66a5d; estrias de crescimento, brilho iridescente aproximado, cerâmica, calcário; mapas de erosão e sal. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Câmaras ocas ao longo da espiral, piso contínuo e portal na extremidade maior; seção menor fecha sem pretender ser transitável; escada opcional.

**Geração e dependências:** Loft elíptico com frames transportados, testar distância entre voltas antes de construir; cortar aberturas em UV paramétrico; não fechar a boca com face sólida. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 0,5 e 1,5 voltas, maior crescimento e abertura; espessura positiva, raio livre entre voltas, continuidade do piso e GLB. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O02 · Casa enterrada / eco-domo

**Variantes/presets:** Eco-domo; casa em berma; residência parcialmente enterrada; Earthship estilizada.

**Geometria editável (faixa e padrão):** Largura 6–20 m (10); profundidade 6–22 (12); altura 2,5–6 (3,5); raio curvatura 3–12 (6); espessura casca 0,2–0,8 (0,35); cobertura vegetal 0–100% (65%); inclinação berma 0–35° (15); fachada exposta 25–100% (65%); pátio 0–30% (0); claraboias 0–4 (2).

**Arquitetura e opções discretas:** Domo/abóbada/berma lateral; fachada vidro contínuo/arcos/portal redondo; cobertura terra/grama/pedra; claraboia circular/linear; estufa frontal opcional; pátio de luz; entrada lateral; chaminé baixa; captação pluvial visual.

**Componentes anexados e ornamentos:** Molduras curvas, muretas, grelhas, drenagem visual, painéis solares, floreiras integradas, dutos de ventilação, escadas, banco fixo, beiral e pingadeiras. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Terra #947859, grama #6e8c49, pedra #a09886, vidro #8bb8b6; estratos de solo, musgo, raízes finas em normal, concreto e argila; umidade localizada. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Casca interna oca, salas modulares, corredor, fachada iluminada e pátio; berma é parte removível do asset, não terreno de cena.

**Geração e dependências:** Shell com camada interna e externa; recorte frontal/pátio antes da berma; volume de solo não ocupa interior; limites de inclinação e suporte visual. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar domo mínimo e fachada exposta mínima, claraboias e pátio; corte demonstra interior livre; GLB com berma ligada/desligada. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O03 · Casa-árvore viva

**Variantes/presets:** Tronco vivo; casa na copa; tronco habitável com deck; árvore oca com torre.

**Geometria editável (faixa e padrão):** Altura 3–20 m (9); raio base 1,2–4 (2,2); taper 5–45% (20%); raízes 3–10 (5); galhos 2–8 (4); abertura copa 30–120° (75); decks 0–3 (1); largura deck 0,8–2 (1,2); pisos 1–4 (2); bend por eixo ±0,25 m (0,1).

**Arquitetura e opções discretas:** Espécies visuais carvalho/bétula/sequoia/árvore fantástica; casca lisa/rugosa; portas redonda/raiz/folha; janela oca/ogival/vitral; galeria de copa; escada helicoidal externa/interna; toldo folha; anexo preso; ponte entre galhos do mesmo asset.

**Componentes anexados e ornamentos:** Raízes curvas, ramos de suporte, corrimãos de galho, lanternas, cordas, floreiras fixas, mansardas de casca, peitoris e dobradiças; folhas por clusters opcionais com densidade controlada. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Casca marrom #72513a, bétula #d1c9b6, folhas #5f884c, âmbar #b99455; casca anisotrópica, líquens, madeira de topo e folhas translúcidas. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Tronco com espessura, lajes e escada; decks em alturas editáveis e portas reais; galhos sem cômodo não são habitáveis.

**Geração e dependências:** Reusar P0 árvore apenas para forma externa, gerar interior independente; sockets de ramos e raízes; reservar vãos antes de adicionar vegetação; evitar folhagem na porta. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar copa desligada, quatro pisos, galho/deck e escada; tronco não invade corredor; materiais visíveis em interior e exterior. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O05 · Casa-flor

**Variantes/presets:** Botão fechado; flor aberta; lótus; orquídea fantástica.

**Geometria editável (faixa e padrão):** Raio núcleo 2–5 m (3); pétalas 5–12 (8); comprimento pétala 1,5–6 (3); largura 0,6–3 (1,5); abertura 15–85° (45); espessura 0,08–0,35 (0,16); curvatura 0–0,7 (0,25); elevação núcleo 0–2 (0,4); níveis 1–3 (1); assimetria 0–0,18 (0,06).

**Arquitetura e opções discretas:** Pétalas côncavas/onduladas/lanças; uma ou duas coroas; núcleo cilíndrico/cúpula; porta folha/oval; janelas nos espaços entre pétalas; claraboia de pistilo; varanda anelar; pétalas translúcidas ou cerâmicas; abertura animada opcional.

**Componentes anexados e ornamentos:** Veios geométricos principais, sépalas, nervuras, pistilo ornamental, guarda-corpo, lanternas de botão, escada de caule, dobradiças orgânicas, floreiras integradas. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Rosa #d47e9b, marfim #efddc4, lótus #91a96b, violeta #8971b4; gradiente base-ponta, veios, microfibras, translucência aproximada e brilho acetinado. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleo oco com entrada livre; pisos e acesso à varanda; pétalas de cobertura são cascas, só módulos explicitamente ocos viram aposentos.

**Geração e dependências:** Superfície dupla paramétrica por pétala, controlar espaçamento angular e interseção de bordas; reserva de portal e claraboia; frames estáveis em dobradiças. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 5/12 pétalas e abertura 15/85°, duas coroas; sem pétalas cruzadas, núcleo preservado e recorte do portal. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O06 · Casa-colmeia

**Variantes/presets:** Colmeia individual; agrupada horizontal; torre alveolar; colmeia orgânica com cúpula.

**Geometria editável (faixa e padrão):** Raio célula 2–6 m (3); células 1–20 (5); níveis 1–4 (2); altura célula 2,5–4,5 (3,2); espessura parede 0,12–0,45 (0,22); chanfro 0–0,5 (0,18); espaçamento 0–1 m (0); abertura conector 0,8–2 (1,2); cobertura curvatura 0–0,6 (0,2); textura cera escala 0,3–3× (1).

**Arquitetura e opções discretas:** Grade axial hexagonal; planta em flor/linha/anel; células selecionadas individualmente; face sólida/vidro/porta/conector; telhado hexagonal/cúpula/verde; janelas hexagonais/ovais; varanda; elevador ou escada visual; material por célula e face.

**Componentes anexados e ornamentos:** Anéis de encaixe, molduras hexagonais, vedações, passagens, lanternas âmbar, brises, claraboias, nervuras, escadas, guarda-corpos, grelhas e pequenos toldos. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Cera #d9a955, mel #b87829, creme #f0d59d, grafite #4b5052; cerâmica alveolar, madeira laminada, vidro dourado, metal; microhexágonos e rugosidade variável. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Células ocas com pisos, passagens reais entre vizinhas, núcleo vertical e divisão por célula; células independentes exportáveis como kit.

**Geração e dependências:** Tiling axial (q,r,nível); grafo conectado; remover faces duplicadas apenas quando conector existe; bloquear sobreposição; reservar abertura e anel de suporte. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar célula única e 20 células em quatro níveis, ciclo e ramificação; todos conectores coincidem, sem paredes duplas ou módulos soltos. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O07 · Pavilhão de casca fluida

**Variantes/presets:** Onda; folha; manto; pavilhão de dupla casca.

**Geometria editável (faixa e padrão):** Vão 8–35 m (16); profundidade 6–30 (12); altura 3–12 (6); pontos de controle 4–12 (6); amplitude onda 0–2,5 (0,8); espessura 0,12–0,65 (0,25); nervuras 3–24 (10); abertura lateral 20–90% (65%); inclinação ±12° (0); claraboias 0–5 (2).

**Arquitetura e opções discretas:** Perfil folha/onda/manto; casca única/dupla; suporte pilares/ramificação/moldura; fachada aberta/vidro; recortes laterais; claraboia longitudinal; beiral; deck integrado; painel perfurado opcional.

**Componentes anexados e ornamentos:** Nervuras estruturais, pilares bifurcados, bordas espessas, canaletas, brises curvos, luz linear, escadas, bancos fixos, guarda-corpo e conectores modulares. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Concreto #dedbd4, cobre #a88160, cerâmica #8eac9e, vidro #a4c4d0; fibras, microcimento, metal patinado e revestimento folha. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Piso contínuo, espaço de exposição ou circulação livre; fechamento opcional com portas; sem mobiliário de cenário.

**Geração e dependências:** Loft de seções, espessura por normal local, validar curvatura e costuras; recortar vãos no domínio paramétrico; apoios coincidem com nervuras. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar maior vão, 12 pontos e dupla casca; normais e bordas fechadas, ausência de autointerseção, apoio e recortes. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O08 · Torre jardim vertical

**Variantes/presets:** Torre verde; terraços escalonados; jardim suspenso; edifício residencial biofílico.

**Geometria editável (faixa e padrão):** Pisos 5–40 (12); seção 10–30 m (18); altura piso 2,8–4 (3,2); recuos 0–3 (0,8); terraço 0,8–3 (1,5); jardineiras por piso 0–12 (5); profundidade jardineira 0,3–1,2 (0,6); densidade 0–100% (45%); torção total ±6° (0); núcleo 25–45% (32%).

**Arquitetura e opções discretas:** Fachada em anel/alternada/escalonada; módulos de varanda; jardineira embutida/suspensa; plantas de pequeno/médio porte; brises; irrigação visual; rooftop; fachada aberta ou envidraçada.

**Componentes anexados e ornamentos:** Guarda-corpos, floreiras, suportes, treliças, raízes suspensas discretas, vegetação integrada P0, dutos de drenagem visuais, marquise, painéis e claraboia. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Concreto #c1bdb1, vidro #81a7b2, madeira #9c7957, folhagem #65884c; cerâmica, metal e umidade localizada; paletas temperada/tropical/seca. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleo de circulação, lajes, apartamentos simplificados e terraços com portas; vegetação removível como grupo do edifício.

**Geração e dependências:** Tiling de pisos, reservar área de circulação e carga visual; instanciar plantas apoiadas; limitar densidade e distância; não espalhar jardim externo. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 40 pisos e jardineiras máximas; sem plantas flutuantes, portas livres, orçamentos e instâncias reimportados. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O09 · Casa-ninho / trançada

**Variantes/presets:** Ninho esférico; cesto suspenso; cápsula trançada; domo de fibras.

**Geometria editável (faixa e padrão):** Diâmetro 4–12 m (6); altura 3–10 (4,5); trama 12–80 faixas (32); passo 0,12–0,5 m (0,25); diâmetro fibra 0,02–0,12 (0,055); espessura casca 0,12–0,4 (0,22); abertura porta 0,9–2 (1,2); ovalização 0,7–1,4× (1); níveis 1–2 (1); irregularidade 0–0,15 (0,06).

**Arquitetura e opções discretas:** Trama espiral/cruzada/hexagonal; casca interna sólida/aberta; apoio no chão/pilares/galhos integrados; porta oval; janelas entre tramas; cobertura de fibras ou folhas; deck anelar; suspensão visual opcional.

**Componentes anexados e ornamentos:** Fibras principais, amarrações, anéis de bordo, moldura trançada, lanternas de cesto, escada, cordas, suportes, peitoris e pequena claraboia. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Vime #bd9966, bambu #c9b783, galho #70543a, fibra escura #8e7051; normal direcional, trama em relevo, fibras desfiadas; desgaste na base. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Casca interna com piso e entrada, mezanino opcional; trama externa nunca ocupa volume de circulação; apoio visual explícito.

**Geração e dependências:** Sweep de fibras sobre domínio esférico/elíptico; reservar porta e janela antes da trama; alternar sobre/sub sob cruzamento; LOD troca trama fina por mapa. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 80 faixas e diâmetro mínimo; vãos livres, trama não atravessa interior; comparar silhueta nos três LOD. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O10 · Habitação coralina

**Variantes/presets:** Recife terrestre; colônia anfíbia; coral alienígena; torre coralina.

**Geometria editável (faixa e padrão):** Lóbulos 2–12 (5); raio lóbulo 1,2–4 m (2); ramificações 0–6 (2); altura 3–15 (6); poros 0–40 por lóbulo (12); raio poro 0,05–0,35 (0,12); espessura 0,16–0,5 (0,25); distância entre núcleos 2–7 (4); emissão 0–1 (0,2); assimetria 0–0,2 (0,08).

**Arquitetura e opções discretas:** Lóbulos esféricos/tubulares/ramificados; poros em normal/recortes grandes controlados; portas ovais; janelas bolha; pontes orgânicas; cúpula membrana; acabamento seco/úmido/bioluminescente.

**Componentes anexados e ornamentos:** Ramos de suporte, cristas, nervuras, anéis de portal, claraboias, lanternas de pólipo, escadas, passarelas e frisos de calcificação. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Coral #d48a77, creme #e5cbb0, violeta #80678c, turquesa #489c9a; poros, calcificação, estrias, umidade e emissivo; metalness 0 nas partes vivas. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleos ocos e corredores; poros pequenos não são aberturas de acesso; anexo só conectado por passagem real.

**Geração e dependências:** Grafo de lóbulos, junções com anéis comuns e raios positivos; separar poros de mapa dos recortes de malha; validar colisões antes de ramificar. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 12 lóbulos, ramificação máxima, poros e ponte; grafo conectado e sem malhas degeneradas. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## O04 · Casa-cogumelo (referência de implementação)

Não é uma família inédita: a versão experimental tem documentação própria no [PR #3](https://github.com/raillen/polycraft/pull/3) e na [ficha do gerador](https://github.com/raillen/polycraft/blob/feature/mushroom-house/docs/mushroom-house.md). Manter ali a especificação e pendências de decoração, deformações suaves, materiais, níveis de detalhe e exportação. Esta família não entra na contagem das 59 fichas inéditas. Extrair componentes comuns somente após comparação e testes, não copiar toda a implementação.
