import { createAccount } from './_fixtures/account';
import { failNextRequest } from './_fixtures/failed-request';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('a task that fails to load', () => {
  test('shows that the task could not be loaded, and opens it after Try again', async ({
    page,
  }) => {
    await createAccount(page, 'task-load-failure@example.com');
    await page.getByLabel('Task title').fill('Renew passport');
    await page.getByLabel('Task title').press('Enter');

    await failNextRequest(page, '**/rpc/tasks/get');
    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText('Your task could not be loaded.');

    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('form', { name: 'Edit task' }).getByLabel('Title')).toHaveValue(
      'Renew passport'
    );
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
