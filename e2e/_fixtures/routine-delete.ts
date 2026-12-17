import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen } from './boxes';
import type { DeleteDialogLayout } from './layout.domain';

export function readVisibleName(page: Page): Locator {
  return page.getByLabel('Name', { exact: true }).filter({ visible: true });
}

export function readRoutineLinks(page: Page): Locator {
  return page.getByRole('list', { name: 'Routines' }).getByRole('link');
}

export async function deleteOpenRoutine(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Delete routine' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
}

export async function readDeleteDialogLayout(
  page: Page,
  title: string
): Promise<DeleteDialogLayout> {
  const dialog = page.getByRole('dialog', { name: title });
  const parts = [
    dialog.getByText(title, { exact: true }),
    dialog.getByRole('button', { name: 'Delete', exact: true }),
    dialog.getByRole('button', { name: 'Cancel', exact: true }),
  ];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const dialogBox = await dialog.boundingBox();

  return {
    isDialogInsideScreen: await isInsideScreen(page, dialog),
    arePartsInsideDialog: boxes.every(box => isBoxWithin(box, dialogBox)),
    arePartsApart: hasNoOverlaps(boxes),
  };
}
