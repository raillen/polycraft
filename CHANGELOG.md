# Changelog

## Não publicado

- Teste de reimportação GLB em cena independente, com contagem de faces, mapas carregados e captura.

- Casa-cogumelo v9: três níveis de detalhe manuais, compactação GLB por atributos idênticos, testes de preservação de faces e UVs.

- Casa-cogumelo v8: anexo oco com fundação, piso, aberturas e dimensões próprias, passagem em ambos os volumes, ponte apoiada e divisória interna opcional.

- Casa-cogumelo v7: três paletas de vitral, três estilos de ferragens, articulação de ornamentos e materiais PBR regionais de musgo/desgaste sem alteração da geometria. Receita orgânica v7.

- Pátina de cor localizada na base e borda do chapéu, via cor de vértice exportável no GLB.

- Casa-cogumelo v6: exportação GLB PBR, mansarda volumétrica, laje com abertura e escada interna com guarda-corpo e patamar; reservas adicionais aproximadas no chapéu.

- Adicionadas porta articulada, paredes internas simplificadas e segundo pavimento opcional com laje e janelas; sem circulação interna completa.

- Casa-cogumelo v5: cenário desativado no preset, onze paletas e quatro novos materiais PBR, janelas individuais e ornamentos, claraboia e janela na cobertura, deck curvo, acesso por escada curva, ponte para anexo decorativo, reservas de vãos e controles de posição/fumaça.

- Suavizadas as contorções da Casa-cogumelo: bend ±0,25 m por eixo, torção ±6°, assimetria até 0,22, ondulação menor, sorteio conservador e botão Zerar contorções. Receita orgânica v4, dimensões manuais preservadas.

- Primeira passagem pelas oito fases de decoração: variantes de vãos, lanternas/chaminés, natureza, props, distribuição seedada, extensões iniciais, emissão/fumaça e oito temas. Receita orgânica v3; especificação integral e lacunas registradas.

- Documentado plano de decoração e arquitetura da Casa-cogumelo em oito fases, com critérios de aceitação.

- Refinado o laboratório Casa-cogumelo com seis superfícies orgânicas PBR sob demanda, quatro perfis, dimensões ampliadas, escala independente, bend CPU em dois eixos, torção, contagem de manchas/lamelas e acabamento selecionável. Receita orgânica v2; modelos convencionais preservados.

- Refinado o protótipo Casa-cogumelo com assimetria compartilhada entre chapéu, manchas e nervuras, chaminé opcional e inicialização dedicada da prévia em `/mushroom-house/`. Ajustado runner de verificação WebGL.

- Implementado protótipo procedural Casa-cogumelo: categoria orgânica, formas radiais, dois perfis de cobertura, vãos arqueados, decoração seedada, controles, compatibilidade com materiais e exportação OBJ/JSON. Revisão visual, miniatura real, LOD e acessórios avançados permanecem pendentes.

- Configurado workflow de publicação no GitHub Pages, com testes e build obrigatórios antes do deploy do diretório `dist/`.

- Expandido o Realistic Low Poly com normal tangente e ORM (oclusão ambiente, rugosidade e metalicidade), UV secundária quando necessária, controle de intensidade e carregamento opcional de mapas locais com fallback procedural. Height não altera a malha. Os binários e a validação em WebGL ainda estão pendentes no repositório.

- Adicionado o modo **Realistic Low Poly** como alternativa PBR com microdetalhes de superfície e relevo reforçado. Preservados o modo padrão, as texturas originais e os contratos de exportação. Testes automatizados e build passaram no GitHub Actions; a validação visual permanece pendente.

- Documentado o plano de expansão procedural com 138 famílias e composições P0–P4, fichas de implementação, motores compartilhados, ranking, orçamentos LOD e diagramas originais. Integrado ao README e ao roadmap; nenhum gerador novo foi implementado nesta entrega.

- Adicionada a aba **Arquitetura** com anexo lateral em três usos, terraço, três configurações de portão, segundo andar em balanço, alpendre e escada metálica.
- Adicionado térreo comercial com vitrines, toldo e letreiro, além de revestimentos para o térreo, os andares superiores e andares individuais.
- Adicionadas janelas salientes e de canto, venezianas e portas de correr com vãos para as sacadas.
- Adicionadas águas-furtadas, pergolados, caixa d’água, torre de elevador, antenas e letreiro de neon.
- O reenquadramento da câmera considera os novos volumes. O JSON inclui as opções configuradas e as receitas dos presets originais continuam compatíveis.

- Reorganizado o painel em Modelos, Geometria e Aparência, com seções recolhíveis, foco visível, troca de abas por teclado e indicação da paleta em uso.
- Adicionado o menu de categorias e as miniaturas dos quatro modelos. Objetos de cena aparece como categoria planejada.
- Adicionados campos numéricos sincronizados com os controles deslizantes, com validação de limites e de valores inteiros.

- Dividido o HTML original em módulos TypeScript para o gerador 3D, os controles, os dados de configuração e os exportadores. Mantida a revisão r128 do Three.js.
- Transferidas as dependências do navegador para o build local. O projeto agora usa `npm run dev` para desenvolvimento e `npm run build` para publicação estática.
- Adicionadas regressões para a geometria OBJ e para os parâmetros JSON dos quatro presets originais.
- Adicionados estados de acessibilidade aos controles e fechamento do inspetor de shaders via Escape. Corrigidos o recorte das seções recolhidas e a sobreposição de controles em telas estreitas.
- Documentadas as responsabilidades dos módulos, as normas de código e as skills que acompanham o projeto.
