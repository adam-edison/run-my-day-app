import type { Page } from '@playwright/test';

const BAR_SELECTOR = '[role="tablist"][aria-label="Areas"]';

export async function startCountingBottomBarChanges(page: Page): Promise<void> {
  await page.evaluate(selector => {
    let isShown = document.querySelector(selector) !== null;
    document.body.dataset.bottomBarChanges = '0';
    new MutationObserver(() => {
      const isNowShown = document.querySelector(selector) !== null;
      if (isNowShown !== isShown) {
        isShown = isNowShown;
        document.body.dataset.bottomBarChanges = String(
          Number(document.body.dataset.bottomBarChanges) + 1
        );
      }
    }).observe(document.body, { childList: true, subtree: true });
  }, BAR_SELECTOR);
}

export async function readBottomBarChanges(page: Page): Promise<number> {
  return page.evaluate(() => Number(document.body.dataset.bottomBarChanges));
}
