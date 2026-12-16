import { fillNewAccount } from './_fixtures/account';
import { typeDueDateAndTime } from './_fixtures/due';
import { readTaskRowLayout } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, timezoneId: 'America/New_York' });

const laidOut = {
  isRowOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideRow: true,
  arePartsSideBySide: true,
  areLinePartsCentered: true,
  isEachPartOnOneLine: true,
};

test.describe('due statuses while the task list stays open', () => {
  test('turns a task overdue at its due time, shows tomorrow as today after midnight, and turns it overdue after the next day start, without a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-status-while-open@example.com',
      password: 'a-long-test-password',
    };
    const bank = page.getByRole('link', { name: 'Call the bank', exact: true });
    const rent = page.getByRole('link', { name: 'Pay rent', exact: true });
    const titleField = page.getByLabel('Task title');
    const red = 'rgb(168, 50, 31)';
    const accent = 'rgb(135, 81, 0)';
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back' });
    const bankRow = {
      row: bank,
      lineParts: [bank.getByText('Fri 10:00', { exact: true })],
      estimate: bank.getByText(/^\d+ min$/),
    };
    const rentRow = {
      row: rent,
      lineParts: [rent.getByText('Sat', { exact: true })],
      estimate: rent.getByText(/^\d+ min$/),
    };
    await page.clock.install({ time: new Date('2026-12-18T14:58:00.000Z') });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(titleField).toBeVisible();

    await addAndOpenTask(page, 'Call the bank');
    await typeDueDateAndTime(page, '2026-12-18', '10:00');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(bank.getByRole('img', { name: 'Today 10:00', exact: true })).toBeVisible();
    await expect(bank.getByText('Today 10:00')).toHaveCSS('color', accent);
    await expect(bank).not.toHaveCSS('border-left-width', '4px');

    await addAndOpenTask(page, 'Pay rent');
    await typeDueDateAndTime(page, '2026-12-19', '');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(rent.getByRole('img', { name: 'Tomorrow', exact: true })).toBeVisible();
    await expect(rent.getByText('Tomorrow')).toHaveCSS('color', accent);

    await titleField.fill('Buy stamps');
    await page.clock.runFor(2 * 60_000);

    await expect(
      bank.getByRole('img', { name: 'Today 10:00, overdue', exact: true })
    ).toBeVisible();
    await expect(bank.getByText('Today 10:00')).toHaveCSS('color', red);
    await expect(bank).toHaveCSS('border-left-width', '4px');
    await expect(bank).toHaveCSS('border-left-color', red);
    await expect(rent.getByRole('img', { name: 'Tomorrow', exact: true })).toBeVisible();
    await expect(titleField).toHaveValue('Buy stamps');

    await page.clock.fastForward('14:01:00');

    await expect(rent.getByRole('img', { name: 'Today', exact: true })).toBeVisible();
    await expect(rent.getByText('Today')).toHaveCSS('color', accent);
    await expect(rent).not.toHaveCSS('border-left-width', '4px');
    await expect(bank.getByRole('img', { name: 'Fri 10:00, overdue', exact: true })).toBeVisible();

    await page.clock.fastForward('04:00:00');

    await expect(rent.getByRole('img', { name: 'Today', exact: true })).toBeVisible();
    await expect(rent).not.toHaveCSS('border-left-width', '4px');

    await page.clock.fastForward('24:00:00');

    await expect(rent.getByRole('img', { name: 'Sat, overdue', exact: true })).toBeVisible();
    await expect(rent).toHaveCSS('border-left-width', '4px');
    await expect(rent).toHaveCSS('border-left-color', red);
    await expect(titleField).toHaveValue('Buy stamps');

    for (const viewport of [
      { width: 393, height: 659 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readTaskRowLayout(page, bankRow)).toEqual(laidOut);
      await expect.poll(() => readTaskRowLayout(page, rentRow)).toEqual(laidOut);
    }
  });
});
