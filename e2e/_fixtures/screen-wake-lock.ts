import type { Page } from '@playwright/test';

import type { ScreenWakeLockMode, WatchedPage } from './screen-wake-lock.domain';

export async function watchScreenWakeLocks(page: Page, mode: ScreenWakeLockMode): Promise<void> {
  if (mode === 'allowed') {
    await allowScreenWakeLocks(page);
  }

  await page.addInitScript(startMode => {
    const watched = window as unknown as WatchedPage;
    watched.screenWakeLocks = [];
    if (startMode === 'missing') {
      Reflect.deleteProperty(Navigator.prototype, 'wakeLock');
      return;
    }

    const browserLock = navigator.wakeLock;
    const request = browserLock.request.bind(browserLock);
    browserLock.request = async type => {
      const sentinel = await request(type);
      watched.screenWakeLocks.push(sentinel);
      return sentinel;
    };
  }, mode);
}

export async function allowScreenWakeLocks(page: Page): Promise<void> {
  await page.context().grantPermissions(['screen-wake-lock']);
}

export function countHeldScreenWakeLocks(page: Page): Promise<number> {
  return page.evaluate(
    () => (window as unknown as WatchedPage).screenWakeLocks.filter(lock => !lock.released).length
  );
}

export function countTakenScreenWakeLocks(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as WatchedPage).screenWakeLocks.length);
}

export async function hidePage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    const locks = (window as unknown as WatchedPage).screenWakeLocks;
    await Promise.all(locks.map(lock => lock.release()));
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

export async function showPage(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
