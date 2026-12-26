import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen } from './boxes';
import type { ConfirmationDialogLayout } from './routine-archive.domain';
import { chooseInEditorMenu } from './editor-menu';

export function readVisibleName(page: Page): Locator {
  return page.getByLabel('Name', { exact: true }).filter({ visible: true });
}

export function readRoutineLinks(page: Page): Locator {
  return page.getByRole('list', { name: 'Routines' }).getByRole('link');
}

export async function archiveOpenRoutine(page: Page): Promise<void> {
  await chooseInEditorMenu(page, 'Archive routine');
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
}

export async function readConfirmationDialogLayout(
  page: Page,
  title: string,
  confirmLabel: string
): Promise<ConfirmationDialogLayout> {
  const dialog = page.getByRole('dialog', { name: title });
  const parts = [
    dialog.getByText(title, { exact: true }),
    dialog.getByRole('button', { name: confirmLabel, exact: true }),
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
