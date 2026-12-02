import { parseSeedHistory, parseSeedInput, rememberSeed, seedHistoryStorageKey } from '../model/seed-history';
import type { SeedHistoryEntry } from '../model/seed-history';
import { elementById, requireElement } from './elements';
import type { ShowToast } from './feedback';

interface SeedActions {
  getSeed: () => number | null;
  getPreset: () => string;
  getPresetName: (preset: string | null) => string;
  applySeed: (seed: number, preset?: string | null) => Promise<boolean>;
  showToast: ShowToast;
}

export function bindSeedControls(actions: SeedActions) {
  const current = elementById('seed-current');
  const copyButton = requireElement('#btn-copy-seed', HTMLButtonElement);
  const form = requireElement('#seed-form', HTMLFormElement);
  const input = requireElement('#seed-input', HTMLInputElement);
  const error = elementById('seed-error');
  const history = elementById('seed-history');
  const historyList = elementById('seed-history-list');
  let entries = readStoredSeeds();

  function setError(message = '') {
    error.textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function storeSeeds() {
    try {
      window.localStorage.setItem(seedHistoryStorageKey, JSON.stringify(entries));
    } catch {
      // O histórico é um apoio; a semente atual continua disponível para cópia.
    }
  }

  function renderHistory() {
    historyList.replaceChildren(...entries.map(entry => {
      const button = document.createElement('button');
      const presetName = actions.getPresetName(entry.preset);
      button.type = 'button';
      button.className = 'seed-history-chip';
      button.textContent = String(entry.seed);
      button.title = `Aplicar a semente ${entry.seed} de ${presetName}`;
      button.setAttribute('aria-label', `Aplicar a semente ${entry.seed} de ${presetName}`);
      button.addEventListener('click', () => { void apply(entry.seed, entry.preset); });
      return button;
    }));
    history.hidden = entries.length === 0;
  }

  function remember(seed: number, preset = actions.getPreset()) {
    entries = rememberSeed(entries, seed, preset);
    storeSeeds();
    renderHistory();
  }

  async function apply(seed: number, preset?: string | null) {
    setError();
    if (!(await actions.applySeed(seed, preset))) {
      setError('Não foi possível aplicar esta semente.');
      return;
    }
    input.value = '';
    remember(seed, preset ?? actions.getPreset());
  }

  function refresh() {
    const seed = actions.getSeed();
    const label = seed === null ? 'Modelo base' : String(seed);
    current.textContent = label;
    current.title = seed === null ? 'O modelo base não usa semente' : `Semente ${seed}`;
    const summaryPreview = document.getElementById('seed-summary-preview');
    if (summaryPreview) summaryPreview.textContent = label;
    copyButton.disabled = seed === null;
    if (seed !== null) remember(seed);
  }

  copyButton.addEventListener('click', () => {
    const seed = actions.getSeed();
    if (seed === null) return;
    void copyText(String(seed)).then(copied => {
      actions.showToast(copied ? `Semente ${seed} copiada.` : 'Não foi possível copiar a semente.', !copied);
    });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const seed = parseSeedInput(input.value);
    if (seed === null) {
      setError('Informe um inteiro entre 1 e 4294967295.');
      input.focus();
      return;
    }
    void apply(seed);
  });

  input.addEventListener('input', () => setError());
  renderHistory();
  return refresh;
}

function readStoredSeeds(): SeedHistoryEntry[] {
  try {
    return parseSeedHistory(window.localStorage.getItem(seedHistoryStorageKey));
  } catch {
    return [];
  }
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  }
}
