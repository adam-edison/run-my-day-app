import { expect, type Page } from '@playwright/test';

import { dayFromToday, toIsoDate } from './dates';
import { addRoutine, addTask } from './routine-run';
import { checkScreen } from './screen-fit';
import { chooseView, closeSheet, openLimit, openViews } from './task-view-tools';

export async function checkLimitOfOpenView(page: Page, viewName: string): Promise<void> {
  const withinLimit = page.getByRole('heading', { name: 'Within the limit' });
  const afterLimit = page.getByRole('heading', { name: 'After the limit' });
  const notDue = page.getByRole('heading', { name: 'Not due yet' });
  const longName = `Paint ${'all the walls of the garden house '.repeat(8)}`.slice(0, 200).trim();

  await checkScreen(page, 'the Limit sheet without a limit', async () => {
    const limits = await openLimit(page);
    await expect(limits.getByRole('radio', { name: 'No limit' })).toBeChecked();
  });

  await checkScreen(page, 'the Limit sheet with an error', async () => {
    await page.getByRole('radio', { name: 'Minutes' }).click();
    await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('');
    await expect(page.getByText('Use a number from 1 to 9999.')).toBeVisible();
  });

  await checkScreen(
    page,
    'the steps with the longest names that are longer than the limit',
    async () => {
      await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('1');
      await closeSheet(page);
      await expect(page.getByText('All changes saved')).toBeVisible();
      const due = { date: toIsoDate(dayFromToday(3)), time: null, isOptional: false };
      const steps = [{ title: `${longName}s`.slice(-200), estimateSeconds: 86_399 }];
      await addTask(page, { title: longName, status: 'ready', steps, due });
      await page.reload();
      await chooseView(page, viewName);
      await expect(page.getByRole('heading', { name: 'Longer than the limit' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Raise limit to / })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Split / })).toBeVisible();
    }
  );

  await checkScreen(
    page,
    'the tasks within a limit of 1 task, after it, and not due yet',
    async () => {
      await openLimit(page);
      await page.getByRole('radio', { name: 'Tasks' }).click();
      await closeSheet(page);
      await expect(withinLimit).toBeVisible();
      await expect(afterLimit).toBeVisible();
      await expect(page.getByText('All changes saved')).toBeVisible();
      await notDue.scrollIntoViewIfNeeded();
      await expect(notDue).toBeInViewport();
    }
  );

  await checkScreen(
    page,
    'the longest due date and time of a task in a view with a limit',
    async () => {
      const steps = [{ title: 'Paint the walls', estimateSeconds: 86_399 }];
      const due = { date: toIsoDate(dayFromToday(-400)), time: '23:45', isOptional: false };
      await addTask(page, { title: 'Paint the walls', status: 'ready', steps, due });
      await page.reload();
      await chooseView(page, viewName);
      await openLimit(page);
      await page.getByRole('radio', { name: 'Minutes' }).click();
      await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('1440');
      await closeSheet(page);
      const longestTask = page.getByRole('link', { name: /^Paint the walls, .*, overdue, 23 h/ });
      await longestTask.scrollIntoViewIfNeeded();
      await expect(longestTask).toBeInViewport();
      await expect(page.getByText('All changes saved')).toBeVisible();
    }
  );

  await checkScreen(
    page,
    'the view with a filter, a sort, the longest limit with its use, and Reset',
    async () => {
      await openLimit(page);
      await page.getByRole('textbox', { name: 'Limit', exact: true }).fill('9999');
      await closeSheet(page);
      await expect(page.getByRole('button', { name: '9999 min' })).toBeVisible();
      const longestUse = page.getByText(/ 59 s of 9999 min$/);
      await longestUse.scrollIntoViewIfNeeded();
      await expect(longestUse).toBeInViewport();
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
    await expect(page.getByText(/^This also takes the view out/)).toBeHidden();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();
  const taskViewId = await readViewId(page, viewName);

  for (const name of routineNames) {
    await addRoutine(page, name, [{ taskViewId }]);
  }

  await checkScreen(page, 'the question before a view of two routines is deleted', async () => {
    await page.reload();
    await openDeletion(page, viewName);
    await expect(page.getByText(/^This also takes the view out of the routines/)).toBeVisible();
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
