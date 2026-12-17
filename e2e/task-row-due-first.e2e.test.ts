import { fillNewAccount } from './_fixtures/account';
import { countTextLines } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog, typeDueTime } from './_fixtures/due';
import { readTaskRowLayout } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('due date first in the task list row', () => {
  test('leads with the due date, then the short repeat, fits one line at each width, and cuts a long title to one line', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-row-due-first@example.com',
      password: 'a-long-test-password',
    };
    const tomorrow = dayFromToday(1);
    const threeDaysAgo = dayFromToday(-3);
    const overdueDate = `${toShortWeekdayName(threeDaysAgo)} 08:00`;
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const weekdaysText = 'weekdays';
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back' });
    const bank = page.getByRole('link', { name: 'Call the bank', exact: true });
    const stamps = page.getByRole('link', { name: 'Buy stamps', exact: true });
    const claim = page.getByRole('link', { name: longTitle, exact: true });
    const bankDue = bank.getByRole('img', { name: 'Tomorrow 13:55', exact: true });
    const bankRepeat = bank.getByRole('img', { name: 'Repeats daily', exact: true });
    const claimDue = claim.getByRole('img', { name: `${overdueDate}, overdue`, exact: true });
    const claimRepeat = claim.getByRole('img', { name: `Repeats ${weekdaysText}`, exact: true });
    const bankRow = {
      row: bank,
      lineParts: [
        bankDue.getByText('Tomorrow 13:55', { exact: true }),
        bankRepeat.locator('svg'),
        bankRepeat.getByText('daily', { exact: true }),
      ],
      estimate: bank.getByText(/^\d+ min$/),
    };
    const claimRow = {
      row: claim,
      lineParts: [
        claimDue.getByText(overdueDate, { exact: true }),
        claimRepeat.locator('svg'),
        claimRepeat.getByText(weekdaysText, { exact: true }),
      ],
      estimate: claim.getByText(/^\d+ min$/),
    };
    const laidOut = {
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      isEachPartOnOneLine: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(tomorrow));
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await typeDueTime(page, '13:55');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(bankDue).toBeVisible();
    await expect(bankRepeat).toBeVisible();
    await expect(bank).not.toHaveCSS('border-left-width', '4px');
    await expect(bankDue.getByText('Tomorrow 13:55')).toHaveCSS('color', 'rgb(135, 81, 0)');

    await page.getByLabel('Task title').fill('Buy stamps');
    await page.getByLabel('Task title').press('Enter');
    await expect(stamps).toBeVisible();
    await expect(stamps.getByRole('img', { name: /^Repeats / })).toHaveCount(0);
    await expect(stamps.getByText(/^(Today|Tomorrow)/)).toHaveCount(0);

    await expect.poll(() => readTaskRowLayout(page, bankRow)).toEqual(laidOut);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(bankDue).toBeVisible();
    await expect.poll(() => readTaskRowLayout(page, bankRow)).toEqual(laidOut);

    await addAndOpenTask(page, longTitle);
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(threeDaysAgo));
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await typeDueTime(page, '08:00');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(claimDue).toBeVisible();
    await expect(claim.getByText('overdue', { exact: true })).toHaveCount(0);
    await expect(claim).toHaveCSS('border-left-width', '4px');
    await expect(claim).toHaveCSS('border-left-color', 'rgb(168, 50, 31)');
    await expect(claimDue.getByText(overdueDate)).toHaveCSS('color', 'rgb(168, 50, 31)');

    await page.setViewportSize({ width: 360, height: 640 });
    await expect(claimDue).toBeVisible();
    await claimRow.row.scrollIntoViewIfNeeded();
    await expect.poll(() => readTaskRowLayout(page, claimRow)).toEqual(laidOut);
    await bankRow.row.scrollIntoViewIfNeeded();
    await expect.poll(() => readTaskRowLayout(page, bankRow)).toEqual(laidOut);

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => countTextLines(claim.getByText(longTitle))).toBe(1);
      await expect(claim).toHaveAccessibleName(longTitle);
    }
  });
});
