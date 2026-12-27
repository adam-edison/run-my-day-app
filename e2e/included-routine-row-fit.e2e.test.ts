import { countTextLines, isEachInside, isPageInsideScreenWidth } from './_fixtures/boxes';
import { addRoutineThroughApi, addTaskWithStepsThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('included routine row fit', () => {
  test('keeps a long routine name on two lines beside the longest length on one line', async ({
    page,
  }) => {
    const longName = 'Kitchen cleaning on gym days with a long meeting and the early train';
    const length = '23 h 59 min';
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const row = entries.getByRole('listitem', { name: longName });
    const stepSeconds = [...Array.from({ length: 98 }, () => 872), 884];
    await createAccount(page, 'included-routine-fit@example.com');
    const longTask = await addTaskWithStepsThroughApi(page, 'Deep clean', stepSeconds);
    const inner = await addRoutineThroughApi(page, longName, [{ taskId: longTask }]);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ routineId: inner }]);
    await page.goto('/routines/' + morning);

    await expect(row.getByLabel(`${longName}, Included routine, ${length}`)).toBeVisible();

    await page.reload();
    await expect(row).toBeVisible();
    const name = row.getByText(longName);
    await expect.poll(async () => (await name.boundingBox())?.height).toBe(40);
    await expect.poll(() => countTextLines(row.getByText(length))).toBe(1);
    await expect.poll(() => isEachInside(row.getByText(/./), row)).toBe(true);
    await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
  });
});
