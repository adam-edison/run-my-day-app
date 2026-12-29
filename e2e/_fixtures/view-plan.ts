import { expect, type Page } from '@playwright/test';

import { dayFromToday, toIsoDate } from './dates';
import { addTask } from './routine-run';
import { checkScreen } from './screen-fit';
import { chooseView } from './task-view-tools';

export async function checkViewPlan(
  page: Page,
  viewName: string,
  { taskOfToday, taskOfTomorrow }: { taskOfToday: string; taskOfTomorrow: string }
): Promise<void> {
  await addTask(page, {
    title: 'Move house',
    status: 'ready',
    steps: [{ title: 'Move house', estimateSeconds: 86_340 }],
    due: { date: toIsoDate(dayFromToday(1)), time: null, isOptional: false },
    repeat: {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'never' },
    },
  });
  await page.reload();
  await chooseView(page, viewName);
  const linkOfToday = page.getByRole('link', { name: `${taskOfToday}, overdue, ` });

  await checkScreen(page, 'the plan of a view as a week', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Plan' }).click();
    await expect(page.getByRole('radio', { name: 'Week' })).toBeChecked();
    await expect(page.getByRole('link', { name: taskOfTomorrow })).toBeVisible();
  });

  await checkScreen(page, 'the plan of a view as a month', async () => {
    await page.getByRole('radio', { name: 'Month' }).click();
    await expect(linkOfToday).toBeVisible();
  });

  await checkScreen(page, 'the plan of a view as a year', async () => {
    await page.getByRole('radio', { name: 'Year' }).click();
    await expect(linkOfToday).toBeVisible();
  });
  await page.getByRole('button', { name: 'Back', exact: true }).click();
}
