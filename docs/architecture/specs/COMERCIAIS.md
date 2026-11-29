# Especificações detalhadas · Comerciais e urbanos

[Índice das especificações](../ESPECIFICACAO.md) · [Contrato comum](../CONTRATO.md) · [Catálogo original](../CONVENCIONAL.md)

**Estado: proposta.** Parâmetros em metros, graus e percentuais; o valor entre parênteses é o padrão inicial. Passos padrão e regras de edição estão no contrato comum. Cada ficha é um backlog próprio; nenhum recurso é considerado pronto sem evidência.

## A07 · Cafeteria e restaurante

**Variantes/presets:** Bistrô de esquina; café de rua; restaurante com terraço; cafeteria art déco.

**Geometria editável (faixa e padrão):** Frente 6–20 m (9); profundidade 6–24 (12); pisos 1–3 (1); altura térrea 3–5 (3,6); vitrines 1–6 (3); toldo 0,6–2,5 (1,2); terraço 0–5 (2); portas 1–3 (1); módulo de mesa fixada 0–6 (2); largura letreiro 1–8 (3).

**Arquitetura e opções discretas:** Esquina ou meio de quadra; vitrine inteira/mullions/arqueada; porta dupla/vidro/deslizante; toldo reto/listrado/retrátil visual; balcão de atendimento; cobertura plana/gable; terraço fechado/aberto.

**Componentes anexados e ornamentos:** Letreiro editável sem marca real, cardápio mural, luminária, floreira, banco fixo, brises, exaustor, chaminé, duto, rampa, toldo de folha metálica. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Tijolo #985a48, creme #f4dfb9, verde #446952, latão #bb9a59; cerâmica, vidro, tecido listrado, madeira; manchas de uso. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Salão, balcão fixo, cozinha separada, circulação e acesso de serviço; mesas soltas exportadas como props opcionais, não cenário.

**Geração e dependências:** Reservas de vitrines, portas e cozinha; toldo não cruza letreiro; terraço tem acesso próprio; exaustor conectado visualmente. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar esquina duas fachadas, porta e vitrine com toldo, circulação e exaustão visual. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A08 · Posto de combustível

**Variantes/presets:** Compacto urbano; rodoviário; estação de recarga; cobertura futurista.

**Geometria editável (faixa e padrão):** Frente 15–40 m (24); profundidade 10–28 (16); altura cobertura 3,5–6 (4,5); ilhas 1–6 (3); distância 3–7 (5); colunas 2–10 (6); largura loja 5–16 (8); beiral 0,5–3 (1,5); vagas de recarga 0–8 (2); altura totem 2–8 (4).

**Arquitetura e opções discretas:** Cobertura plana/asa/inclinada; ilhas abastecimento/recarga/mista; loja envidraçada; portão de serviço; painel de preço fictício; coluna redonda/quadrada; luminárias embutidas/lineares; cobertura solar.

**Componentes anexados e ornamentos:** Bombas e carregadores como módulos fixos, mangueiras estáticas simplificadas, placas genéricas, totem, barreiras, canaletas, calhas, ventilação e extintor decorativo; sem detalhamento funcional de combustíveis. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Metal branco #dce4e7, azul #276e93, concreto #8c8c87, amarelo #dfb43c; plástico, vidro, aço escovado e borracha. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Loja compacta, depósito visual, banheiro opcional; circulação de veículos representada por áreas livres, sem simulação operacional.

**Geração e dependências:** Layout de ilhas com reservas, colunas fora das faixas; bombas apoiadas; cobertura cobre ilhas; exportar somente estrutura e equipamento conectado, sem rua. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar seis ilhas, recarga e cobertura solar; não bloquear corredor; modelo não representa instalação real. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A09 · Arranha-céu corporativo

**Variantes/presets:** Prismático; escalonado; torre de vidro; torre torcida suave; dupla torre.

**Geometria editável (faixa e padrão):** Seção 12–40 m (24); profundidade 12–40 (22); pisos 8–60 (22); altura piso 2,8–4,6 (3,5); módulos fachada 4–20 (10); recuos 0–5 (1); torção total 0–12° (0); podium 0–5 pisos (2); coroa 0–10 m (3); largura núcleo 20–45% (30%).

**Arquitetura e opções discretas:** Curtain wall, painéis sólidos ou brises; fachadas por orientação; malha regular/escalonada; lobby alto; terraço/coroa/heliponto decorativo; fachada noturna por seed; entrada giratória/deslizante.

**Componentes anexados e ornamentos:** Montantes, juntas, aletas, grelhas técnicas, cobertura HVAC, antenas, guarda-corpos, escadas de manutenção, passarela entre torres opcional. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Vidro azul #7195aa, alumínio #b8c1c5, concreto #b7b5ab, bronze #8d765c; vidro refletivo/fumê, metal anodizado; emissivo em padrões coerentes. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Núcleo com elevadores decorativos, escadas e lajes; salas simplificadas por módulos; modo exterior sem interior completo.

**Geração e dependências:** Instanciar módulos, reservar lobby e núcleo; não girar cada piso de forma a abrir lacunas; controlar recuo por seção; reduzir detalhe por altura. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 8/60 pisos e torção limite; mapa de fachada consistente, contagem de instâncias e GLB; sem peças soltas na coroa. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A10 · Hotel

**Variantes/presets:** Hotel boutique; torre urbana; resort em alas; pousada com galerias.

**Geometria editável (faixa e padrão):** Largura 12–45 m (24); profundidade 10–35 (18); pisos 3–20 (6); quartos por ala 3–18 (8); módulo 2,8–5 (3,6); sacada 0–2 (1); alas 1–3 (2); lobby 3–8 m (4,5); marquise 0–4 (2); cobertura técnica 0–2 pisos (1).

**Arquitetura e opções discretas:** Corredor central/galeria externa; quartos com sacada/janela francesa; entrada giratória/deslizante; cobertura plana/gable; terraço ou rooftop; fachada simétrica/ritmada; suíte de canto.

**Componentes anexados e ornamentos:** Placa de hotel editável, marquise, brises, jardineiras, varandas, guarda-corpo, luzes de quartos, escada de serviço, cobertura técnica e rampa. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Reboco #ded0b8, madeira #98684c, vidro #86aebc, metal #545e65; azulejo, pedra, cortina, concreto; paleta costeira/urbana/clássica. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Lobby, circulação, quartos modulares, escadas/elevador visual, área de serviço; quartos internos opcionais e repetíveis.

**Geração e dependências:** Grafo corredor-quartos, alinhar portas e sacadas; escadas chegam aos pisos; varanda apoiada e sem cruzar marquise. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar alas máximas e boutique, padrão de janelas, acesso a todos os módulos internos e troca de LOD. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A11 · Shopping e supermercado

**Variantes/presets:** Supermercado térreo; shopping de galerias; centro comercial de dois níveis; loja âncora.

**Geometria editável (faixa e padrão):** Largura 20–80 m (42); profundidade 15–70 (34); níveis 1–4 (2); lojas 4–36 (12); módulo 3–10 (5); pé-direito 3,5–8 (5); átrio 0–40% (22%); entradas 1–4 (2); docas 0–6 (2); claraboia 0–70% (30%).

**Arquitetura e opções discretas:** Planta barra/L/U/anel; fachada vidro/painel/metálica; portas automáticas visualmente abertas/fechadas; galeria/átrio; cobertura shed/plana/arco; loja âncora; área de carga traseira.

**Componentes anexados e ornamentos:** Vitrines, sinalização fictícia, marquises, painéis, persianas, escadas rolantes simplificadas, guarda-corpo, docas, dutos e aparelhos HVAC. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Painel #d5d6d4, cinza #52595e, vidro #9abac1, madeira #b18f67; cerâmica, metal perfurado, concreto, acrílico emissivo. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Corredores, lojas ocas, núcleo vertical, sanitários visuais, serviço separado; móveis soltos fora do asset.

**Geração e dependências:** Layout gera corredores antes de lojas; reserva átrio e circulação; cobertura sem cruzar claraboia; docas sem invadir circulação pública. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar 36 lojas, quatro pisos e átrio, conectividade e janela no teto; repetir lojas por instância. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

## A12 · Edifício garagem

**Variantes/presets:** Garagem aberta; edifício com rampas helicoidais; fachada ventilada; estacionamento em meias-lajes.

**Geometria editável (faixa e padrão):** Largura 18–50 m (30); profundidade 18–60 (36); níveis 2–10 (5); altura 2,5–3,5 (3); vaga 2,3–3 m (2,5); corredor 4–7 (5,5); rampa 3–6 m (4); inclinação visual 5–15° (10); raio rampa 3–8 (5); células fachada 3–16 (8).

**Arquitetura e opções discretas:** Rampa reta/U/helicoidal; circulação um/dois sentidos visual; grelha/brises/perfurada; cobertura aberta/solar; entrada com cancela; escada externa ou núcleo; faixas de vagas opcionais.

**Componentes anexados e ornamentos:** Pilares, defensas, guarda-corpos, grelhas, sinalização genérica, cancelas, escada, luminárias, drenagem visual, pontos de recarga fixos. Cada componente deve ter toggle, estilo, escala, posição em socket e material próprios quando aplicável.

**Materiais PBR e direção de arte:** Concreto #b2b2a9, metal #666d71, amarelo #e2bb39, piso #64676b; desgaste de roda em mapas, pintura e ferrugem. Paleta editável por slot; escala UV, intensidade do relevo, rugosidade, AO e desgaste controláveis; alternativas de acabamento preservam a geometria.

**Interior e funcionamento visual:** Lajes, rampas e núcleos verticais; vagas demarcadas dentro do asset, sem automóveis ou rua.

**Geração e dependências:** Gerar laje com recortes de rampa e núcleo; continuidade nos pontos de chegada; teste de envelope de veículo abstrato; não alegar conformidade viária. Reusar os componentes do contrato comum; manter o modo asset isolado e receita versionada.

**Aceite específico:** Testar dez níveis e rampa helicoidal; todas as lajes conectadas, pilares fora do envelope, guarda-corpo contínuo. Aplicar também os testes e entregas comuns; disponibilizar miniatura real, laboratório e GLB/OBJ/JSON somente após validação.

