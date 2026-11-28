import { presentationScript } from 'virtual:polycraft-presentation';
import style from './presentation.css?raw';
import type { PresentationSnapshot } from './presentation-snapshot';

export function serializePresentation(snapshot: PresentationSnapshot) {
  const title = escapeHtml(snapshot.title);
  const data = JSON.stringify(snapshot).replaceAll('<', '\\u003c');
  const script = presentationScript.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title} · PolyCraft Studio</title>
  <style>${style}</style>
</head>
<body>
  <main id="presentation-stage">
    <canvas id="presentation-canvas" tabindex="0" aria-label="Modelo 3D" aria-describedby="presentation-instructions"></canvas>
    <p id="presentation-instructions" class="invisible-description">Arraste para orbitar ou deslocar. Use as setas, Shift e setas, mais e menos pelo teclado. Em telas de toque, use dois dedos para aproximar.</p>
    <header class="presentation-title">
      <h1>${title}</h1>
      <p><strong id="presentation-triangles">0</strong> triângulos · <strong id="presentation-parts">0</strong> peças</p>
    </header>
    <div class="presentation-brand">PolyCraft Studio</div>
    <div class="presentation-kit" role="group" aria-label="Controles da câmera">
      <button type="button" data-action="orbit" aria-pressed="true">Orbitar</button>
      <button type="button" data-action="pan" aria-pressed="false">Deslocar</button>
      <button type="button" data-action="zoom-in" aria-label="Aproximar" title="Aproximar">+</button>
      <button type="button" data-action="zoom-out" aria-label="Afastar" title="Afastar">−</button>
      <button type="button" data-action="frame">Reenquadrar</button>
      <button type="button" data-action="rotate" aria-pressed="false">Girar</button>
    </div>
    <p id="presentation-error" class="presentation-error" role="alert" hidden>O visualizador 3D precisa de um navegador com WebGL disponível.</p>
    <noscript><p class="presentation-error">Ative JavaScript para abrir o modelo 3D.</p></noscript>
  </main>
  <script>${script}\nPolyCraftPresentation.startPresentation(${data});</script>
</body>
</html>`;
}

function escapeHtml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
