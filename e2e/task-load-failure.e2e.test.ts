import { createAccount } from './_fixtures/account';
import { failNextRequest } from './_fixtures/failed-request';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('a task that fails to load from the server', () => {
  test('opens the task from the device while the server fails to send it', async ({ page }) => {
    await createAccount(page, 'task-load-failure@example.com');
    await page.getByLabel('Task title').fill('Renew passport');
    await page.getByLabel('Task title').press('Enter');

    await failNextRequest(page, '**/rpc/tasks/get');
    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();

    await expect(page.getByRole('form', { name: 'Edit task' }).getByLabel('Title')).toHaveValue(
      'Renew passport'
    );
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
