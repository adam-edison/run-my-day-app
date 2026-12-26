import type { Page } from '@playwright/test';

export function readToastGaps(page: Page, message: string): Promise<number> {
  return page.evaluate(async text => {
    let gaps = 0;
    const end = Date.now() + 4000;

    while (Date.now() < end) {
      gaps += document.body.innerText.includes(text) ? 0 : 1;
      await new Promise(resolve => requestAnimationFrame(resolve));
    }

    return gaps;
  }, message);
}
