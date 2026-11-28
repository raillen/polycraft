import { elementById, requireElement } from './elements';

export function bindNumericParameter(slider: HTMLInputElement, name: string, read: () => number, commit: (value: number) => void) {
  const exactInput = requireElement(`#val-${name}`, HTMLInputElement);
  const error = elementById(`error-${name}`);
  exactInput.min = slider.min;
  exactInput.max = slider.max;
  exactInput.step = exactInput.inputMode === 'numeric' ? '1' : 'any';
  const refreshExact = bindExactNumber(exactInput, error, read, value => {
    commit(value);
    refreshSlider();
  });

  function refreshSlider() {
    slider.value = formatNumber(read());
    const minimum = Number(slider.min);
    const progress = (slider.valueAsNumber - minimum) / (Number(slider.max) - minimum);
    slider.style.setProperty('--range-progress', `${progress * 100}%`);
  }

  function refresh() {
    refreshSlider();
    refreshExact();
  }

  slider.addEventListener('input', () => {
    if (Number.isFinite(slider.valueAsNumber) && read() !== slider.valueAsNumber) commit(slider.valueAsNumber);
    refresh();
  });
  return refresh;
}

export function bindExactNumber(input: HTMLInputElement, error: HTMLElement, read: () => number, commit: (value: number) => void) {
  const description = input.getAttribute('aria-describedby');

  function showError(message: string) {
    error.textContent = message;
    if (message) {
      input.setAttribute('aria-describedby', [description, error.id].filter(Boolean).join(' '));
      input.setAttribute('aria-invalid', 'true');
    } else {
      if (description) input.setAttribute('aria-describedby', description);
      else input.removeAttribute('aria-describedby');
      input.removeAttribute('aria-invalid');
    }
  }

  function refresh() {
    input.value = formatNumber(read());
    showError('');
  }

  function apply() {
    if (input.matches(':disabled')) return;
    if (!input.validity.valid || !Number.isFinite(input.valueAsNumber)) {
      const minimum = Number(input.min).toLocaleString('pt-BR');
      const maximum = Number(input.max).toLocaleString('pt-BR');
      const type = input.inputMode === 'numeric' ? 'inteiro ' : '';
      showError(`Digite um número ${type}entre ${minimum} e ${maximum}.`);
      return;
    }
    if (read() !== input.valueAsNumber) commit(input.valueAsNumber);
    refresh();
  }

  input.addEventListener('change', apply);
  input.addEventListener('input', () => showError(''));
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      apply();
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      refresh();
    }
  });
  return refresh;
}

function formatNumber(value: number) {
  return String(Number(value.toPrecision(12)));
}
