import { fillNewAccount } from './_fixtures/account';
import { typeDueDate, typeDueDateAndTime } from './_fixtures/due';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, timezoneId: 'America/New_York' });

test.describe('due statuses while the task list stays open', () => {
  test("turns a task overdue at its due time, shows tomorrow's task as due today after the day start, and turns it overdue a day later, without a reload", async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-status-while-open@example.com',
      password: 'a-long-test-password',
    };
    const bank = page.getByRole('link', { name: /^Call the bank/ });
    const rent = page.getByRole('link', { name: /^Pay rent/ });
    const red = 'rgb(168, 50, 31)';
    const muted = 'rgb(116, 103, 79)';
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back' });
    await page.clock.install({ time: new Date('2026-12-18T14:58:00.000Z') });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();

    await addAndOpenTask(page, 'Call the bank');
    await typeDueDateAndTime(page, '2026-12-18', '10:00');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(bank).toHaveAccessibleName('Call the bank, Today 10:00');
    await expect(bank.getByText('Today 10:00')).toHaveCSS('color', muted);

    await addAndOpenTask(page, 'Pay rent');
    await typeDueDate(page, '2026-12-19');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(rent).toHaveAccessibleName('Pay rent, Tomorrow');
    await expect(rent.getByText('Tomorrow')).toHaveCSS('color', muted);

    await page.clock.runFor(2 * 60_000);

    await expect(bank).toHaveAccessibleName('Call the bank, Today 10:00, overdue');
    await expect(bank.getByText('Today 10:00')).toHaveCSS('color', red);
    await expect(rent).toHaveAccessibleName('Pay rent, Tomorrow');

    await page.clock.fastForward('18:01:00');

    await expect(rent).toHaveAccessibleName('Pay rent, Today');
    await expect(rent.getByText('Today')).toHaveCSS('color', muted);

    await page.clock.fastForward('24:00:00');

    await expect(rent).toHaveAccessibleName('Pay rent, Sat, overdue');
  });
});
