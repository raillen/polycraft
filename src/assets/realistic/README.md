# Realistic Low Poly e Triplanar PBR — mapas PBR

O editor procura três PNGs de 512 × 512 por superfície:

```
src/assets/realistic/
  stucco/
    base-color.png
    normal.png
    orm.png
  brick/
  concrete/
  wood/
  roof/
  pavement/
  grass/
  solar/
  metal/
  soil/
  foliage/
```

Cada diretório de material utiliza os mesmos três nomes. Base color é sRGB,
com uma base clara pouco saturada para preservar a cor escolhida no editor.
Normal é linear, tangente OpenGL (+Y), e ORM é linear com R=oclusão ambiente,
G=rugosidade, B=metalicidade. O height e os mapas separados podem acompanhar o
pacote como referência de edição; não são amostrados no shader.

Os onze materiais têm fallback PBR procedural, gerado a partir da textura
original. O carregamento só substitui o conjunto quando os três mapas são
válidos. A geometria permanece inalterada e a textura pode ser desativada
pelo controle de intensidade. Não são utilizados mapas de displacement.

Depois de adicionar o pacote de imagens à raiz, rode `npm test`,
`npm run build` e valide a cena em WebGL nos cinco presets, nos modos
diurno e noturno e com intensidade de textura 0 e 1.
