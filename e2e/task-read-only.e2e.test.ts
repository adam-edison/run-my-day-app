import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { chooseDueDateWithRepeat, dueDateDialog } from './_fixtures/due';
import { notesRow } from './_fixtures/notes-page';
import { readReadOnlyEditorLayout } from './_fixtures/read-only-layout';
import { addAndOpenTask, completeAllSteps, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';
import { addToSteps } from './_fixtures/step-list';
import { chooseInEditorMenu, openEditorMenu } from './_fixtures/editor-menu';

test.describe('a Done or Canceled task is read-only', () => {
  test('closes a Canceled task to editing until it is Ready, then a Done task until Undo, and archives it with an Undo back to Done', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'read-only@example.com',
      password: 'a-long-test-password',
    };
    const form = page.getByRole('form', { name: 'Edit task' });
    const title = form.getByLabel('Title', { exact: true });
    const priority = page.getByRole('button', { name: 'Priority, No priority' });
    const closedPriority = page.getByRole('group', { name: 'Priority, No priority' });
    const saved = page.getByText('All changes saved');
    const readOnly = {
      areFieldsClear: true,
      isEachFieldClosed: true,
      areFieldsApart: true,
      isPageInsideScreenWidth: true,
      isBarAtBottom: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Call the bank');
    await expect(title).toBeEnabled();

    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Canceled' }).click();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect(page.getByText('Canceled, read-only')).toBeVisible();

    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(readOnly);
    await expect(title).toHaveText('Call the bank');
    await expect(closedPriority).toBeVisible();
    await expect(dueRow(page)).toHaveRole('group');
    await expect(page.getByLabel('Step 1', { exact: true })).toHaveText('Call the bank');
    await expect(page.getByRole('checkbox', { name: 'Mark Call the bank done' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeEnabled();
    await openEditorMenu(page);
    await expect(page.getByRole('menuitem')).toHaveText(['Outline', 'Archive task']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu', { name: 'More' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More', exact: true })).toBeFocused();

    await page.getByRole('button', { name: 'Status, Canceled' }).focus();
    await page.keyboard.press('Tab');
    await expect(notesRow(page)).toBeFocused();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(readOnly);

    await page.getByRole('button', { name: 'Status, Canceled' }).click();
    await page.getByRole('menuitem', { name: 'Ready' }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(title).toBeEditable();
    await expect(priority).toBeEnabled();

    await title.fill('Call the bank today');
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(title).toHaveValue('Call the bank today');

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeEnabled();
    await expect(page.getByText('Done, read-only')).toBeVisible();
    await expect(closedPriority).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeEnabled();
    await expect(title).toBeEditable();

    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await chooseInEditorMenu(page, 'Archive task');
    await page
      .getByRole('dialog', { name: 'Archive this task?' })
      .getByRole('button', { name: 'Archive' })
      .click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeEnabled();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await expect(closedPriority).toBeVisible();
    await openEditorMenu(page);
    await expect(page.getByRole('menuitem')).toHaveText(['Outline']);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeEnabled();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeEnabled();

    await chooseInEditorMenu(page, 'Archive task');
    await page
      .getByRole('dialog', { name: 'Archive this task?' })
      .getByRole('button', { name: 'Archive' })
      .click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeEnabled();
    await page.getByRole('button', { name: 'Back to tasks', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call the bank today', exact: true })).toHaveCount(
      0
    );
  });

  test('fits a read-only Canceled task in the easiest and hardest case', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'read-only-layout@example.com',
      password: 'a-long-test-password',
    };
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const readOnly = {
      areFieldsClear: true,
      isEachFieldClosed: true,
      areFieldsApart: true,
      isPageInsideScreenWidth: true,
      isBarAtBottom: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Canceled' }).click();
    await expect(page.getByText('Canceled, read-only')).toBeVisible();

    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(readOnly);

    await page.getByRole('button', { name: 'Back' }).click();
    await addAndOpenTask(page, longTitle);
    await chooseDueDateWithRepeat(page, toIsoDate(dayFromToday(0)), 'Daily');
    await dueDateDialog(page).getByLabel('Time', { exact: true }).fill('09:30');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await addToSteps(page, 'Step', 'Find the policy number');
    await addToSteps(page, 'Step', 'Send the photos');
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Canceled' }).click();
    await page.getByRole('button', { name: 'Cancel task' }).click();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect(page.getByText('Canceled, read-only')).toBeVisible();

    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(readOnly);
  });
});
