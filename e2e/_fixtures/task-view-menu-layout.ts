import { expect, type Locator, type Page } from '@playwright/test';

import { isInsideScreen } from './boxes';
import { readTaskViewsLayout } from './task-view-layout';

export async function checkLongNameLayout(
  page: Page,
  list: Locator,
  openList: () => Promise<void>
): Promise<void> {
  const moreButton = list.getByRole('button', { name: /^More for / });
  const longRow = list.getByRole('button', { name: 'A'.repeat(200), exact: true });
  const renameDialog = page.getByRole('dialog', { name: 'Rename view' });
  const nameField = renameDialog.getByLabel('Name');
  const problem = renameDialog.getByText('Enter a name.');
  const saveButton = renameDialog.getByRole('button', { name: 'Save' });
  const deleteDialog = page.getByRole('dialog', { name: 'Delete this view?' });

  await openList();
  await expect
    .poll(() =>
      readTaskViewsLayout(page, {
        parts: [longRow, moreButton],
        list,
        rows: list.getByRole('button').filter({ hasText: /\S/ }),
      })
    )
    .toEqual({
      arePartsOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsApart: true,
      isEachViewRowOnOneLine: true,
      areViewRowsApart: true,
      areViewRowsInsideTheList: true,
    });

  await moreButton.click();
  await expect.poll(() => isInsideScreen(page, page.getByRole('menu'))).toBe(true);
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect.poll(() => isInsideScreen(page, deleteDialog)).toBe(true);
  await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(deleteDialog).toBeHidden();

  await openList();
  await moreButton.click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await nameField.fill('');
  await saveButton.click();
  await expect(problem).toBeVisible();
  await expect
    .poll(() =>
      readTaskViewsLayout(page, {
        parts: [renameDialog],
        list: renameDialog,
        rows: problem,
      })
    )
    .toMatchObject({ arePartsOnScreen: true, areViewRowsInsideTheList: true });
  await renameDialog.getByRole('button', { name: 'Close' }).click();
  await expect(renameDialog).toBeHidden();
}
