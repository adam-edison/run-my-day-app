import { onTestFinished, vi } from 'vitest';

export function stubPageReload(): string[] {
  const pageReloads: string[] = [];
  vi.stubGlobal('window', { location: { reload: () => pageReloads.push('reload') } });
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return pageReloads;
}

export function stubServiceWorkerRegistration(registration: object | undefined): void {
  const serviceWorker = { getRegistration: async () => registration };
  vi.stubGlobal('navigator', { serviceWorker });
}
