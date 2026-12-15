import { Workbox } from 'workbox-window';

import type { AppUpdateInterface } from '../app-update.domain';
import { startServiceWorkerUpdateChecks } from './service-worker-update-check.client.web';

const SERVICE_WORKER_URL = '/sw.js';

export class AppUpdateClient implements AppUpdateInterface {
  private hasWaitingUpdate = false;
  private isStarted = false;
  private readonly listeners = new Set<() => void>();

  start(): void {
    if (this.isStarted || !('serviceWorker' in navigator)) {
      return;
    }

    this.isStarted = true;
    const workbox = new Workbox(SERVICE_WORKER_URL);
    workbox.addEventListener('waiting', () => this.showUpdate(workbox));
    workbox
      .register({ immediate: true })
      .then(registration => startServiceWorkerUpdateChecks(SERVICE_WORKER_URL, registration))
      .catch(() => undefined);
  }

  isUpdateWaiting(): boolean {
    return this.hasWaitingUpdate;
  }

  subscribe(onChange: () => void): () => void {
    this.listeners.add(onChange);
    return () => this.listeners.delete(onChange);
  }

  async reloadIntoNewBuild(): Promise<void> {
    const registration = await navigator.serviceWorker.getRegistration();
    const waitingWorker = registration?.waiting;

    if (!waitingWorker) {
      window.location.reload();
      return;
    }

    waitingWorker.addEventListener('statechange', () => reloadWhenActivated(waitingWorker));
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  }

  async reloadIntoSupportedBuild(): Promise<void> {
    const registration = await readServiceWorkerRegistration();
    if (registration === undefined) {
      window.location.reload();
      return;
    }

    await registration.update();
    await waitForInstalledWorker(registration);
    await this.reloadIntoNewBuild();
  }

  private showUpdate(workbox: Workbox): void {
    workbox.addEventListener('controlling', event => reloadAfterUpdate(event.isUpdate));
    this.hasWaitingUpdate = true;
    this.listeners.forEach(listener => listener());
  }
}

function reloadAfterUpdate(isUpdate: boolean | undefined): void {
  if (!isUpdate) {
    return;
  }

  window.location.reload();
}

function reloadWhenActivated(worker: ServiceWorker): void {
  if (worker.state !== 'activated') {
    return;
  }

  window.location.reload();
}

function readServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator)) {
    return Promise.resolve(undefined);
  }

  return navigator.serviceWorker.getRegistration();
}

function waitForInstalledWorker(registration: ServiceWorkerRegistration): Promise<void> {
  const installingWorker = registration.installing;
  if (installingWorker === null) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    installingWorker.addEventListener('statechange', () =>
      finishInstallWait(installingWorker, resolve, reject)
    );
  });
}

function finishInstallWait(
  installingWorker: ServiceWorker,
  resolve: () => void,
  reject: (error: Error) => void
): void {
  if (installingWorker.state === 'installed') {
    resolve();
    return;
  }

  if (installingWorker.state === 'redundant') {
    reject(new Error('The new service worker did not install'));
  }
}
