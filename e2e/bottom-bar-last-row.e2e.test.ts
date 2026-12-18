import { createAccount } from './_fixtures/account';
import { expectBarUsableUnderLastRow } from './_fixtures/bottom-bar';
import { bottomEdge } from './_fixtures/layout';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const longTitle = 'Call the insurance company about the renewal letter and roadside cover';
const tenTitles = Array.from({ length: 10 }, (_, index) => `Task ${index + 1}`);
const tenRoutines = Array.from({ length: 10 }, (_, index) => `Routine ${index + 1}`);

test.describe('last row clear of the bottom bar', () => {
  test('shows the bottom bar under the last of ten tasks at the end of Tasks, opens quick capture from it, and shows the bar again after leaving a task', async ({
    page,
  }) => {
    await createAccount(page, 'last-task-row@example.com');
    for (const title of tenTitles) {
      await addTaskThroughApi(page, title, 300);
    }
    await page.reload();
    const lastRow = page.getByRole('link', { name: 'Task 10', exact: true });
    await expect(lastRow).toBeVisible();

    await expectBarUsableUnderLastRow(page, lastRow);

    await lastRow.click();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toHaveCount(0);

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

  test('shows the bottom bar under the last of twelve tasks, with a title that wraps, at the end of Tasks', async ({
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

    await expectBarUsableUnderLastRow(page, lastRow);
  });

  test('shows the bottom bar under the last of ten routines at the end of Routines', async ({
    page,
  }) => {
    await createAccount(page, 'last-routine-row@example.com');
    for (const name of tenRoutines) {
      await addRoutineThroughApi(page, name, []);
    }
    await page.goto('/routines');
    const lastRow = page.getByRole('link', { name: 'Routine 10', exact: true });
    await expect(lastRow).toBeVisible();

    await expectBarUsableUnderLastRow(page, lastRow);
  });

  test('shows the bottom bar under the last entry for ten tasks at the end of History', async ({
    page,
  }) => {
    await createAccount(page, 'last-history-row@example.com');
    for (const title of tenTitles) {
      await addTaskThroughApi(page, title, 300);
    }
    await page.goto('/history');
    const entries = page.getByRole('listitem');
    await expect(entries.first()).toBeVisible();

    await expectBarUsableUnderLastRow(page, entries.last());
  });
});
