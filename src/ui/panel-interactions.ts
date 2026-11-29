import { elementById } from './elements';

const focusable = 'button, input, select, textarea, a[href], summary, [tabindex]';

function getFocusable(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(focusable)).filter(control =>
    control.tabIndex >= 0 && !control.matches(':disabled, input[type="radio"]:not(:checked)') && control.getClientRects().length > 0);
}

export function bindInspectorAccordions(inspector: HTMLElement) {
  for (const section of inspector.querySelectorAll<HTMLDetailsElement>('.inspector-section')) {
    const summary = section.querySelector('summary');
    const content = section.querySelector<HTMLElement>('.section-fields');
    if (!summary || !content) continue;

    let shouldFocus = false;
    summary.addEventListener('click', () => { shouldFocus = !section.open; });
    section.addEventListener('toggle', () => {
      if (!section.open || !shouldFocus) return;
      shouldFocus = false;
      const firstOption = getFocusable(content)[0];
      summary.scrollIntoView({ block: 'start', inline: 'nearest' });
      firstOption?.focus({ preventScroll: true });
    });
    content.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      section.open = false;
      summary.focus();
    });
  }
}

export function bindInspectorDrawer(inspector: HTMLElement) {
  const trigger = elementById('btn-inspector-open');
  const closeButton = elementById('btn-inspector-close');
  const backdrop = elementById('inspector-backdrop');
  const viewport = elementById('viewport-wrapper');
  const mobile = window.matchMedia('(max-width: 1023px)');
  let isOpen = false;

  function render() {
    const openOnMobile = mobile.matches && isOpen;
    inspector.toggleAttribute('data-drawer-open', openOnMobile);
    inspector.inert = mobile.matches && !openOnMobile;
    viewport.inert = openOnMobile;
    backdrop.hidden = !openOnMobile;
    trigger.setAttribute('aria-expanded', String(openOnMobile));
    if (openOnMobile) {
      inspector.setAttribute('role', 'dialog');
      inspector.setAttribute('aria-modal', 'true');
    } else {
      inspector.removeAttribute('role');
      inspector.removeAttribute('aria-modal');
    }
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    render();
    trigger.focus();
  }

  trigger.addEventListener('click', () => {
    if (!mobile.matches) return;
    isOpen = true;
    render();
    inspector.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
  });
  closeButton.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  inspector.addEventListener('keydown', event => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
    if (event.key !== 'Tab') return;
    const controls = getFocusable(inspector);
    const first = controls[0];
    const last = controls.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  mobile.addEventListener('change', () => {
    const hadFocusInside = inspector.contains(document.activeElement);
    isOpen = false;
    render();
    if (mobile.matches && hadFocusInside) trigger.focus();
    else if (!mobile.matches && document.activeElement === closeButton) {
      inspector.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    }
  });
  render();
}
