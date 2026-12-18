import { createAccount } from './_fixtures/account';
import { copyTaskAsNumberedTasks } from '../apps/server/tests/_fixtures/task/many-tasks';
import { scrollDownUntilVisible } from './_fixtures/long-list';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, hasTouch: true });

test.describe('long task list', () => {
  test('draws only the rows near the screen of 3,000 tasks and scrolls to the last task and back to the first', async ({
    page,
    testPostgres,
  }) => {
    test.setTimeout(120_000);
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    const rows = list.getByRole('listitem');
    await createAccount(page, 'three-thousand-tasks@example.com');
    await page.getByLabel('Task title').fill('Seed task');
    await page.getByLabel('Task title').press('Enter');
    await expect(list.getByRole('link', { name: 'Seed task', exact: true })).toBeVisible();
    await copyTaskAsNumberedTasks(testPostgres.settings, { sourceTitle: 'Seed task', count: 3000 });

    const reloadedAt = Date.now();
    await page.reload();
    await expect(list.getByRole('link', { name: 'Task 0001', exact: true })).toBeVisible();

    expect(Date.now() - reloadedAt).toBeLessThan(2000);
    expect(await rows.count()).toBeLessThanOrEqual(40);

    const mostRows = await scrollDownUntilVisible(page, 'Task 3000');

    await expect(list.getByRole('link', { name: 'Task 3000', exact: true })).toBeInViewport();
    expect(mostRows).toBeLessThanOrEqual(40);

    await list.evaluate(scroller => {
      scroller.scrollTop = 0;
    });

    await expect(list.getByRole('link', { name: 'Task 0001', exact: true })).toBeInViewport();
    expect(await rows.count()).toBeLessThanOrEqual(40);
  });

  test('keeps typing in the add field and searching working with 3,000 tasks', async ({
    page,
    testPostgres,
  }) => {
    test.setTimeout(120_000);
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    const field = page.getByLabel('Task title');
    await createAccount(page, 'three-thousand-tasks-typing@example.com');
    await field.fill('Seed task');
    await field.press('Enter');
    await expect(list.getByRole('link', { name: 'Seed task', exact: true })).toBeVisible();
    await copyTaskAsNumberedTasks(testPostgres.settings, { sourceTitle: 'Seed task', count: 3000 });
    await page.reload();
    await expect(list.getByRole('link', { name: 'Task 0001', exact: true })).toBeVisible();

    await field.pressSequentially('Buy milk now');

    await expect(field).toHaveValue('Buy milk now');

    await page.getByLabel('Search tasks').pressSequentially('2999');

    await expect(list.getByRole('link', { name: 'Task 2999', exact: true })).toBeVisible();
    await expect(list.getByRole('listitem')).toHaveCount(1);
  });
});
