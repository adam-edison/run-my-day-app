import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toDayLabel } from './_fixtures/dates';
import { dueDateDialog, reopenDueDialog } from './_fixtures/due';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('the if-missed setting and the optional due date', () => {
  test('keeps Stay overdue and Optional after a reload, shows If missed only for a repeat by due dates, and hides it while Optional is on', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const ifMissed = dialog.getByRole('button', { name: /^If missed, / });
    const optional = dialog.getByRole('switch', { name: 'Optional' });

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'if-missed@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await addAndOpenTask(page, 'Push-ups');

    await dueRow(page).click();
    await dialog.getByRole('button', { name: toDayLabel(dayFromToday(0)) }).click();
    await expect(ifMissed).toHaveCount(0);

    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(ifMissed).toHaveText(/Owe all/);

    await ifMissed.click();
    await page.getByRole('radio', { name: 'Stay overdue' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await reopenDueDialog(page);
    await expect(ifMissed).toHaveText(/Stay overdue/);
    await optional.click();
    await expect(ifMissed).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await reopenDueDialog(page);
    await expect(optional).toBeChecked();
    await optional.click();
    await expect(ifMissed).toHaveText(/Stay overdue/);
  });
});
