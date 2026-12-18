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
