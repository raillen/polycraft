# Casa Terraço

A Casa Terraço é o edifício de referência para validar como as peças disputam espaço. Abra **Modelos → Casas e prédios → Casa Terraço** para editar, restaurar ou exportar a configuração.

## Composição

O balanço protege a entrada. O térreo usa tijolinho e o pavimento superior usa reboco. As janelas salientes e de canto definem a fachada da frente. A porta de correr dá acesso à sacada. Na laje, o pergolado divide o espaço com a claraboia, o jardim e os painéis solares.

## Regras de encaixe

- **Fachada.** O gerador desconta as aberturas existentes da largura disponível. A janela saliente tenta duas posições com a largura padrão e, se necessário, usa o maior trecho livre. A janela panorâmica usa o mesmo cálculo com folgas próprias. [Regras da fachada](../src/building/wall-layout.ts)
- **Cobertura.** O pergolado procura a posição mais próxima da posição desejada que caiba entre o parapeito e as áreas da chaminé, climatização, claraboia ou jardineira. O gerador tenta versões menores quando o espaço aperta. Se nenhuma couber, ele omite o pergolado na malha. Painéis solares usam a área restante. [Regras da cobertura](../src/building/roof-surface.ts) · [Montagem do pergolado](../src/building/roof-details.ts)

A torre de elevador, a caixa d’água e as antenas ainda seguem seus próprios posicionamentos. A abertura da porta deixa uma passagem livre entre o pavimento superior e a sacada. O acesso interno à laje e a modelagem de interiores ficam em etapas futuras.

## Verificação

`npm test` verifica a passagem da sacada, janelas e peças de cobertura da Casa Terraço. A suíte também confere a relação de alturas entre laje e pergolado, a separação entre os acessórios e as referências de geometria e receita dos quatro modelos anteriores. [Testes de arquitetura](../tests/architecture.test.ts) · [Linha de base](geometria-fase-1.md)
