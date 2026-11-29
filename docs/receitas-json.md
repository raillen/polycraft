# Receitas e projetos JSON

O editor salva e carrega arquivos JSON localmente. Nenhum arquivo é enviado para a internet.

## Formatos

### Receita

Contém parâmetros, shader, seed e metadados. Ao carregar, preserva a viewport atual e reenquadra o modelo.

```json
{
  "schemaVersion": 1,
  "kind": "recipe",
  "generator": "PolyCraft Studio",
  "generatorVersion": 1,
  "category": "Houses & Buildings",
  "name": "Casa Terraço",
  "basePreset": "terraceHouse",
  "seed": 42,
  "shader": { "mode": "realisticLowPoly", "celBands": 3, "outlineWidth": 0.035, "rimPower": 0.35, "sunAngle": 45, "ambientOcclusion": true },
  "params": {}
}
```

O objeto `params` usa os nomes canônicos do modelo, incluindo `hasArchitecturalDetails`, `hasAirConditioningUnits`, `windowColumns` e `doorPosition`.

### Projeto

Além da receita, guarda viewport, câmera e proporção da tela. Ao carregar, restaura esses dados.

```json
{
  "kind": "project",
  "viewport": { "isNight": false, "autoRotate": false, "showGrid": true, "wireframe": false, "showDiagnostics": false, "renderQuality": "balanced" },
  "camera": { "target": [0, 3, 0], "orbit": { "radius": 16.5, "theta": 0.69, "phi": 1.1 } },
  "aspect": 1.5
}
```

Os demais campos são iguais aos da receita.

## Shader e viewport

`shader.ambientOcclusion` ativa o SSAO nos modos PBR compatíveis. O padrão é `false` para arquivos legados.

`viewport.renderQuality` aceita `performance`, `balanced` ou `high`. O padrão é `balanced`. A qualidade ajusta a resolução do visor e o custo do SSAO.

O perfil artístico e os níveis de desgaste ficam em `params.architecture`. O perfil aceita `natural`, `warm`, `dramatic` ou `monochrome`.

A placa usa `hasNeonSign`, `signText`, `signStyle` e `signPlacement`. O texto aceita de 1 a 24 caracteres e é normalizado na geração. `signStyle` aceita `neon`, `wood` ou `metal`; `signPlacement` aceita `roof`, `facade` ou `hanging`.

## Compatibilidade

O formato atual é `schemaVersion: 1`. Arquivos antigos, sem `schemaVersion`, são aceitos quando possuem `generator`, `category`, `shader` e `params`.

A migração converte os aliases:

- `hasArchDetails` → `hasArchitecturalDetails`
- `hasAcUnits` → `hasAirConditioningUnits`
- `windowCols` → `windowColumns`
- `doorPos` → `doorPosition`

Se o alias e o nome canônico aparecerem com valores diferentes, o arquivo é rejeitado.

## Seed

`seed` é um inteiro entre 1 e 4294967295. Presets e receitas estáticas podem usar `null`.

O botão **Aleatório** gera uma seed, deriva um PRNG determinístico e salva a seed na receita. A mesma seed e o mesmo estado inicial reproduzem parâmetros e desgaste. O shader é preservado do estado atual.

Em **Modelos → Semente da geração**, copie a semente atual ou aplique um número para reconstruir a variação. As últimas seis sementes ficam no `localStorage` do navegador como apoio rápido; a receita JSON continua sendo o registro portátil e permanente.

## Validação

O carregamento aceita arquivos de até 1 MB e valida:

- versão, tipo, gerador e categoria;
- campos obrigatórios, tipos e chaves desconhecidas;
- números finitos, faixas e inteiros;
- enums e cores `#RRGGBB`;
- janelas por fachada, sacadas e texturas por andar;
- shader, viewport e câmera;
- posições, normais, UVs, índices e limites da geometria gerada.

Erros são mostrados por caminho, como `params.width`. A cena anterior só é substituída após validação e reconstrução bem-sucedidas.

## Comandos

```sh
npm test
npm run build
npm run measure:performance
```
