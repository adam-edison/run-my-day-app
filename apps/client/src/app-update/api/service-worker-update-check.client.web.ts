const CHECK_INTERVAL_MILLISECONDS = 60_000;

export function startServiceWorkerUpdateChecks(serviceWorkerUrl: string): void {
  const checkForUpdate = startServiceWorkerUpdateCheck.bind(undefined, serviceWorkerUrl);
  setInterval(checkForUpdate, CHECK_INTERVAL_MILLISECONDS);
  window.addEventListener('focus', checkForUpdate);
}

function startServiceWorkerUpdateCheck(serviceWorkerUrl: string): void {
  void checkServiceWorkerUpdate(serviceWorkerUrl);
}

async function checkServiceWorkerUpdate(serviceWorkerUrl: string): Promise<void> {
  if (!navigator.onLine) {
    return;
  }

  const isServerAnswering = await isServiceWorkerUrlAnswering(serviceWorkerUrl);
  if (!isServerAnswering) {
    return;
  }

  const registration = await navigator.serviceWorker.getRegistration();
  await registration?.update().catch(() => undefined);
}

async function isServiceWorkerUrlAnswering(serviceWorkerUrl: string): Promise<boolean> {
  try {
    const response = await fetch(serviceWorkerUrl, { cache: 'no-store' });
    return response.ok;
  } catch {
    return false;
  }
}
