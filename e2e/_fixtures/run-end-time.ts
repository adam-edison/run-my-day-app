import type { Page } from '@playwright/test';

import { hasNoOverlaps, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';

export async function readRunEndTimeLayout(page: Page) {
  const card = page.getByRole('region', { name: 'Current step' });
  const stepCount = card.getByText(/^Step \d+ of \d+$/);
  const endTime = card.getByText(/^ends \d{1,2}:\d{2}$/);
  const boxes = await Promise.all([stepCount.boundingBox(), endTime.boundingBox()]);
  const [countBox, endBox] = boxes;
  const isOneLine =
    countBox !== null && endBox !== null && Math.abs(countBox.y - endBox.y) < countBox.height;

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isEndTimeOnScreen: await isInsideScreen(page, endTime),
    areApart: hasNoOverlaps(boxes),
    isOneLine,
    areTextsInsideTheirCard: await isEachInside(card.getByText(/./), card),
  };
}
