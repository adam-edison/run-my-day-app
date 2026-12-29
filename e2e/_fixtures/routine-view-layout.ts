import { expect, type Page } from '@playwright/test';

import { createManualView } from './manual-views';
import { addRoutine } from './routine-run';
import { openAddPicker } from './routines';
import { checkScreen } from './screen-fit';

export async function checkViewsInRoutine(page: Page, longName: string): Promise<void> {
  const viewId = await createManualView(page, longName, []);
  await createManualView(page, 'Home', []);
  const routineId = await addRoutine(page, 'Views only', [{ taskViewId: viewId }]);
  const picker = page.getByRole('dialog', { name: 'Add to Views only' });

  await checkScreen(page, 'a routine with a view that has a long name', async () => {
    await page.goto(`/routines/${routineId}`);
    const row = page.getByRole('link', { name: `${longName}, Task view` });
    await expect(row).toBeVisible();
  });

  await checkScreen(page, 'the views in the page to add to a routine', async () => {
    await openAddPicker(page);
    await expect(picker.getByText('Task views', { exact: true })).toBeAttached();
    await page.getByRole('combobox', { name: 'Task, routine, or view' }).fill(longName);
    await expect(picker.getByRole('option', { name: `Add ${longName}` })).toBeVisible();
  });

  await checkScreen(page, 'the Tasks page opened from the row of a view', async () => {
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: `${longName}, Task view` }).click();
    await expect(page.getByRole('button', { name: `View, ${longName}` })).toBeVisible();
  });
}
