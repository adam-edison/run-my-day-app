import type { Page } from '@playwright/test';

const HEALTH_PATH = '**/rpc/health';

const SET_VISIBILITY =
  'const setVisibility = state => {' +
  "Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });" +
  "Object.defineProperty(document, 'hidden', { configurable: true, " +
  "get: () => state === 'hidden' });" +
  "document.dispatchEvent(new Event('visibilitychange'));" +
  '};';

const RETURN_TO_FOREGROUND = `${SET_VISIBILITY} setVisibility('hidden'); setVisibility('visible');`;

export async function stopHealthAnswers(page: Page): Promise<void> {
  await page.route(HEALTH_PATH, () => undefined);
}

export async function answerHealthWithError(page: Page): Promise<void> {
  await page.route(HEALTH_PATH, route => route.fulfill({ status: 503, body: 'Unavailable' }));
}

export async function restoreHealthAnswers(page: Page): Promise<void> {
  await page.unroute(HEALTH_PATH);
}

export async function returnToForeground(page: Page): Promise<void> {
  await page.evaluate(RETURN_TO_FOREGROUND);
}
