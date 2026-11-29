# Kits arquitetônicos complementares P4

[Índice](../ESPECIFICACAO.md) · [Contrato](../CONTRATO.md) · [P4 original](../../props/P4_AMBIENTES.md)

Estes dois IDs suplementares não alteram a contagem de 60 famílias originais. São kits de edifício isolado, não ambientes de cenário.

## X01 · Castelo / fortaleza modular

**Variantes:** castelo de pátio, fortaleza muralhada, torre de menagem, castelo em rocha de suporte opcional.

**Geometria editável (faixa e padrão):** largura 12–60 m (28); profundidade 12–60 (24); níveis 1–5 (3); torres 2–8 (4); raio torre 1,5–5 (2,5); altura torre 5–25 (12); altura muralha 3–10 (5); espessura 0,4–1,5 (0,8); portão 2–6 (3); ameias 0–20 por trecho (8); pátio 15–60% (35%); ponte 0–4 m (1,5).

**Arquitetura e opções:** perímetro quadrado/poligonal; torres circulares/quadradas; telhado cone/hip/ameias; portão arqueado e folhas articuladas; ponte em pose estática, torres e muralhas editáveis por ID; janelas seteiras/arqueadas/vitral; escadaria; galeria interna; rocha de apoio removível; estado intacto/antigo/ruína controlada.

**Componentes e materiais:** muralhas, contrafortes, ameias, pináculos, portas, ferragens, lanternas, brasões originais, corrimãos e escadas. Calcário #c2b8a0, basalto #74747b, telha #8c5e50, ferro #525355; pedra com juntas, erosão e musgo, madeira e metal. Quatro paletas e acabamentos por slot, mapas PBR.

**Interior:** pátio, salas, torres e caminho de ronda, escadas e acesso real a muralha; não gerar aldeia, exército ou terreno externo.

**Geração:** perímetro antes de torres, reservar portão e pontos de apoio, recortes no encontro de corredor/torre. Grafo de circulação, pilares e juntas intencionais. Reutilizar em F05.

**Aceite:** testar 8 torres, perímetro poligonal e ponte aberta/fechada; acesso pátio/torres, muralha contínua, sem partes flutuantes não declaradas; exportar kit por torre/muralha ou conjunto.

## X02 · Masmorra / complexo de salas modular

**Variantes:** cripta, corredores arqueados, ruína subterrânea, salão com pilares.

**Geometria editável (faixa e padrão):** salas 2–16 (6); largura sala 3–12 m (6); altura 2,4–6 (3,3); corredores 1,2–3,5 (2); comprimentos 2–12 (4); níveis 1–3 (1); espessura 0,2–0,8 (0,4); portas 0,9–2 (1,2); pilares 0–8 por sala (2); arqueamento 0–0,6 (0,3); dano 0–25% (0).

**Arquitetura e opções:** planta linear/ramificada/cíclica; sala quadrada/oval/abobadada; portas de madeira/ferro/arco aberto; escadas; teto removível para inspeção; paredes de bloco/rocha; conexões editáveis; nichos, passarelas e grades decorativas sem bloqueio de percurso principal.

**Componentes e materiais:** arcos, colunas, vigas, relevos, lanternas, cristais fixos, corrimãos e ferragens. Pedra #858071, basalto #484c50, ferro #555756, âmbar #be9152; umidade, erosão, normal de juntas e emissivo opcional. Sem armadilhas funcionais ou props soltos.

**Interior:** casca interna e piso contínuo, grafo de salas, recortes reais, abertura de laje para escada; volumes isolados exportáveis. Não gerar mundo subterrâneo ou terreno de cena.

**Geração:** layout e envelopes de salas antes de corredores; união por sockets sem tampas duplicadas; normais internas, teto opcional, volumes de passagem. Compartilhar com F04.

**Aceite:** testar 16 salas, ciclo, níveis, teto desligado; todas as salas alcançáveis, corredores sem sobreposição, escadas chegam aos pisos; kit GLB reimportável.
