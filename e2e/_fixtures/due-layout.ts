import type { Locator, Page } from '@playwright/test';

import { dueDateDialog } from './due';
import { hasLevelCenters, hasNoOverlaps } from './boxes';
import type { DueDialogScroll } from './due-layout.domain';

export async function readDueDialogScroll(
  page: Page,
  anchor: Locator = dueDateDialog(page).getByRole('group', { name: 'Calendar' })
): Promise<DueDialogScroll> {
  const dialog = dueDateDialog(page);
  const edges = await anchor.evaluate(part => {
    let middle = part.parentElement;
    while (middle !== null && !['auto', 'scroll'].includes(getComputedStyle(middle).overflowY)) {
      middle = middle.parentElement;
    }
    const frame = middle?.parentElement;
    if (middle === null || frame === null || frame === undefined) {
      return { isMiddleScrolling: false, isTopShadowShown: false, isBottomShadowShown: false };
    }
    const box = middle.getBoundingClientRect();
    const shadows = Array.from(frame.children)
      .filter(child => getComputedStyle(child).boxShadow !== 'none')
      .map(child => child.getBoundingClientRect());
    return {
      isMiddleScrolling: middle.scrollHeight > middle.clientHeight,
      isTopShadowShown: shadows.some(shadow => Math.abs(shadow.top - box.top) <= 2),
      isBottomShadowShown: shadows.some(shadow => Math.abs(shadow.bottom - box.bottom) <= 2),
    };
  });
  const arrows = await dialog.getByRole('button', { name: 'Scroll to the bottom' }).count();
  return { ...edges, isScrollArrowShown: arrows > 0 };
}

export async function isShownInDialogMiddle(part: Locator): Promise<boolean> {
  return part.evaluate(element => {
    let middle = element.parentElement;
    while (middle !== null && !['auto', 'scroll'].includes(getComputedStyle(middle).overflowY)) {
      middle = middle.parentElement;
    }
    const box = element.getBoundingClientRect();
    const shown = middle?.getBoundingClientRect();
    return shown !== undefined && box.top >= shown.top - 1 && box.bottom <= shown.bottom + 1;
  });
}

export async function hasDateButtonsInOneRow(page: Page): Promise<boolean> {
  const buttons = dueDateDialog(page)
    .getByRole('toolbar', { name: 'Date shortcuts' })
    .getByRole('button');
  const boxes = await Promise.all((await buttons.all()).map(button => button.boundingBox()));
  return boxes.length === 4 && hasLevelCenters(boxes) && hasNoOverlaps(boxes);
}
