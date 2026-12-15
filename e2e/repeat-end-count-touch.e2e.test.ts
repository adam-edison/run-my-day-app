import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toDayLabel } from './_fixtures/dates';
import { dueDateDialog, repeatCountDialog, repeatEndsBox } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });

test.describe('repeat end count by touch', () => {
  test('sets the number of times by tapping, changes it, and keeps it after a reload', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const countPanel = repeatCountDialog(page);
    const times = countPanel.getByRole('textbox', { name: 'Number of times' });
    const repeat = page
      .getByRole('form', { name: 'Edit task' })
      .getByRole('img', { name: /^Repeats / });
    const openDueDialog = page.getByRole('button', { name: 'Open the due date dialog' });

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'repeat-count-touch@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).tap();
    await page.getByLabel('Task title').fill('Antibiotics');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Antibiotics', exact: true }).tap();

    await openDueDialog.tap();
    await dialog.getByRole('button', { name: toDayLabel(dayFromToday(0)) }).tap();
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).tap();
    await page.getByRole('radio', { name: 'Daily' }).tap();
    await dialog.getByRole('button', { name: 'Repeat ends, Never' }).tap();
    await page.getByRole('radio', { name: 'End by a repeat count' }).tap();
    await times.tap();
    await times.fill('3');
    await countPanel.getByRole('button', { name: 'Set', exact: true }).tap();
    await expect(repeatEndsBox(page, 'Ends after 3 times')).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).tap();
    await expect(repeat).toHaveAccessibleName('Repeats daily, 3 times · 0 done, 3 left');

    await openDueDialog.tap();
    await repeatEndsBox(page, 'Ends after 3 times').tap();
    await page.getByRole('radio', { name: 'End by a repeat count' }).tap();
    await expect(times).toHaveValue('3');
    await times.fill('5');
    await countPanel.getByRole('button', { name: 'Set', exact: true }).tap();
    await dialog.getByRole('button', { name: 'Set date' }).tap();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(repeat).toHaveAccessibleName('Repeats daily, 5 times · 0 done, 5 left');
  });
});
