import type { UpdatableRegistration } from '../app-update.domain';

const CHECK_INTERVAL_MILLISECONDS = 60_000;

export function startServiceWorkerUpdateChecks(
  serviceWorkerUrl: string,
  registration: UpdatableRegistration | undefined
): void {
  if (registration === undefined) {
    return;
  }

  const checkForUpdate = startServiceWorkerUpdateCheck.bind(
    undefined,
    serviceWorkerUrl,
    registration
  );
  setInterval(checkForUpdate, CHECK_INTERVAL_MILLISECONDS);
  window.addEventListener('focus', checkForUpdate);
}

function startServiceWorkerUpdateCheck(
  serviceWorkerUrl: string,
  registration: UpdatableRegistration
): void {
  void checkServiceWorkerUpdate(serviceWorkerUrl, registration);
}

async function checkServiceWorkerUpdate(
  serviceWorkerUrl: string,
  registration: UpdatableRegistration
): Promise<void> {
  if (!navigator.onLine) {
    return;
  }

  const isServerAnswering = await isServiceWorkerUrlAnswering(serviceWorkerUrl);
  if (!isServerAnswering) {
    return;
  }

  await registration.update();
}

async function isServiceWorkerUrlAnswering(serviceWorkerUrl: string): Promise<boolean> {
  try {
    const response = await fetch(serviceWorkerUrl, { cache: 'no-store' });
    return response.ok;
  } catch {
    return false;
  }
}
