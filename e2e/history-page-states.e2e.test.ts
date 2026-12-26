import { createAccount } from './_fixtures/account';
import { bottomEdge } from './_fixtures/layout';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { readBox } from './_fixtures/boxes';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History page with a running routine', () => {
  test('keeps the last row clear of the bar of a running routine', async ({ page }) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    await createAccount(page, 'history-run-bar@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    for (let number = 1; number <= 11; number += 1) {
      await addTask(page, { title: `Task ${number}` });
    }
    await addRoutine(page, 'Morning routine', [shower]);
    await page.goto('/routines');
    await page.getByRole('button', { name: 'Start Morning routine' }).click();
    await page.getByRole('button', { name: 'Minimize routine' }).click();
    await page.getByRole('tab', { name: 'Progress' }).click();
    const runBar = page.getByRole('link', { name: /^Open the run of / });
    await expect(runBar).toBeVisible();
    await expect(rows.first()).toBeVisible();

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);

    await expect(rows.last()).toContainText('Shower');
    const runBarTop = (await readBox(runBar)).y;
    await expect.poll(() => bottomEdge(rows.last())).toBeLessThanOrEqual(runBarTop);
  });
});
