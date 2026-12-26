import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { chooseDueDateWithRepeat, dueDateDialog } from './_fixtures/due';
import { isFocusInReadOnlyFields, readReadOnlyEditorLayout } from './_fixtures/read-only-layout';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('a Done or Canceled task is read-only', () => {
  test('greys out a Canceled task until it is Ready, then a Done task until Undo, and archives it with an Undo back to Done', async ({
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
    const due = dueRow(page);
    const saved = page.getByText('All changes saved');
    const greyed = {
      areFieldsGreyed: true,
      isStatusClear: true,
      areFieldsApart: true,
      isPageInsideScreenWidth: true,
      isBarAtBottom: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Call the bank');
    await expect(title).toBeEnabled();

    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Canceled' }).click();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect(saved).toBeVisible();

    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(greyed);
    await expect(title).not.toBeEditable();
    await expect(priority).toBeDisabled();
    await expect(dueRow(page)).toBeDisabled();
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).not.toBeEditable();
    await expect(page.getByRole('checkbox', { name: 'Mark Call the bank done' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Add step' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Select steps' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Archive task' })).toBeEnabled();

    await title.click({ force: true });
    await page.keyboard.type(' today');
    await expect(title).not.toBeFocused();
    await expect(title).toHaveValue('Call the bank');

    await page.getByRole('button', { name: 'Status, Canceled' }).focus();
    await page.keyboard.press('Tab');
    await expect(priority).not.toBeFocused();
    await expect(due).not.toBeFocused();
    await expect.poll(() => isFocusInReadOnlyFields(page)).toBe(false);
    await page.getByRole('button', { name: 'Status, Canceled' }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(title).not.toBeFocused();
    await expect.poll(() => isFocusInReadOnlyFields(page)).toBe(false);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(greyed);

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
    await expect(title).not.toBeEditable();
    await expect(priority).toBeDisabled();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeEnabled();
    await expect(title).toBeEditable();

    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await page.getByRole('button', { name: 'Archive task' }).click();
    await page
      .getByRole('dialog', { name: 'Archive this task?' })
      .getByRole('button', { name: 'Archive' })
      .click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeEnabled();
    await expect(title).not.toBeEditable();
    await expect(priority).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Archive task' })).toBeDisabled();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeEnabled();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeEnabled();

    await page.getByRole('button', { name: 'Archive task' }).click();
    await page
      .getByRole('dialog', { name: 'Archive this task?' })
      .getByRole('button', { name: 'Archive' })
      .click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeEnabled();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call the bank today', exact: true })).toHaveCount(
      0
    );
  });

  test('fits a greyed-out Canceled task in the easiest and hardest case', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'read-only-layout@example.com',
      password: 'a-long-test-password',
    };
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const greyed = {
      areFieldsGreyed: true,
      isStatusClear: true,
      areFieldsApart: true,
      isPageInsideScreenWidth: true,
      isBarAtBottom: true,
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Canceled' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(greyed);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(greyed);

    await page.getByRole('button', { name: 'Back' }).click();
    await addAndOpenTask(page, longTitle);
    await chooseDueDateWithRepeat(page, toIsoDate(dayFromToday(0)), 'Daily');
    await dueDateDialog(page).getByLabel('Time', { exact: true }).fill('09:30');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Find the policy number');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Send the photos');
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Canceled' }).click();
    await page.getByRole('button', { name: 'Cancel task' }).click();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    for (const viewport of [
      { width: 360, height: 680 },
      { width: 375, height: 660 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(greyed);
    }
  });
});
