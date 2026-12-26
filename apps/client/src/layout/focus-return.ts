let menuTrigger: HTMLElement | null = null;

export function keepMenuTrigger(trigger: unknown): void {
  menuTrigger = trigger as HTMLElement;
}

export function readDialogOpener(): HTMLElement | null {
  const focused = globalThis.document.activeElement as HTMLElement | null;
  const isInMenu = focused?.closest('[role="menu"]') != null;
  return isInMenu ? menuTrigger : focused;
}

export function returnLostFocus(opener: HTMLElement | null): void {
  const { activeElement, body } = globalThis.document;

  if (activeElement === body) {
    opener?.focus();
  }
}
