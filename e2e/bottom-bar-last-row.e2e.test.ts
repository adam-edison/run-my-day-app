import { createAccount } from './_fixtures/account';
import { expectLastRowClearOfBottomBar } from './_fixtures/bottom-bar';
import { bottomEdge } from './_fixtures/layout';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const longTitle = 'Call the insurance company about the renewal letter and roadside cover';

test.describe('last row clear of the bottom bar', () => {
  test('scrolls the last task above the bottom bar on Tasks, keeps the bar hidden at the end, and shows the bar again after leaving a task', async ({
    page,
  }) => {
    await createAccount(page, 'last-task-row@example.com');
    const titleField = page.getByLabel('Task title');
    for (const title of ['Shower', 'Vitamins', 'Stretch']) {
      await titleField.fill(title);
      await titleField.press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await titleField.blur();
    const stretch = page.getByRole('link', { name: 'Stretch', exact: true });

    await expectLastRowClearOfBottomBar(page, stretch);

    await stretch.click();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
  });

  test('keeps the only task above the bottom bar when the Tasks page fits the screen', async ({
    page,
  }) => {
    await createAccount(page, 'one-task-row@example.com');
    await page.getByLabel('Task title').fill('Shower');
    await page.getByLabel('Task title').press('Enter');
    const shower = page.getByRole('link', { name: 'Shower', exact: true });
    await expect(shower).toBeVisible();
    const areas = page.getByRole('tablist', { name: 'Areas' });

    await expect(areas).toBeVisible();
    const barTop = (await areas.boundingBox())?.y ?? 0;
    expect(await bottomEdge(shower)).toBeLessThanOrEqual(barTop);
  });

  test('scrolls the last of twelve tasks, with a title that wraps, above the bottom bar', async ({
    page,
  }) => {
    await createAccount(page, 'long-task-list@example.com');
    for (let index = 1; index <= 11; index++) {
      await addTaskThroughApi(page, `Task ${index}`, 300);
    }
    await addTaskThroughApi(page, longTitle, 300);
    await page.reload();
    const lastRow = page.getByRole('link', { name: longTitle, exact: true });
    await expect(lastRow).toBeVisible();

    await expectLastRowClearOfBottomBar(page, lastRow);
  });

  test('scrolls the last routine above the bottom bar on Routines', async ({ page }) => {
    await createAccount(page, 'last-routine-row@example.com');
    for (const name of ['Morning', 'Workout', 'Cleaning', 'Reading', 'Evening', 'Bedtime']) {
      await addRoutineThroughApi(page, name, []);
    }
    await page.goto('/routines');
    const bedtime = page.getByRole('link', { name: 'Bedtime', exact: true });
    await expect(bedtime).toBeVisible();

    await expectLastRowClearOfBottomBar(page, bedtime);
  });

  test('scrolls the last entry above the bottom bar on History', async ({ page }) => {
    await createAccount(page, 'last-history-row@example.com');
    for (const title of ['Shower', 'Vitamins', 'Stretch', 'Read', 'Walk', 'Cook']) {
      await addTaskThroughApi(page, title, 300);
    }
    await page.goto('/history');
    const entries = page.getByRole('listitem');
    await expect(entries.first()).toBeVisible();

    await expectLastRowClearOfBottomBar(page, entries.last());
  });
});
