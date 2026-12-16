import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, hasTouch: true, isMobile: true });

test.describe('task views by touch', () => {
  test('shows no views yet, then saves two views with the same name by tapping, and tells them apart', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-touch@example.com',
      password: 'a-long-test-password',
    };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const picker = page.getByRole('dialog', { name: 'Choose a view' });
    const filters = page.getByLabel('Filters', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const saveDialog = page.getByRole('dialog', { name: 'Save view' });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).tap();
    for (const title of ['Reply to boss', 'Pay rent']) {
      await page.getByLabel('Task title').fill(title);
      await page.getByLabel('Task title').press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    await viewTitle.tap();
    await expect(picker.getByText('No views yet.')).toBeVisible();
    await picker.getByRole('button', { name: 'Close' }).tap();
    await expect(picker).toBeHidden();

    await page.getByRole('button', { name: 'Filter', exact: true }).tap();
    await filters.getByRole('button', { name: 'Add filter' }).tap();
    await filters.getByLabel('Value').fill('reply');
    await expect(taskLinks).toHaveText([/^Reply to boss/]);
    await page.getByRole('button', { name: 'Save view' }).tap();
    await saveDialog.getByLabel('Name').fill('Errands');
    await saveDialog.getByRole('button', { name: 'Save' }).tap();
    await expect(saveDialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Errands');

    await viewTitle.tap();
    await picker.getByRole('button', { name: 'All tasks' }).tap();
    await page.getByRole('button', { name: 'Sort', exact: true }).tap();
    await sorts.getByRole('button', { name: 'Add sort' }).tap();
    await page.getByRole('button', { name: 'Save view' }).tap();
    await saveDialog.getByLabel('Name').fill('Errands');
    await saveDialog.getByRole('button', { name: 'Save' }).tap();
    await expect(saveDialog).toBeHidden();

    await viewTitle.tap();
    const errands = picker.getByRole('button', { name: 'Errands', exact: true });
    await expect(errands).toHaveText(['Errands1', 'Errands2']);
    await expect(errands.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await errands.first().tap();
    await expect(picker).toBeHidden();
    await expect(taskLinks).toHaveText([/^Reply to boss/]);

    await viewTitle.tap();
    await errands.nth(1).tap();
    await expect(taskLinks).toHaveText([/^Pay rent/, /^Reply to boss/]);
  });
});
