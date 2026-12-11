import { onTestFinished, vi } from 'vitest';

export function installBrowserWindow(): void {
  function restoreWindow(): void {
    vi.unstubAllGlobals();
  }

  vi.stubGlobal('window', {});
  onTestFinished(restoreWindow);
}
