import { expect, type Page } from '@playwright/test';

import { checkScreen } from './screen-fit';
import { addRoutine } from './routine-run';
import { closeSheet, openLimit, openViews } from './task-view-tools';

export async function checkLimitOfOpenView(page: Page): Promise<void> {
  await checkScreen(page, 'the Limit sheet without a limit', async () => {
    const limits = await openLimit(page);
    await expect(limits.getByRole('radio', { name: 'No limit' })).toBeChecked();
  });

  await checkScreen(page, 'the Limit sheet with an error', async () => {
    await page.getByRole('radio', { name: 'Minutes' }).click();
    await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('');
    await expect(page.getByText('Use a number from 1 to 9999.')).toBeVisible();
  });

  await checkScreen(page, 'the steps that are longer than the limit', async () => {
    await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('1');
    await closeSheet(page);
    await expect(page.getByRole('heading', { name: "Won't fit" })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Raise limit to / })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  await checkScreen(
    page,
    'the view with a filter, a sort, the longest limit, and Reset',
    async () => {
      await openLimit(page);
      await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('9999');
      await closeSheet(page);
      await expect(page.getByRole('button', { name: '9999 min' })).toBeVisible();
      await expect(page.getByText('All changes saved')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();
    }
  );

  await checkScreen(page, 'the menu of the Tasks page for a view with a limit', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Limit, 9999 min' })).toBeVisible();
  });
  await page.keyboard.press('Escape');
}

export async function checkViewDeletion(
  page: Page,
  viewName: string,
  routineNames: string[]
): Promise<void> {
  await checkScreen(page, 'the question before a view is deleted', async () => {
    await page.reload();
    await openDeletion(page, viewName);
    await expect(page.getByText(/^This also removes the view/)).toBeHidden();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();
  const taskViewId = await readViewId(page, viewName);

  for (const name of routineNames) {
    await addRoutine(page, name, [{ taskViewId }]);
  }

  await checkScreen(page, 'the question before a view of two routines is deleted', async () => {
    await page.reload();
    await openDeletion(page, viewName);
    await expect(page.getByText(/^This also removes the view from the routines/)).toBeVisible();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();
}

async function openDeletion(page: Page, viewName: string): Promise<void> {
  const views = await openViews(page);
  await views.getByRole('button', { name: `More for ${viewName}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByRole('dialog', { name: 'Delete this view?' })).toBeVisible();
}

async function readViewId(page: Page, viewName: string): Promise<string> {
  const headers = { 'X-CSRF-Token': 'orpc' };
  const listed = await page.request.get('/api/task-views', { headers });
  const views = (await listed.json()) as { id: string; name: string }[];
  return views.find(view => view.name === viewName)?.id ?? '';
}
