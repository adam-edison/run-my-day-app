import { countTextLines, isEachInside, isPageInsideScreenWidth } from './_fixtures/boxes';
import { addRoutineThroughApi, addTaskWithStepsThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('included routine row fit', () => {
  test('keeps a long routine name and the longest totals on one line each at desktop and phone sizes', async ({
    page,
  }) => {
    const longName = 'Kitchen cleaning on gym days with a long meeting and the early train';
    const caption = 'Included routine · 99 steps · 23 h 59 min';
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const row = entries.getByRole('listitem', { name: longName });
    const stepSeconds = [...Array.from({ length: 98 }, () => 872), 884];
    await createAccount(page, 'included-routine-fit@example.com');
    const longTask = await addTaskWithStepsThroughApi(page, 'Deep clean', stepSeconds);
    const inner = await addRoutineThroughApi(page, longName, [{ taskId: longTask }]);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ routineId: inner }]);
    await page.goto('/routines/' + morning);

    await expect(row.getByLabel(`${longName}, ${caption}`)).toBeVisible();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await page.reload();
      await expect(row).toBeVisible();
      await expect.poll(() => countTextLines(row.getByText(longName))).toBe(1);
      await expect.poll(() => countTextLines(row.getByText(caption))).toBe(1);
      await expect.poll(() => isEachInside(row.getByText(/./), row)).toBe(true);
      await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
    }
  });
});
