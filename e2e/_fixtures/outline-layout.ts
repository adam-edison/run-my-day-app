import type { Page } from '@playwright/test';

export async function readOutlineLayout(page: Page) {
  return page.evaluate(() => {
    const bar = document.querySelector(
      '[role="toolbar"][aria-label="Task actions"], [role="toolbar"][aria-label="Routine actions"]'
    );
    const dialog = document.querySelector('[role="dialog"][aria-label="Outline"]');
    const barRect = bar?.getBoundingClientRect();
    const dialogRect = dialog?.getBoundingClientRect();
    const barBox = barRect
      ? { left: barRect.left, top: barRect.top, right: barRect.right, bottom: barRect.bottom }
      : null;
    const dialogBox = dialogRect
      ? {
          left: dialogRect.left,
          top: dialogRect.top,
          right: dialogRect.right,
          bottom: dialogRect.bottom,
        }
      : null;
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      bar: barBox,
      dialog: dialogBox,
      barOverflow: bar ? bar.scrollWidth - bar.clientWidth : 0,
      dialogOverflow: dialog ? dialog.scrollWidth - (dialog as HTMLElement).clientWidth : 0,
    };
  });
}

export async function readPageShift(page: Page) {
  return page.evaluate(() => {
    const topBar = [...document.querySelectorAll('[role="button"][aria-label^="Back"]')]
      .map(element => element.getBoundingClientRect())
      .find(rect => rect.width > 0 && rect.height > 0);
    const bar = [
      ...document.querySelectorAll(
        '[role="toolbar"][aria-label="Task actions"],' +
          '[role="toolbar"][aria-label="Routine actions"]'
      ),
    ]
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
