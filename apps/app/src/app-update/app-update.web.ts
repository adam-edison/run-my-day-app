const SERVICE_WORKER_PATH = '/sw.js';
const SKIP_WAITING_MESSAGE = { type: 'SKIP_WAITING' };
const CHECK_INTERVAL_MILLISECONDS = 60_000;

type UpdateListener = () => void;

export function startAppUpdateChecks(onUpdateReady: UpdateListener): void {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  void startServiceWorkerChecks(onUpdateReady);
}

export async function updateApp(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration();
  const waitingWorker = registration?.waiting ?? null;

  if (waitingWorker === null) {
    window.location.reload();
    return;
  }

  waitingWorker.addEventListener('statechange', () => reloadWhenActivated(waitingWorker));
  waitingWorker.postMessage(SKIP_WAITING_MESSAGE);
}

async function startServiceWorkerChecks(onUpdateReady: UpdateListener): Promise<void> {
  const registration = await navigator.serviceWorker.register(SERVICE_WORKER_PATH);
  reportWaitingWorker(registration, onUpdateReady);
  registration.addEventListener('updatefound', () =>
    reportInstalledWorker(registration, onUpdateReady)
  );

  const checkForUpdate = () => void checkServiceWorkerUpdate(registration);
  setInterval(checkForUpdate, CHECK_INTERVAL_MILLISECONDS);
  window.addEventListener('focus', checkForUpdate);
}

function reportInstalledWorker(
  registration: ServiceWorkerRegistration,
  onUpdateReady: UpdateListener
): void {
  registration.installing?.addEventListener('statechange', () =>
    reportWaitingWorker(registration, onUpdateReady)
  );
}

function reportWaitingWorker(
  registration: ServiceWorkerRegistration,
  onUpdateReady: UpdateListener
): void {
  if (registration.waiting === null || registration.active === null) {
    return;
  }

  onUpdateReady();
}

async function checkServiceWorkerUpdate(registration: ServiceWorkerRegistration): Promise<void> {
  if (!navigator.onLine) {
    return;
  }

  await registration.update().catch(ignoreUnreachableServer);
}

function ignoreUnreachableServer(): void {}

function reloadWhenActivated(serviceWorker: ServiceWorker): void {
  if (serviceWorker.state === 'activated') {
    window.location.reload();
  }
}
