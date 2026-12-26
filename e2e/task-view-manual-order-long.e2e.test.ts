import { copyTaskAsNumberedTasks } from '../apps/server/tests/_fixtures/task/many-tasks';
import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { findTaskRows } from './_fixtures/manual-order';
import { createManualView, readServerOrder } from './_fixtures/manual-views';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { chooseView } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test.describe('a long manual task view', () => {
  test('draws only the rows near the screen of 3,000 tasks, scrolls while a task is held at the bottom edge, and drops the task there', async ({
    page,
    testPostgres,
  }, testInfo) => {
    test.setTimeout(120_000);
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    await createAccount(page, 'manual-order-long@example.com');
    await addTask(page, { title: 'Seed task', status: 'ready' });
    await copyTaskAsNumberedTasks(testPostgres.settings, { sourceTitle: 'Seed task', count: 3000 });
    await createManualView(page, 'Long order', []);
    await page.reload();
    await chooseView(page, 'Long order');
    await expect(findTaskRows(page).first()).toHaveText(/^Task 0001/);
    expect(await list.getByRole('listitem').count()).toBeLessThanOrEqual(45);

    const listBox = await readBox(list);
    const bottom = listBox.y + listBox.height;
    const handle = await readBox(page.getByLabel('Move Task 0005', { exact: true }));
    const x = handle.x + handle.width / 2;
    await page.mouse.move(x, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, bottom - 10, { steps: 10 });
    await expect
      .poll(() => list.evaluate(scroller => scroller.scrollTop), { timeout: 15_000 })
      .toBeGreaterThan(2000);
    expect(await list.getByRole('listitem').count()).toBeLessThanOrEqual(45);

    await savePullRequestScreenshot(page, testInfo, '04-list-scrolls-at-the-edge');
    await page.mouse.move(x, listBox.y + listBox.height / 2, { steps: 5 });
    const stopped = await list.evaluate(scroller => scroller.scrollTop);
    await page.waitForTimeout(500);
    expect(await list.evaluate(scroller => scroller.scrollTop)).toBe(stopped);
    await page.mouse.up();

    await expect(page.getByRole('link', { name: 'Task 0005', exact: true })).toBeInViewport();
    await expect
      .poll(async () => (await readServerOrder(page, 'Long order')).indexOf('Task 0005'), {
        timeout: 20_000,
      })
      .toBeGreaterThan(40);
    const order = await readServerOrder(page, 'Long order');
    expect(order).toHaveLength(3000);
    expect(order.slice(0, 5)).toEqual([
      'Task 0001',
      'Task 0002',
      'Task 0003',
      'Task 0004',
      'Task 0006',
    ]);
  });
});
