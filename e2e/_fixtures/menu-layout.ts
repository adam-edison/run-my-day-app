import type { Page } from '@playwright/test';

import { isBoxWithin, isEachInside, isInsideScreen } from './boxes';
import type { MenuLayout } from './layout.domain';

export async function readMenuLayout(page: Page, name: string): Promise<MenuLayout> {
  const menu = page.getByRole('menu', { name });
  const focusedItem = await menu.locator(':focus').boundingBox();
  const menuBox = await menu.boundingBox();

  return {
    isMenuOnScreen: await isInsideScreen(page, menu),
    areItemsInsideMenu: await isEachInside(menu.getByRole('menuitem'), menu),
    isFocusedItemInsideMenu: isBoxWithin(focusedItem, menuBox),
  };
}
