import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('completing a task by hand', () => {
  test('chooses Done in the status menu, confirms, and finds the task Done after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'complete@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Clean kitchen');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await page
      .getByRole('form', { name: 'Edit task' })
      .getByRole('button', { name: 'Status, Inbox' })
      .click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    const question = page.getByRole('dialog', { name: 'Complete all steps of this task?' });

    await expect(question).toBeVisible();

    await question.getByRole('button', { name: 'Complete all steps' }).click();

    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();

    await page.reload();

    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
  });
});
