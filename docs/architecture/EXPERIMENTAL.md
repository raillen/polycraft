# Arquitetura orgânica, fantástica e de ficção científica — 30 fichas

[Índice](README.md) · [Fundação arquitetônica](FUNDACAO.md) · [Referências](REFERENCIAS.md)

**Estado: planejado.** Fichas para modelos 3D procedurais, não projetos de engenharia ou construção real. Todos os parâmetros são sugestões de partida; cada família deve ter uma receita determinística, protótipo visual, LOD, testes e exportação antes de entrar no catálogo disponível. Os modelos compostos reutilizam os geradores de props e ambientes existentes no plano P0–P4.

## Orgânicas e biomiméticas

### O01 · Casa-concha espiral

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Náutilo, caracol, concha aberta.
- **Controles iniciais:** Raio 3–12 m; voltas 0,5–1,5; crescimento; abertura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de seções elípticas ao longo de espiral; espessura; portal e claraboia.
- **Materiais:** Reboco, cerâmica, vidro, madrepérola futura. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Raio interno positivo; espiral sem autointerseção; piso contínuo.
- **Complexidade:** alta. Referências de forma: R1,R2.

### O02 · Casa enterrada / eco-domo

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Colina, berma, Earthship.
- **Controles iniciais:** 6–20 m; cobertura vegetal; inclinação; pátio (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Casca ou volume protegido por terreno; recorte frontal e drenagem visual; não simular física.
- **Materiais:** Terra futura, grama, vidro, reboco. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Solo não invade interior; abertura livre; cobertura encontra terreno.
- **Complexidade:** alta. Referências de forma: R1,R3.

### O03 · Casa-árvore viva

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Tronco único, copa, ponte suspensa.
- **Controles iniciais:** Altura 3–20 m; raio de tronco; decks; galhos (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Encaixar plataformas em sockets de árvore; Sweep de rampas e pontes; volumes ao redor do tronco.
- **Materiais:** Casca e folhas futuras, madeira, corda. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Deck apoiado, tronco não bloqueia acesso; dependência da vegetação P0.
- **Complexidade:** alta. Referências de forma: R7.

### O04 · Casa-cogumelo

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Amanita, colônia, guarda-chuva.
- **Controles iniciais:** Raio do chapéu; altura; curvatura; quantidade de lóbulos (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Revolution do caule e chapéu, Loft assimétrico, janelas e portal.
- **Materiais:** Reboco, madeira, pigmentos e emissivo opcionais. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Chapéu conectado; acesso livre; nenhuma espécie real obrigatória.
- **Complexidade:** média. Referências de forma: R7.

### O05 · Casa-flor

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Botão, pétalas abertas, lótus.
- **Controles iniciais:** 5–12 pétalas; raio; abertura; núcleo (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Superfície paramétrica de pétalas com espessura; núcleo habitável e suportes.
- **Materiais:** Cerâmica, vidro, materiais vegetais futuros. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Pétalas não se cruzam; entrada e núcleo preservados.
- **Complexidade:** alta. Referências de forma: R2,R4.

### O06 · Casa-colmeia

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Hexagonal, agrupada, alveolar.
- **Controles iniciais:** Raio 2–6 m; células 1–20; níveis (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Grade hexagonal, painéis e conectores de faces; retirar divisórias entre células ligadas.
- **Materiais:** Madeira, vidro, cerâmica. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Portas alinhadas; células não ocupadas não bloqueiam acessos.
- **Complexidade:** média. Referências de forma: R4.

### O07 · Pavilhão de casca fluida

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Onda, folha, manto.
- **Controles iniciais:** Vão 8–35 m; pontos de controle; espessura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de curvas e superfície paramétrica; casca espessa, cortes de fachada, nervuras.
- **Materiais:** Reboco, concreto, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Normais consistentes, borda fechada, piso e entradas válidos.
- **Complexidade:** alta. Referências de forma: R2.

### O08 · Torre jardim vertical

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Residencial, torre verde, terraços.
- **Controles iniciais:** 5–40 pisos; recuos; jardineiras; densidade (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Lajes com slots de plantas; reservar varandas, instanciar vegetação P0.
- **Materiais:** Concreto, vidro, grama, folhas futuras. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Sem plantas flutuantes; terraços acessíveis; orçamento de instâncias.
- **Complexidade:** alta. Referências de forma: R5.

### O09 · Casa-ninho / trançada

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Esférica, cesto, cápsula.
- **Controles iniciais:** Diâmetro 4–12 m; densidade de trama; abertura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de casca e Sweep de fibras sobre superfície, versão simplificada em normal.
- **Materiais:** Madeira, fibras futuras, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Trama não atravessa porta; LOD mantém volume.
- **Complexidade:** alta. Referências de forma: R7.

### O10 · Habitação coralina

[Especificação detalhada da família](specs/ORGANICAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Recife seco, colônia anfíbia, alienígena.
- **Controles iniciais:** Lóbulos; ramificação; poros; escala (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Assembly de volumes bulbosos, Loft de ramos; união ou junções intencionais.
- **Materiais:** Pedra, cerâmica, coral futuro, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Caminhos entre módulos, poros sem geometria degenerada.
- **Complexidade:** alta. Referências de forma: R10.

## Fantasia

### F01 · Casa de conto de fadas

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Torta, telhado exagerado, cozy.
- **Controles iniciais:** Pisos 1–3; inclinação; assimetria; beiral (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Deformar perfis antes de gerar paredes; telhado curvo, portas grandes, chaminé.
- **Materiais:** Reboco, madeira, telha. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Deformação não rompe vãos; base estável.
- **Complexidade:** média. Referências de forma: R7.

### F02 · Casa de colina circular

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Porta redonda, jardim, toca.
- **Controles iniciais:** Raio 3–10 m; cobertura; entrada; janelas (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Volume em arco, terreno recortado, portal circular e pátio.
- **Materiais:** Grama, terra, madeira, pedra. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Entrada não bloqueada pelo solo; interior opcional independente.
- **Complexidade:** alta. Referências de forma: R1,R7.

### F03 · Palácio élfico

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Floresta, cristal, pavilhão.
- **Controles iniciais:** Torres; arcos ogivais; passarelas; jardins (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de pilares curvos, arcos, volumes elevados e conexões.
- **Materiais:** Madeira, pedra, vidro colorido, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Passarelas ligam plataformas; arcos apoiados.
- **Complexidade:** alta. Referências de forma: R7.

### F04 · Fortaleza anã subterrânea

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Montanha, mina, salão.
- **Controles iniciais:** Salas; corredores; pilares; portão (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Layout de salas escavadas, malha interna, portões e vigas.
- **Materiais:** Pedra, metal, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Grafo conectado; faces internas orientadas; sem terreno invadindo vãos.
- **Complexidade:** alta. Referências de forma: R7.

### F05 · Castelo flutuante

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Ilha aérea, torre suspensa, cidadela.
- **Controles iniciais:** Ilhas; massa visual; torres; pontes (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de rocha invertida, plataformas e castelo P4; conectores aéreos.
- **Materiais:** Pedra, grama, cristal. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Flutuação intencional declarada; todos os volumes ligados à ilha.
- **Complexidade:** alta. Referências de forma: R7.

### F06 · Academia arcana

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Campus, observatório, biblioteca.
- **Controles iniciais:** Alas; cúpulas; torres; pátios (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Reusar instituições e torres; agregar passarelas e ornamentos originais.
- **Materiais:** Pedra, vidro colorido, madeira, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Pátio acessível, volumes interligados, sinais não copiam IP.
- **Complexidade:** alta. Referências de forma: R7.

### F07 · Templo de cristal

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Monólitos, caverna, altar.
- **Controles iniciais:** Cristais; ângulos; escala; núcleo (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Rock/Loft facetado, pilares, portal e altar P2; emissivo controlado.
- **Materiais:** Cristal, pedra, metal. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Cristais apoiados; passagem central livre; sem excesso de transparência.
- **Complexidade:** média. Referências de forma: R7,R10.

### F08 · Taverna fantástica

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Medieval, porto, floresta.
- **Controles iniciais:** Pisos; salão; varanda; letreiro (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Reusar casa medieval/cafeteria; alpendre, anexos, iluminação quente.
- **Materiais:** Madeira, tijolo, telha, vidro. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Acesso livre, mobiliário apoiado quando presente.
- **Complexidade:** baixa. Referências de forma: R7.

### F09 · Mercado de caravanas

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Oásis, feira mágica, deserto.
- **Controles iniciais:** Bancas; coberturas; corredores; poço (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Compor barracas P2 e mercado P4; tecidos e conectores de lote.
- **Materiais:** Tecido, madeira, pedra, pavimento. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Corredores contínuos; barracas ancoradas.
- **Complexidade:** média. Referências de forma: R7.

### F10 · Observatório celeste mágico

[Especificação detalhada da família](specs/FANTASIA.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Torre, esfera armilar, cúpula.
- **Controles iniciais:** Altura; raio; anéis; abertura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Revolution e anéis Sweep; pivôs separados para ornamentos.
- **Materiais:** Pedra, latão futuro, vidro, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Anéis não atravessam torre; animação opcional exportável como pose.
- **Complexidade:** alta. Referências de forma: R7.

## Futuristas e ficção científica

### S01 · Casa cápsula modular

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Individual, empilhada, colônia.
- **Controles iniciais:** Módulo 3–10 m; sockets; níveis; recuos (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Casca arredondada, porta, janela e núcleo; instanciar cápsulas.
- **Materiais:** Metal pintado futuro, vidro, concreto. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Sockets compatíveis; cápsulas conectadas; sem módulos soltos.
- **Complexidade:** média. Referências de forma: R6.

### S02 · Casa futurista paramétrica

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Casca branca, pod, villa solar.
- **Controles iniciais:** 6–25 m; curva; assimetria; beirais (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de perfis e casca contínua; recortes e vidro; deck.
- **Materiais:** Concreto, cerâmica, vidro, solar. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Casca fechada; acesso apoiado; sem artefatos de tesselação.
- **Complexidade:** alta. Referências de forma: R2.

### S03 · Habitat lunar

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Regolito, inflável, enterrado.
- **Controles iniciais:** Módulos; espessura visual; airlock; conexões (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Cilindros e domos, túnel e berma; grafo de módulos e painéis solares.
- **Materiais:** Regolito futuro, metal, vidro, solar. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Rede de passagens conectada; visual apenas, sem alegação de segurança real.
- **Complexidade:** alta. Referências de forma: R8.

### S04 · Base marciana

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Impressa em 3D, modular, laboratório.
- **Controles iniciais:** Módulos 4–15 m; camadas; cultivo; airlocks (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft de casca com estratos em normal; corredores, estufa, equipamentos.
- **Materiais:** Terra vermelha futura, cerâmica, metal, solar. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Airlocks conectados; terreno externo não invade interior.
- **Complexidade:** alta. Referências de forma: R8.

### S05 · Biodomo geodésico

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Estufa, colônia, biosfera.
- **Controles iniciais:** Raio 5–50 m; frequência 1–5; abertura (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Subdivisão icosaédrica, recorte por plano, barras e painéis; anel de base.
- **Materiais:** Vidro, metal, vegetação. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Nós coincidentes; borda fechada; limite de triângulos.
- **Complexidade:** alta. Referências de forma: R4.

### S06 · Base submarina

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Laboratório, habitat, posto abissal.
- **Controles iniciais:** Módulos; diâmetro; túneis; apoios (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Cápsulas e corredores Sweep com portas; pernas ancoradas ao fundo; ambiente opcional.
- **Materiais:** Metal, vidro, emissivo, água futura. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Grafo conectado, tubos sem cruzamentos indevidos; sem simulação de pressão.
- **Complexidade:** alta. Referências de forma: R9,R10.

### S07 · Edifício cyberpunk

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Torre, viela vertical, mercado noturno.
- **Controles iniciais:** 5–40 pisos; letreiros; anexos; passarelas (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Reusar torre e comércio, reservar slots de neon, dutos e passarelas.
- **Materiais:** Concreto, metal, vidro, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Neon sem alterar silhueta; cabos conectados; acessos legíveis de dia.
- **Complexidade:** alta. Referências de forma: R10.

### S08 · Cidade sobre plataformas flutuantes

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Ilhas oceânicas, bairros modulares.
- **Controles iniciais:** Plataformas 10–60 m; sockets; densidade; pontes (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Polígonos conectáveis, decks e edifícios existentes; compor água P3.
- **Materiais:** Concreto, madeira, solar, água futura. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Pontes coincidem com bordas; grafo conectado; sem simulação naval.
- **Complexidade:** alta. Referências de forma: R11.

### S09 · Estação espacial orbital

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Anel, núcleo radial, módulos.
- **Controles iniciais:** Raio 20–200 m; módulos; braços; painéis (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Revolution de anel, Sweep de corredores, módulos instanciados, pivôs.
- **Materiais:** Metal, vidro, solar, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Conectores coincidem; anel fechado; escala e pivôs consistentes.
- **Complexidade:** alta. Referências de forma: R10.

### S10 · Habitação biotecnológica alienígena

[Especificação detalhada da família](specs/FUTURISTAS.md) · [Contrato comum](CONTRATO.md)

- **Variantes:** Ovo, organismo colonial, casca viva.
- **Controles iniciais:** Lóbulos; pulsação visual; nervuras; portas (faixas sugeridas, ajustáveis após protótipo).
- **Geração:** Loft/Sweep de casca, nervuras paramétricas e módulos conectáveis; animação opcional.
- **Materiais:** Cerâmica orgânica, membrana futura, emissivo. Use slots e mapeamento PBR compartilhado; materiais ainda inexistentes são propostas.
- **Aceitação específica:** Vãos e passagens preservados; forma estática exportável; design original.
- **Complexidade:** alta. Referências de forma: R10.
