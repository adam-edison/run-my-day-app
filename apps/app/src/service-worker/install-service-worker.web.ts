const SERVICE_WORKER_PATH = '/sw.js';

export function installServiceWorker(): void {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  void navigator.serviceWorker.register(SERVICE_WORKER_PATH);
}
