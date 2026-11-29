import roadmapSource from '../../ROADMAP.md?raw';
import changelogSource from '../../CHANGELOG.md?raw';
import { appVersion, appVersionLabel } from '../app-version';
import { elementById, requireElement } from './elements';
import { renderMarkdown } from './markdown';

export function bindAboutDialog() {
  const dialog = requireElement('#about-dialog', HTMLDialogElement);
  const trigger = requireElement('#btn-about', HTMLButtonElement);
  const close = requireElement('#btn-about-close', HTMLButtonElement);
  const body = elementById('about-body');
  const tabs = [
    {
      id: 'roadmap' as const,
      button: requireElement('#about-tab-roadmap', HTMLButtonElement),
      panel: elementById('about-roadmap'),
    },
    {
      id: 'changelog' as const,
      button: requireElement('#about-tab-changelog', HTMLButtonElement),
      panel: elementById('about-changelog'),
    },
  ];
  let rendered = false;

  elementById('about-version-label').textContent = appVersionLabel;
  elementById('about-version-full').textContent = appVersion;

  function renderDocuments() {
    if (rendered) return;
    rendered = true;
    tabs[0]!.panel.innerHTML = renderMarkdown(roadmapDocument(roadmapSource));
    tabs[1]!.panel.innerHTML = renderMarkdown(stripTitle(changelogSource));
  }

  function selectTab(index: number, focus = false) {
    body.scrollTop = 0;
    for (const [tabIndex, tab] of tabs.entries()) {
      const selected = tabIndex === index;
      tab.button.setAttribute('aria-selected', String(selected));
      tab.button.tabIndex = selected ? 0 : -1;
      tab.panel.hidden = !selected;
    }
    if (focus) tabs[index]!.button.focus();
  }

  function open() {
    renderDocuments();
    dialog.showModal();
    selectTab(0, true);
  }

  trigger.addEventListener('click', open);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus());

  for (const [index, tab] of tabs.entries()) {
    tab.button.addEventListener('click', () => selectTab(index));
    tab.button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      selectTab((index + direction + tabs.length) % tabs.length, true);
    });
  }
}

function stripTitle(source: string) {
  return source.replace(/^# .*\n+/, '');
}

// O changelog já cobre o que foi entregue; no app, o roadmap mostra o que falta.
function roadmapDocument(source: string) {
  return stripTitle(source).replace(/^## Entregue\n[\s\S]*?(?=^## )/m, '');
}