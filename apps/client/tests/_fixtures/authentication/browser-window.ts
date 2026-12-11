import { onTestFinished, vi } from 'vitest';

export function installBrowserWindow(): void {
  vi.stubGlobal('window', {});
  onTestFinished(restoreWindow);
}

function restoreWindow(): void {
  vi.unstubAllGlobals();
}
