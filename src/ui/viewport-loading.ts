// Feedback de carregamento sobre a viewport. A geração de geometria roda na
// thread principal e bloqueia a pintura, então o overlay é ativado, o
// navegador pinta (dois requestAnimationFrame) e só então o trabalho começa.
// O tempo mínimo visível evita piscar em operações rápidas.
const minimumVisibleMilliseconds = 240;

export interface ViewportLoading {
  run<Result>(message: string, task: () => Result | Promise<Result>): Promise<Result>;
}

function afterNextPaint() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function wait(milliseconds: number) {
  return new Promise<void>(resolve => window.setTimeout(resolve, milliseconds));
}

export function createViewportLoading(): ViewportLoading {
  const overlay = document.getElementById('viewport-loading');
  const label = document.getElementById('viewport-loading-label');
  let activeTasks = 0;

  function show(message: string) {
    activeTasks += 1;
    if (!overlay || !label) return;
    label.textContent = message;
    overlay.setAttribute('data-active', '');
  }

  function hide() {
    activeTasks = Math.max(0, activeTasks - 1);
    if (activeTasks > 0 || !overlay) return;
    overlay.removeAttribute('data-active');
  }

  async function run<Result>(message: string, task: () => Result | Promise<Result>) {
    const startedAt = performance.now();
    show(message);
    await afterNextPaint();
    try {
      return await task();
    } finally {
      const remaining = minimumVisibleMilliseconds - (performance.now() - startedAt);
      if (remaining > 0) await wait(remaining);
      hide();
    }
  }

  return { run };
}