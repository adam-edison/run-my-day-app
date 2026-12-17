import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen, isPageInsideScreenWidth } from './boxes';

export interface InboxRowLayout {
  isRowOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideRow: boolean;
  arePartsApart: boolean;
}

export interface InboxRowParts {
  row: Locator;
  parts: Locator[];
}

export async function readInboxRowLayout(
  page: Page,
  { row, parts }: InboxRowParts
): Promise<InboxRowLayout> {
  await row.scrollIntoViewIfNeeded();
  const rowBox = await row.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));

  return {
    isRowOnScreen: await isInsideScreen(page, row),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideRow: boxes.every(box => isBoxWithin(box, rowBox)),
    arePartsApart: hasNoOverlaps(boxes),
  };
}

export async function readDialogFit(page: Page, dialog: Locator): Promise<boolean> {
  const parts = await dialog.getByRole('button').all();
  const dialogBox = await dialog.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const isOnScreen = await isInsideScreen(page, dialog);
  return isOnScreen && boxes.every(box => isBoxWithin(box, dialogBox));
}
