export function bindActionPopover(
  trigger: HTMLElement, panel: HTMLElement, initialFocus = 'button:not(:disabled), input:not(:disabled)',
) {
  function close(restoreFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  }

  trigger.addEventListener('click', () => {
    if (trigger.getAttribute('aria-disabled') === 'true') return;
    if (!panel.hidden) {
      close();
      return;
    }
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    panel.querySelector<HTMLElement>(initialFocus)?.focus();
  });
  document.addEventListener('click', event => {
    if (!(event.target instanceof Node)) return;
    if (!panel.contains(event.target) && !trigger.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      close(true);
    }
  });
  document.addEventListener('focusin', event => {
    if (event.target instanceof Node && !panel.contains(event.target) && !trigger.contains(event.target)) close();
  });
  return close;
}
