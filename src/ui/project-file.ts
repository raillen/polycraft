import { maximumDocumentBytes, parseStudioDocument } from '../model/recipe-document';
import type { ParseResult, StudioDocumentV1, ValidationMessage } from '../model/recipe-document';
import { elementById, requireElement } from './elements';

export async function readStudioDocument(file: File): Promise<ParseResult<StudioDocumentV1>> {
  if (file.size > maximumDocumentBytes) {
    return {
      ok: false,
      errors: [{ code: 'file.size', path: '', message: 'O arquivo excede o limite de 1 MB.' }],
    };
  }
  let source: string;
  try {
    source = await file.text();
  } catch {
    return {
      ok: false,
      errors: [{ code: 'file.read', path: '', message: 'Não foi possível ler o arquivo local.' }],
    };
  }
  let input: unknown;
  try {
    input = JSON.parse(source) as unknown;
  } catch {
    return {
      ok: false,
      errors: [{ code: 'file.json', path: '', message: 'O arquivo não contém JSON válido.' }],
    };
  }
  return parseStudioDocument(input);
}

export function showProjectFeedback(title: string, summary: string, messages: readonly ValidationMessage[]) {
  const dialog = requireElement('#project-feedback-dialog', HTMLDialogElement);
  elementById('project-feedback-title').textContent = title;
  elementById('project-feedback-summary').textContent = summary;
  const list = elementById('project-feedback-list');
  list.replaceChildren(...messages.map(message => {
    const item = document.createElement('li');
    item.className = 'rounded-lg border border-slate-200 bg-slate-50 px-3 py-2';
    const path = message.path ? `${message.path}: ` : '';
    item.textContent = `${path}${message.message}`;
    return item;
  }));
  if (!dialog.open) dialog.showModal();
}

export function bindProjectFeedbackClose() {
  const dialog = requireElement('#project-feedback-dialog', HTMLDialogElement);
  elementById('btn-project-feedback-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}
