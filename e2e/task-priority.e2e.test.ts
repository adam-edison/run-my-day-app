import { createAccount, fillNewAccount } from './_fixtures/account';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { readPriorityMenuLayout } from './_fixtures/priority-layout';
import { addAndOpenTask, addTask, completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('task priority', () => {
  test('sets P1 - Urgent from a menu of colored flags, undoes and redoes it, keeps it after a reload and on a Done task, and records it in History', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-priority@example.com',
      password: 'a-long-test-password',
    };
    const bank = page.getByRole('link', { name: 'Call the bank', exact: true });
    const saved = page.getByText('All changes saved');
    const menu = page.getByRole('menu', { name: 'Priority' });
    const flagFills = [
      ['P1 - Urgent', 'rgb(209, 67, 57)'],
      ['P2 - High', 'rgb(255, 210, 31)'],
      ['P3 - Medium', 'rgb(36, 111, 224)'],
      ['P4 - Low', 'rgb(117, 117, 117)'],
      ['No priority', 'none'],
    ] as const;

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addTask(page, 'Call the bank');
    await expect(bank).toBeVisible();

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

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(bank).toBeVisible();
    await page.reload();

    await bank.click();
    await expect(page.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeVisible();

    await completeAllSteps(page, 'Inbox');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeDisabled();

    await openHistory(page);
    await expect(page.getByLabel('Search history')).toBeVisible();
    const entry = await openHistoryEntry(page, { title: 'Call the bank', change: 'Edited' });
    await expect(historyField(entry, 'Priority')).toContainText('AfterP1 Urgent');
  });

  test('fits the priority menu in the editor, with and without an error', async ({ page }) => {
    const menuLaidOut = {
      isFieldOnScreen: true,
      isMenuOnScreen: true,
      areItemsInsideMenu: true,
      areItemsApart: true,
      isEachItemOnOneLine: true,
      isEachFlagBeforeItsText: true,
      isPageInsideScreenWidth: true,
    };

    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'task-priority-layout@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await expect.poll(() => readPriorityMenuLayout(page)).toEqual(menuLaidOut);
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();

    await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill('');
    await expect(page.getByText('Enter a title.')).toBeVisible();
    await page.getByRole('button', { name: 'Priority, P1 - Urgent' }).click();
    await expect.poll(() => readPriorityMenuLayout(page)).toEqual(menuLaidOut);
  });
});
