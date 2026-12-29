import { expect, type Page } from '@playwright/test';

import { checkScreen } from './screen-fit';

export async function checkViewPlan(
  page: Page,
  { taskOfToday, taskOfTomorrow }: { taskOfToday: string; taskOfTomorrow: string }
): Promise<void> {
  const linkOfToday = page.getByRole('link', { name: `${taskOfToday}, overdue, ` });

  await checkScreen(page, 'the plan of a view as a month', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Plan' }).click();
    await expect(page.getByRole('radio', { name: 'Month' })).toBeChecked();
    await expect(linkOfToday).toBeVisible();
  });

  await checkScreen(page, 'the plan of a view as a week', async () => {
    await page.getByRole('radio', { name: 'Week' }).click();
    await expect(page.getByRole('link', { name: taskOfTomorrow })).toBeVisible();
  });

  await checkScreen(page, 'the plan of a view as a year', async () => {
    await page.getByRole('radio', { name: 'Year' }).click();
    await expect(linkOfToday).toBeVisible();
  });
  await page.getByRole('button', { name: 'Back', exact: true }).click();
}
