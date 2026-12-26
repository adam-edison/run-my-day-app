import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { addTask, openPlan } from './_fixtures/tasks';

test.describe('undo in the task editor', () => {
  test('pastes steps, undoes the paste, reloads, and finds the steps without the paste', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'undo@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);

    await addTask(page, 'Clean kitchen');

    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Dishes');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Counters');

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Dishes' }).click();
    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await page.getByRole('button', { name: 'Paste', exact: true }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();

    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveValue('Dishes');

    await page.getByRole('button', { name: 'Undo', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveCount(0);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Dishes');
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue(
      'Counters'
    );
    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveCount(0);
  });
});
