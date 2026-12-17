import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { PopupLayout } from './popup-layout.domain';

export async function readPopupLayout(page: Page, container: Locator): Promise<PopupLayout> {
  const parts = container.getByRole('menuitem').or(container.getByRole('button'));
  const boxes = await Promise.all((await parts.all()).map(part => part.boundingBox()));

  return {
    isOnScreen: await isInsideScreen(page, container),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInside:
      (await isEachInside(parts, container)) &&
      (await isEachInside(container.getByText(/./), container)),
    arePartsApart: boxes.length > 0 && hasNoOverlaps(boxes),
  };
}
