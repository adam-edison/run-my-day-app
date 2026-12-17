import { loseNextResponse } from './_fixtures/lost-response';
import { readServerTasks } from './_fixtures/offline';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('a new task whose server response is lost', () => {
  test('sends the task again and keeps one copy of it on the server', async ({ page }) => {
    const field = page.getByLabel('Task title');
    await createAccount(page, 'lost-save@example.com');
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await loseNextResponse(page, '**/rpc/tasks/create');
    await field.fill('Pay rent');
    await field.press('Enter');

    await expect(field).toHaveValue('');
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(1);
    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title), { timeout: 10_000 })
      .toEqual(['Pay rent']);

    await field.fill('Pay rent');
    await field.press('Enter');

    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title))
      .toEqual(['Pay rent', 'Pay rent']);
  });
});
