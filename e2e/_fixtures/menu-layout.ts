import type { Page } from '@playwright/test';

import { isEachInside, isInsideScreen } from './boxes';
import type { MenuLayout } from './layout.domain';

export async function readMenuLayout(page: Page, name: string): Promise<MenuLayout> {
  const menu = page.getByRole('menu', { name });

  return {
    isMenuOnScreen: await isInsideScreen(page, menu),
    areItemsInsideMenu: await isEachInside(menu.getByRole('menuitem'), menu),
    isFocusedItemOnScreen: await isInsideScreen(page, menu.locator(':focus')),
  };
}
