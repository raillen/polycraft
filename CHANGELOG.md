# Changelog

## Não publicado

- Fixada revisão v4 do laboratório experimental, com contorções suaves e restauração da simetria.

- Atualizada a revisão fixa da prévia Casa-cogumelo para v3, com controles decorativos e temas; editor principal permanece estável.

- Atualizada a revisão fixa do laboratório Casa-cogumelo no workflow Pages para v2; publicação isolada do editor principal.

- Configurado build separado de uma revisão fixa da Casa-cogumelo em `/mushroom-house/` no GitHub Pages. O editor principal continua vindo da main; a publicação experimental não incorpora o gerador à main.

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
