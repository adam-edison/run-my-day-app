import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { UpdateBarLayout } from './update-bar-fit.domain';

export async function readUpdateBarLayout(page: Page, neighbor: Locator): Promise<UpdateBarLayout> {
  const bar = page.getByRole('status').filter({ hasText: 'A new version of Run My Day is ready.' });
  const parts = [
    bar.getByText('A new version of Run My Day is ready.'),
    bar.getByRole('button', { name: 'Click Here to Update' }),
  ];
  const barBox = await bar.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));

  return {
    isBarOnScreen: await isInsideScreen(page, bar),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideBar: boxes.every(box => isBoxWithin(box, barBox)),
    isBarApartFromNeighbor: hasNoOverlaps([barBox, await neighbor.boundingBox()]),
  };
}
