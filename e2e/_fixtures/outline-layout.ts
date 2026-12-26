import type { Page } from '@playwright/test';

export async function readPageShift(page: Page) {
  return page.evaluate(() => {
    const topBar = [...document.querySelectorAll('[role="button"][aria-label^="Back"]')]
      .map(element => element.getBoundingClientRect())
      .find(rect => rect.width > 0 && rect.height > 0);
    const bar = [...document.querySelectorAll('[role="tablist"][aria-label="Areas"]')]
      .map(element => element.getBoundingClientRect())
      .find(rect => rect.width > 0 && rect.height > 0);
    const unexpectedScrolls = [...document.querySelectorAll('*')]
      .filter(element => element.scrollTop > 0)
      .filter(element => !['auto', 'scroll'].includes(getComputedStyle(element).overflowY))
      .map(element => element.tagName);
    return {
      unexpectedScrolls,
      scrolls: [window.scrollY, document.body.scrollTop, document.documentElement.scrollTop],
      topBarTop: topBar?.top ?? null,
      barBottom: bar?.bottom ?? null,
      height: window.innerHeight,
    };
  });
}
