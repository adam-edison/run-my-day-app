import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/tasks';
import { addToSteps } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('undo in the task editor', () => {
  test('pastes steps, undoes the paste, reloads, and finds the steps without the paste', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'undo@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await addTask(page, 'Clean kitchen');

    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Dishes');
    await addToSteps(page, 'Step');
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Counters');

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Dishes' }).click();
    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await page.getByRole('button', { name: 'Paste', exact: true }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();

    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    await expect(page.getByLabel('Step 3', { exact: true })).toHaveText('Dishes');

    await bar.getByRole('button', { name: 'Undo', exact: true }).click();

    await expect(page.getByLabel('Step 3', { exact: true })).toHaveCount(0);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Dishes');
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue(
      'Counters'
    );
    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveCount(0);
  });
});
