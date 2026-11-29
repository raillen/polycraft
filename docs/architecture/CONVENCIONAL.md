# Arquitetura convencional — 30 fichas

[Índice](README.md) · [Fundação arquitetônica](FUNDACAO.md) · [Referências](REFERENCIAS.md)

**Estado: planejado.** Fichas para modelos 3D procedurais, não projetos de engenharia ou construção real. Todos os parâmetros são sugestões de partida; cada família deve ter uma receita determinística, protótipo visual, LOD, testes e exportação antes de entrar no catálogo disponível. Os modelos compostos reutilizam os geradores de props e ambientes existentes no plano P0–P4.

## Residenciais

### A01 · Mansão contemporânea

[Especificação detalhada da família](specs/RESIDENCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Villa térrea, terraços escalonados, pátio.
- **Controles iniciais:** Largura 12–30 m; 1–3 pavimentos; recuos; piscina opcional (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Volumes retangulares em L/U, balanços com apoio, pátio, laje, piscina com borda.
- **Materiais:** Reboco, concreto, madeira, vidro, água futura. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Sem invasão da piscina pelo volume; passagem contínua; lajes e balanços coerentes.
- **Complexidade:** média.

### A02 · Chalé de montanha

[Especificação detalhada da família](specs/RESIDENCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Alpino, A-frame, refúgio.
- **Controles iniciais:** 6–14 m; inclinação 30–65°; beiral; varanda; base inclinada (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Reusar telhado de duas águas, extrusão triangular para A-frame, ajustar fundação ao terreno.
- **Materiais:** Madeira, pedra futura, telha, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Cumeeira fechada, telhado cobrindo paredes, acesso apoiado.
- **Complexidade:** baixa.

### A03 · Casa japonesa

[Especificação detalhada da família](specs/RESIDENCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Machiya, rural, contemporânea.
- **Controles iniciais:** 5–15 m; módulos de 0,9–1,8 m; beiral; engawa; pátio (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Grade modular, pilares, portas de correr, cobertura em águas com beiral curvo opcional.
- **Materiais:** Madeira, reboco, papel translúcido futuro, telha. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Vãos desobstruídos, pilares alinhados, beirais contínuos.
- **Complexidade:** alta.

### A04 · Casa medieval

[Especificação detalhada da família](specs/RESIDENCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Enxaimel, aldeã, urbana.
- **Controles iniciais:** 4–12 m; 1–3 pisos; balanço; densidade de vigas (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Paredes com preenchimento, vigas diagonais limitadas aos painéis, cobertura inclinada, fundação.
- **Materiais:** Madeira, reboco, tijolo, pedra futura. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Vigas não cortam janelas; piso superior apoiado; silhueta variada.
- **Complexidade:** média.

### A05 · Vila mediterrânea

[Especificação detalhada da família](specs/RESIDENCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Pátio, costeira, hacienda.
- **Controles iniciais:** 8–25 m; alas; arcos; pátio; número de níveis (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Planta em U, arcadas com vãos, escadas, cobertura de terracota, pérgola.
- **Materiais:** Reboco, telha, pavimento, madeira. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Circulação do pátio conectada, arcos apoiados.
- **Complexidade:** média.

### A06 · Casa contêiner

[Especificação detalhada da família](specs/RESIDENCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Único, duplo, empilhado.
- **Controles iniciais:** Módulos 6–12 m; empilhamento 1–3; aberturas; recuos (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Montar caixas corrugadas com cantos, recortar aberturas e reservar apoios entre módulos.
- **Materiais:** Metal corrugado futuro, vidro, madeira, concreto. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Pontos de empilhamento coincidentes, portas acessíveis; sem balanço sem apoio visual.
- **Complexidade:** média.

## Comerciais e urbanos

### A07 · Cafeteria e restaurante

[Especificação detalhada da família](specs/COMERCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Esquina, bistrô, restaurante com terraço.
- **Controles iniciais:** 6–20 m; frente comercial; toldo; mesas; terraço (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Reusar vitrine, letreiro e porta; organizar zonas externas e acesso; interior opcional.
- **Materiais:** Tijolo, madeira, vidro, reboco, tecido futuro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Acesso livre e mesas fora da circulação; letreiro na fachada.
- **Complexidade:** baixa.

### A08 · Posto de combustível

[Especificação detalhada da família](specs/COMERCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Compacto, rodoviário, elétrico.
- **Controles iniciais:** Lote 15–40 m; vagas; vãos da cobertura; ilhas (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loja, pilares, cobertura independente, ilhas de equipamentos e pistas; sem simulação operacional.
- **Materiais:** Concreto, metal futuro, vidro, emissivo, pavimento. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Pilares fora das pistas; altura livre visual; veículos com acesso.
- **Complexidade:** média.

### A09 · Arranha-céu corporativo

[Especificação detalhada da família](specs/COMERCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Prismático, escalonado, fachada curtain wall.
- **Controles iniciais:** 8–60 pisos; seção 12–40 m; recuos; ritmo de painéis (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Núcleo, lajes repetidas, painéis de vidro, podium, coroa e instanciamento.
- **Materiais:** Vidro, concreto, metal futuro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Módulos alinhados; sem faces coplanares; LOD reduz janelas sem mudar silhueta.
- **Complexidade:** média.

### A10 · Hotel

[Especificação detalhada da família](specs/COMERCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Urbano, resort, boutique.
- **Controles iniciais:** 3–20 pisos; quartos por ala; sacadas; entrada (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Repetição de quartos e corredores conceituais; lobby, marquise e volumes laterais.
- **Materiais:** Reboco, vidro, madeira, concreto. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Entrada legível, ritmo consistente, circulação reservada.
- **Complexidade:** média.

### A11 · Shopping e supermercado

[Especificação detalhada da família](specs/COMERCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Loja grande, centro comercial, galeria.
- **Controles iniciais:** 20–80 m; módulos de lojas; entradas; docas (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Volume amplo com fachadas modulares, claraboia, marquise, docas e estacionamento opcional.
- **Materiais:** Concreto, vidro, metal, pavimento. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Docas separadas da entrada; cobertura contínua; aberturas reais.
- **Complexidade:** média.

### A12 · Edifício garagem

[Especificação detalhada da família](specs/COMERCIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Rampas, aberto, fachada ventilada.
- **Controles iniciais:** 2–10 níveis; largura de vaga; rampas; grelha (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Lajes, pilares, guarda-corpos, rampas conectando níveis, fachadas permeáveis.
- **Materiais:** Concreto, pavimento, metal futuro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Rampa chega às cotas; vãos livres; sem interseção com pilares.
- **Complexidade:** alta.

## Institucionais

### A13 · Hospital

[Especificação detalhada da família](specs/INSTITUCIONAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Clínica, bloco hospitalar, campus.
- **Controles iniciais:** 2–12 pisos; alas; entrada; acesso de serviço (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Núcleo e alas, marquise, volumes técnicos, acesso de ambulâncias visual.
- **Materiais:** Reboco, vidro, concreto, metal. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Acessos distintos, alas conectadas, equipamentos apoiados.
- **Complexidade:** média.

### A14 · Escola e universidade

[Especificação detalhada da família](specs/INSTITUCIONAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Escola térrea, campus, bloco acadêmico.
- **Controles iniciais:** Salas por ala; 1–5 pisos; pátio; corredores (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Planta em U ou barras conectadas; pátio e coberturas de circulação.
- **Materiais:** Tijolo, reboco, vidro, pavimento. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Circulação entre alas; áreas livres; escadas com chegada.
- **Complexidade:** média.

### A15 · Corpo de bombeiros

[Especificação detalhada da família](specs/INSTITUCIONAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Quartel pequeno, estação urbana.
- **Controles iniciais:** 2–6 baias; altura; torre opcional; pátio (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Garagens altas com portas reais, bloco de apoio e torre de treinamento visual.
- **Materiais:** Tijolo, concreto, metal, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Baias desobstruídas; pilares fora dos vãos.
- **Complexidade:** baixa.

### A16 · Delegacia

[Especificação detalhada da família](specs/INSTITUCIONAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Posto local, unidade urbana.
- **Controles iniciais:** 1–4 pisos; entrada; pátio; estacionamento (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Bloco público e administrativo, recepção, fachada institucional, garagem.
- **Materiais:** Reboco, concreto, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Entrada clara e circulação externa livre.
- **Complexidade:** baixa.

### A17 · Museu e biblioteca

[Especificação detalhada da família](specs/INSTITUCIONAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Clássico, moderno, pavilhão.
- **Controles iniciais:** Vãos 8–30 m; pé-direito; galerias; pilares (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Hall, alas, colunata ou fachada envidraçada, claraboias.
- **Materiais:** Pedra futura, concreto, vidro, madeira. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Galerias ligadas, pilares não ocupam portas, telhado apoiado.
- **Complexidade:** média.

### A18 · Prefeitura

[Especificação detalhada da família](specs/INSTITUCIONAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Clássica, moderna, praça cívica.
- **Controles iniciais:** Frente 12–40 m; eixo; escadaria; torre opcional (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Composição axial, pórtico, alas e escada; acessibilidade visual por rampa.
- **Materiais:** Pedra futura, tijolo, reboco, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Entrada central livre, degraus/rampa apoiados.
- **Complexidade:** média.

## Rurais e industriais

### A19 · Celeiro

[Especificação detalhada da família](specs/RURAIS-INDUSTRIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Madeira, pedra, silo anexo.
- **Controles iniciais:** 6–20 m; altura; portão; inclinação (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Volume amplo, cobertura de duas águas ou gambrel futura, portão, travessas.
- **Materiais:** Madeira, telha, metal, concreto. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Portão sem obstrução; cobertura fechada; silo apoiado.
- **Complexidade:** baixa.

### A20 · Galpão logístico

[Especificação detalhada da família](specs/RURAIS-INDUSTRIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Depósito, centro de distribuição.
- **Controles iniciais:** 15–70 m; módulos de 5–12 m; docas; altura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Grelha estrutural, painéis, cobertura repetida, docas e marquises.
- **Materiais:** Concreto, metal corrugado, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Vãos de docas livres, juntas contínuas, instâncias coerentes.
- **Complexidade:** média.

### A21 · Fábrica

[Especificação detalhada da família](specs/RURAIS-INDUSTRIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Tijolo histórica, moderna, modular.
- **Controles iniciais:** Alas; chaminés; sheds; tubulações (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Naves, dutos, chaminés por Revolution/Sweep; áreas técnicas reservadas.
- **Materiais:** Tijolo, concreto, metal, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Dutos conectados, chaminés apoiadas, silhueta industrial.
- **Complexidade:** média.

### A22 · Estufa agrícola

[Especificação detalhada da família](specs/RURAIS-INDUSTRIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Arqueada, duas águas, modular.
- **Controles iniciais:** 3–20 m; vãos; curvatura; ventilação (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Arcos ou tesouras, painéis transparentes, travessas e portas.
- **Materiais:** Vidro/filme futuro, metal, pavimento. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Painéis fecham a estrutura; transparência sem dupla face indevida.
- **Complexidade:** média.

### A23 · Hangar

[Especificação detalhada da família](specs/RURAIS-INDUSTRIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Arco, shed, grande vão.
- **Controles iniciais:** 20–80 m; altura; raio; portão (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft/Sweep de cobertura, costelas, portão segmentado, área livre.
- **Materiais:** Metal corrugado, concreto. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Seção livre, costelas apoiadas, sem autointerseção.
- **Complexidade:** alta.

### A24 · Fazenda e estábulo

[Especificação detalhada da família](specs/RURAIS-INDUSTRIAIS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Rancho, haras, sítio.
- **Controles iniciais:** Lotes; baias; cercas; anexos; acesso (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Compor casa rural, estábulo e cercas com conectores, reservar circulação.
- **Materiais:** Madeira, telha, grama, pavimento. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Baias acessíveis, lotes não sobrepostos; integração P4 Fazendas.
- **Complexidade:** média.

## Históricas, religiosas e fantásticas

### A25 · Igreja e catedral

[Especificação detalhada da família](specs/HISTORICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Capela, românica, gótica.
- **Controles iniciais:** Naves; altura; torres; arcos; rosácea (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Nave, transepto opcional, abóbada visual, contrafortes, vãos arqueados.
- **Materiais:** Pedra futura, vidro colorido futuro, telha. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Torres apoiadas, arcos com vãos reais, entrada conectada.
- **Complexidade:** alta.

### A26 · Templo clássico

[Especificação detalhada da família](specs/HISTORICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Pórtico, períptero, ruína opcional.
- **Controles iniciais:** Colunas; intercolúnio; altura; frontão (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Base escalonada, pilares Revolution, entablamento e frontão triangular.
- **Materiais:** Pedra futura, reboco. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Colunas apoiadas; lintel cobre espaçamento; sem colisões.
- **Complexidade:** média.

### A27 · Farol

[Especificação detalhada da família](specs/HISTORICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Costeiro, pedra, moderno.
- **Controles iniciais:** Altura 8–40 m; raio; taper; galeria (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Revolution com anéis; janelas, galeria, lanterna e emissivo.
- **Materiais:** Pedra, reboco, metal, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Base apoiada; galeria fechada; luz opcional sem depender de animação.
- **Complexidade:** média.

### A28 · Pagode oriental

[Especificação detalhada da família](specs/HISTORICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** 3–7 níveis, torre de jardim.
- **Controles iniciais:** Número de níveis; taper; beiral; curvatura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Empilhar pisos decrescentes; perfis curvos de cobertura e colunas.
- **Materiais:** Madeira, telha, reboco. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Beirais sem interseção entre níveis; eixo alinhado.
- **Complexidade:** alta.

### A29 · Ferraria medieval

[Especificação detalhada da família](specs/HISTORICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Oficina aberta, casa-oficina.
- **Controles iniciais:** 6–15 m; forja; cobertura; chaminé (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Reusar casa e alpendre; forja, bigorna e estoque como props conectados.
- **Materiais:** Pedra, tijolo, madeira, metal, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Oficina acessível; chaminé ligada ao volume; props apoiados.
- **Complexidade:** média.

### A30 · Torre de mago

[Especificação detalhada da família](specs/HISTORICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Cilíndrica, poligonal, retorcida.
- **Controles iniciais:** Altura 8–35 m; raio; níveis; rotação; coroa (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft/Revolution, níveis conectados, telhado cônico e cristais opcionais.
- **Materiais:** Pedra, madeira, telha, cristal emissivo futuro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Seções sem autointerseção; portas e janelas orientadas; base estável.
- **Complexidade:** alta.
