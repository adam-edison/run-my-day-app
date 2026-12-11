import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task list', () => {
  test('adds a task after signing back in and sees it after reloading', async ({ page }) => {
    const account = { name: 'Ada', email: 'tasks@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await fillSignIn(page, account);

    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByLabel('Task title').fill('Call the dentist');

    await page.getByLabel('Task title').press('Enter');

    const task = page.getByRole('listitem').filter({ hasText: 'Call the dentist' });
    await expect(task).toBeVisible();

    await page.reload();

    await expect(task).toBeVisible();
  });

  test('renames a task and removes it from the list after confirming deletion', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-editor@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByLabel('Task title').fill('Pay rent');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();

    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');

    await expect(title).toHaveValue('Pay rent');

    await title.fill('Pay December rent');

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const renamed = page.getByRole('link', { name: 'Pay December rent', exact: true });

    await expect(renamed).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(0);

    await renamed.click();

    await page.getByRole('button', { name: 'Delete task' }).click();

    await expect(page.getByText('Delete this task?')).toBeVisible();

    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await expect(renamed).toHaveCount(0);
  });

  test('adds two steps, drags the last step to the top, and sees the order after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'steps@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Clean kitchen');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Counters');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Floor');

    const firstStep = page.getByRole('textbox', { name: 'Step 1', exact: true });
    const handle = page.getByLabel('Move Floor', { exact: true });
    await handle.hover();
    await page.mouse.down();
    await page.waitForTimeout(300);
    const handleBox = await handle.boundingBox();
    const firstStepBox = await firstStep.boundingBox();
    await page.mouse.move(handleBox!.x, firstStepBox!.y, { steps: 20 });
    await page.mouse.up();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Floor');

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Clean kitchen' });

    await expect(task).toContainText('15 min');

    await page.reload();
    await task.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Floor');
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue(
      'Clean kitchen'
    );
    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveValue(
      'Counters'
    );
    await expect(page.getByText('3 steps · Estimate 15 min')).toBeVisible();
  });
});
