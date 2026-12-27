import type { Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isInsideScreen } from './boxes';
import type { ConfirmationDialogLayout } from './routine-archive.domain';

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
