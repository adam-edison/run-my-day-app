import { copyTaskAsNumberedTasks } from '../apps/server/tests/_fixtures/task/many-tasks';
import { createAccount } from './_fixtures/account';
import { holdTaskAtBottomEdge, scrollDownUntilVisible } from './_fixtures/long-list';
import { dragTaskByTouch, dragTaskOnto, findTaskRows } from './_fixtures/manual-order';
import { createManualView, readServerOrder } from './_fixtures/manual-views';
import { addTask } from './_fixtures/routine-run';
import { openTask, readGroupedTask } from './_fixtures/step-groups';
import { chooseView } from './_fixtures/task-view-tools';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dropTaskAtTopEdge, pressAndReleaseTogether } from './_fixtures/touch';

test.use({ hasTouch: true });

test('3,000 tasks and 999 rows of History draw only the rows near the screen, and still scroll and move', async ({
  page,
  testPostgres,
}) => {
  test.setTimeout(120_000);
  const list = page.getByRole('list', { name: 'Tasks', exact: true });
  const rows = list.getByRole('listitem');
  await createAccount(page, 'long-lists@example.com');
  await addTask(page, { title: 'Seed task', status: 'ready' });
  await copyTaskAsNumberedTasks(testPostgres.settings, { sourceTitle: 'Seed task', count: 3000 });
  await createManualView(page, 'Long order', []);

  await test.step('the list of all tasks scrolls to its last task, stays there after Music, and scrolls back', async () => {
    await page.reload();
    await expect(list.getByRole('link', { name: 'Task 0001', exact: true })).toBeVisible({
      timeout: 20_000,
    });
    expect(await rows.count()).toBeLessThanOrEqual(40);
    const mostRows = await scrollDownUntilVisible(page, 'Task 3000');
    await expect(list.getByRole('link', { name: 'Task 3000', exact: true })).toBeInViewport();
    expect(mostRows).toBeLessThanOrEqual(45);
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeInViewport({ ratio: 1 });
    await page.getByRole('tab', { name: 'Music' }).click();
    await expect(page).toHaveURL('/library');
    await page.getByRole('tab', { name: 'Plan' }).click();
    await expect(list.getByRole('link', { name: 'Task 3000', exact: true })).toBeInViewport();
    await list.evaluate(scroller => {
      scroller.scrollTop = 0;
    });
    await expect(list.getByRole('link', { name: 'Task 0001', exact: true })).toBeInViewport();
  });

  await test.step('a task held at the bottom edge scrolls the list, and drops there', async () => {
    await chooseView(page, 'Long order');
    await holdTaskAtBottomEdge(page, 'Task 0005');
    expect(await rows.count()).toBeLessThanOrEqual(45);
    await page.mouse.up();
    await expect(page.getByRole('link', { name: 'Task 0005', exact: true })).toBeInViewport();
    await expect
      .poll(async () => (await readServerOrder(page, 'Long order')).indexOf('Task 0005'), {
        timeout: 20_000,
      })
      .toBeGreaterThan(40);
    expect(await readServerOrder(page, 'Long order')).toHaveLength(3000);
  });

  await test.step('a task moves by touch, and then from the middle to the top edge', async () => {
    await list.evaluate(scroller => {
      scroller.scrollTop = 0;
    });
    await expect(findTaskRows(page).first()).toHaveText(/^Task 0001/);
    await dragTaskByTouch(page, 'Task 0003', 'Task 0001');
    await expect(findTaskRows(page).first()).toHaveText(/^Task 0003/);
    await dropTaskAtTopEdge(page, 'Task 0030');
    await expect(findTaskRows(page).nth(0)).toHaveText(/^Task 0030/);
    await expect(findTaskRows(page).nth(1)).toHaveText(/^Task 0003/);
  });

  await test.step('a press and a release that arrive together keep every task movable', async () => {
    await pressAndReleaseTogether(page, 'Task 0001');
    await dragTaskOnto(page, 'Task 0001', 'Task 0030');
    await expect(findTaskRows(page).nth(0)).toHaveText(/^Task 0001/);
    await expect(findTaskRows(page).nth(1)).toHaveText(/^Task 0030/);
  });

  await test.step('History scrolls through 999 finished loops', async () => {
    const steps = [{ title: 'Jump', estimateSeconds: 1, loopCount: 999 }];
    const task = await addTask(page, { title: 'Workout', steps });
    await openTask(page, task);
    await completeAllSteps(page, 'Ready');
    await expect.poll(async () => (await readGroupedTask(page, task)).status).toBe('done');
    await page.goto('/history');
    await expect(page.getByText('Loop 999 of 999 finished', { exact: true })).toBeVisible({
      timeout: 20_000,
    });
    expect(await page.getByRole('listitem').count()).toBeLessThanOrEqual(40);
    await page.getByRole('list', { name: 'History' }).hover();
    await page.mouse.wheel(0, 100_000);
    await expect(page.getByText('Loop 1 of 999 finished', { exact: true })).toBeInViewport();
  });
});
