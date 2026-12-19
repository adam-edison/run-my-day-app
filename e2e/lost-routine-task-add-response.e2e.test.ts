import { loseNextResponse } from './_fixtures/lost-response';
import { openAddPicker, openEmptyRoutine, openTasksPage } from './_fixtures/routines';
import { readTaskTitlesThroughApi, recordOperationIds } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const CREATE_URL = '**/rpc/tasks/create';

test.describe('a routine editor task add whose response is lost', () => {
  test('adds a task once when the create response is lost after the server saved it', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-once@example.com');
    const operationIds = recordOperationIds(page, '/rpc/tasks/create');

    await openAddPicker(page);
    await loseNextResponse(page, CREATE_URL);
    await field.fill('Pack gym bag');
    await field.press('Enter');

    await expect(entries).toHaveText([/Pack gym bag/]);
    await expect.poll(() => readTaskTitlesThroughApi(page)).toEqual(['Pack gym bag']);

    await page.unroute(CREATE_URL);
    await expect.poll(() => readTaskTitlesThroughApi(page)).toEqual(['Pack gym bag']);
    expect(operationIds).toHaveLength(1);

    await page.reload();
    await expect(entries).toHaveText([/Pack gym bag/]);

    await openTasksPage(page);
    await expect(page.getByRole('link', { name: 'Pack gym bag', exact: true })).toHaveCount(1);
  });

  test('adds a second task with the same title after the first was sent', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    await openEmptyRoutine(page, 'lost-routine-add-second@example.com');
    const operationIds = recordOperationIds(page, '/rpc/tasks/create');

    await openAddPicker(page);
    await field.fill('Pack gym bag');
    await field.press('Enter');
    await expect(entries).toHaveText([/Pack gym bag/]);
    await expect.poll(() => readTaskTitlesThroughApi(page)).toEqual(['Pack gym bag']);

    await openAddPicker(page);
    await field.fill('Pack gym bag');
    await field.press('Enter');
    await expect(entries).toHaveText([/Pack gym bag/, /Pack gym bag/]);

    await expect
      .poll(() => readTaskTitlesThroughApi(page))
      .toEqual(['Pack gym bag', 'Pack gym bag']);
    expect(operationIds).toHaveLength(2);
    expect(operationIds[1]).not.toBe(operationIds[0]);

    await openTasksPage(page);
    await expect(page.getByRole('link', { name: 'Pack gym bag', exact: true })).toHaveCount(2);
  });
});
