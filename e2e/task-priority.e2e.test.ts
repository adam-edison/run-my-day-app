import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog, typeDueTime } from './_fixtures/due';
import { readTaskRowLayout } from './_fixtures/layout';
import { readPriorityMenuLayout } from './_fixtures/priority-layout';
import { addAndOpenTask, completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('task priority', () => {
  test('sets P1 - Urgent from a menu of colored flags, undoes and redoes it, shows a filled flag and P1 on the row after a reload, keeps it on a Done task, and records it in History', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-priority@example.com',
      password: 'a-long-test-password',
    };
    const bank = page.getByRole('link', { name: /^Call the bank(, Priority 1, Urgent)?$/ });
    const mark = bank.getByRole('img', { name: 'Priority 1, Urgent', exact: true });
    const saved = page.getByText('All changes saved');
    const menu = page.getByRole('menu', { name: 'Priority' });
    const flagFills = [
      ['P1 - Urgent', 'rgb(209, 67, 57)'],
      ['P2 - High', 'rgb(171, 100, 7)'],
      ['P3 - Medium', 'rgb(36, 111, 224)'],
      ['P4 - Low', 'rgb(117, 117, 117)'],
      ['No priority', 'none'],
    ] as const;

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await expect(bank).toBeVisible();
    await expect(bank).toHaveAccessibleName('Call the bank');
    await expect(bank.getByRole('img', { name: /^Priority / })).toHaveCount(0);
    await expect(
      bank.getByRole('img', { name: 'No priority', exact: true }).locator('svg path').first()
    ).toHaveCSS('fill', 'none');

    await bank.click();
    await expect(page.getByRole('button', { name: 'Priority, No priority' })).toBeVisible();

    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await expect(menu.getByRole('menuitem')).toHaveText([
      'P1 - Urgent',
      'P2 - High',
      'P3 - Medium',
      'P4 - Low',
      'No priority',
    ]);

    for (const [name, fill] of flagFills) {
      const flag = menu.getByRole('menuitem', { name }).locator('svg path').first();
      await expect(flag).toHaveCSS('fill', fill);
    }

    await menu.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(page.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Priority, P1 - Urgent' }).locator('svg path').first()
    ).toHaveCSS('fill', 'rgb(209, 67, 57)');
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Priority, No priority' })).toBeVisible();

    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeVisible();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Back to tasks' }).click();
    await expect(bank).toBeVisible();
    await page.reload();
    await expect(mark).toBeVisible();
    await expect(bank).toHaveAccessibleName('Call the bank, Priority 1, Urgent');
    await expect(mark.getByText('P1', { exact: true })).toHaveCSS('color', 'rgb(209, 67, 57)');
    await expect(mark.locator('svg path').first()).toHaveCSS('fill', 'rgb(209, 67, 57)');

    await bank.click();
    await expect(page.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeEnabled();

    await page.getByRole('button', { name: 'Priority, P1 - Urgent' }).click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    await openHistory(page);
    await expect(page.getByLabel('Search history')).toBeVisible();
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Priority changed to P1 Urgent' })
    ).toHaveCount(1);
  });

  test('fits the priority in the editor, its menu, and the task row in the easiest and hardest case', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-priority-layout@example.com',
      password: 'a-long-test-password',
    };
    const threeDaysAgo = dayFromToday(-3);
    const overdueDate = `${toShortWeekdayName(threeDaysAgo)} 08:00`;
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back to tasks' });
    const bank = page.getByRole('link', { name: /^Call the bank/ });
    const claim = page.getByRole('link', { name: new RegExp(`^${longTitle}`) });
    const claimRepeat = claim.getByRole('img', { name: 'Repeats weekdays', exact: true });
    const bankRow = {
      row: bank,
      lineParts: [
        bank.getByRole('img', { name: 'Priority 1, Urgent' }).locator('svg'),
        bank.getByText('P1', { exact: true }),
      ],
      estimate: bank.getByText(/^\d+ min$/),
    };
    const claimRow = {
      row: claim,
      lineParts: [
        claim.getByText(overdueDate, { exact: true }),
        claimRepeat.locator('svg'),
        claimRepeat.getByText('weekdays', { exact: true }),
        claim.getByRole('img', { name: 'Priority 1, Urgent' }).locator('svg'),
        claim.getByText('P1', { exact: true }),
      ],
      estimate: claim.getByText(/^\d+ min$/),
    };
    const rowLaidOut = {
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      isEachPartOnOneLine: true,
    };
    const menuLaidOut = {
      isFieldOnScreen: true,
      isMenuOnScreen: true,
      areItemsInsideMenu: true,
      areItemsApart: true,
      isEachItemOnOneLine: true,
      isEachFlagBeforeItsText: true,
      isPageInsideScreenWidth: true,
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, longTitle);
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(toIsoDate(threeDaysAgo));
    await dueDateDialog(page).getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await typeDueTime(page, '08:00');
    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(saved).toBeVisible();
    await backToTasks.click();

    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await expect.poll(() => readPriorityMenuLayout(page)).toEqual(menuLaidOut);
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(bank.getByText('P1', { exact: true })).toBeVisible();
    await expect.poll(() => readTaskRowLayout(page, bankRow)).toEqual(rowLaidOut);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => readTaskRowLayout(page, bankRow)).toEqual(rowLaidOut);
    await bank.click();
    await page.getByRole('button', { name: 'Priority, P1 - Urgent' }).click();
    await expect.poll(() => readPriorityMenuLayout(page)).toEqual(menuLaidOut);
    await page.keyboard.press('Escape');
    await backToTasks.click();

    for (const viewport of [
      { width: 360, height: 680 },
      { width: 375, height: 660 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(claim).toHaveCSS('border-left-width', '4px');
      await expect.poll(() => readTaskRowLayout(page, claimRow)).toEqual(rowLaidOut);
    }

    await claim.click();
    await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill('');
    await expect(page.getByText('Enter a title.')).toBeVisible();
    for (const viewport of [
      { width: 360, height: 680 },
      { width: 375, height: 660 },
    ]) {
      await page.setViewportSize(viewport);
      await page.getByRole('button', { name: 'Priority, P1 - Urgent' }).click();
      await expect.poll(() => readPriorityMenuLayout(page)).toEqual(menuLaidOut);
      await page.keyboard.press('Escape');
    }
  });
});
