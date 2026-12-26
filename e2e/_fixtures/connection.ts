import type { Page } from '@playwright/test';

const SET_VISIBILITY =
  'const setVisibility = state => {' +
  "Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });" +
  "Object.defineProperty(document, 'hidden', { configurable: true, " +
  "get: () => state === 'hidden' });" +
  "document.dispatchEvent(new Event('visibilitychange'));" +
  '};';

const RETURN_TO_FOREGROUND = `${SET_VISIBILITY} setVisibility('hidden'); setVisibility('visible');`;

export async function returnToForeground(page: Page): Promise<void> {
  await page.evaluate(RETURN_TO_FOREGROUND);
}
