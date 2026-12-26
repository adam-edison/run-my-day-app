import type { Page } from '@playwright/test';

import {
  countTextLines,
  hasLevelCenters,
  hasNoOverlaps,
  isBoxLeftOf,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { PriorityMenuLayout } from './layout.domain';

export async function readPriorityMenuLayout(page: Page): Promise<PriorityMenuLayout> {
  const field = page.getByRole('button', { name: /^Priority, / });
  const menu = page.getByRole('menu', { name: 'Priority' });
  const items = menu.getByRole('menuitem');
  const itemList = await items.all();
  const boxes = await Promise.all(itemList.map(item => item.boundingBox()));
  const lineCounts = await Promise.all(itemList.map(countTextLines));
  const flagRows = await Promise.all(
    itemList.map(async item => {
      const flag = await item.locator('svg').first().boundingBox();
      const text = await item.getByText(/./).boundingBox();
      return isBoxLeftOf(flag, text) && hasLevelCenters([flag, text]);
    })
  );

  return {
    isFieldOnScreen: await isInsideScreen(page, field),
    isMenuOnScreen: await isInsideScreen(page, menu),
    areItemsInsideMenu: await isEachInside(items, menu),
    areItemsApart: hasNoOverlaps(boxes),
    isEachItemOnOneLine: lineCounts.every(count => count <= 1),
    isEachFlagBeforeItsText: flagRows.length > 0 && flagRows.every(Boolean),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}
