import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { DeleteDialogLayout, RoutineEditorErrorLayout } from './routine-delete.domain';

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

export async function readRoutineEditorErrorLayout(page: Page): Promise<RoutineEditorErrorLayout> {
  const parts = [
    page.getByRole('button', { name: 'Back to routines' }),
    page.getByRole('button', { name: 'Delete routine' }),
    page.getByLabel('Name', { exact: true }),
    page.getByRole('alert'),
  ];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const width = page.viewportSize()?.width ?? 0;

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideScreenWidth: boxes.every(
      box => box !== null && box.x >= 0 && box.x + box.width <= width
    ),
    arePartsApart: hasNoOverlaps(boxes),
  };
}
