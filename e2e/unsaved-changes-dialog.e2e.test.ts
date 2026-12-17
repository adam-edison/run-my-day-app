import { createAccount } from './_fixtures/account';
import { readPopupLayout } from './_fixtures/popup-layout';
import { openRoutineWithTasks } from './_fixtures/routines';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

const laidOut = {
  isOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInside: true,
  arePartsApart: true,
};
const fieldErrorReason = 'A field has an error, so your changes are not saved.';
const notSaved = 'Not saved. Fix the errors below to save.';

test.describe('the dialog for leaving an editor with unsaved changes', () => {
  test('keeps the task editor open on Keep editing, asks again from the Plan tab in the desktop sidebar, and keeps the last saved title on Leave without them', async ({
    page,
  }) => {
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    const dialog = page.getByRole('dialog', { name: 'Leave without your unsaved changes?' });
    await createAccount(page, 'unsaved-task@example.com');
    await addAndOpenTask(page, 'Call the bank');

    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
    await title.fill('');
    await expect(page.getByText('Enter a title.')).toBeVisible();
    await expect(page.getByText(notSaved)).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(dialog.getByText(fieldErrorReason)).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(dialog).toBeHidden();
    await expect(title).toHaveValue('');

    await page.setViewportSize({ width: 1280, height: 800 });
    await openPlan(page);
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Leave without them' }).click();

    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
  });

  test('keeps the routine editor open on Keep editing, saves the name typed again, and leaves with Back to routines', async ({
    page,
  }) => {
    const name = page.getByLabel('Name', { exact: true });
    const dialog = page.getByRole('dialog', { name: 'Leave without your unsaved changes?' });
    const back = page.getByRole('button', { name: 'Back to routines' });
    await openRoutineWithTasks(page, 'unsaved-routine@example.com', ['Shower']);

    await name.fill('');
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await expect(page.getByText(notSaved)).toBeVisible();
    await back.click();
    await expect(dialog.getByText(fieldErrorReason)).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(dialog).toBeHidden();

    await name.fill('Morning routine');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await back.click();

    await expect(page).toHaveURL(/\/routines$/);
    await expect(page.getByRole('link', { name: /^Morning routine/ })).toContainText(
      '1 task · 1 step · 5 min'
    );
  });

  for (const size of [
    { width: 1280, height: 800 },
    { width: 393, height: 659 },
  ]) {
    test(`fits the dialog with the field error reason and with the server reason at ${size.width} by ${size.height}`, async ({
      page,
      context,
    }) => {
      const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
      const dialog = page.getByRole('dialog', { name: 'Leave without your unsaved changes?' });
      await page.setViewportSize(size);
      await createAccount(page, `unsaved-fit-${size.width}@example.com`);
      await addAndOpenTask(page, 'Call the bank');

      await title.fill('');
      await page.getByRole('button', { name: 'Back' }).click();
      await expect(dialog).toBeVisible();
      await expect.poll(() => readPopupLayout(page, dialog)).toEqual(laidOut);
      await dialog.getByRole('button', { name: 'Keep editing' }).click();

      await context.setOffline(true);
      await title.fill('Call the bank about the cracked windshield claim');
      await expect(
        page.getByText('Not saved yet. The app keeps trying to reach the server.')
      ).toBeVisible();
      await page.getByRole('button', { name: 'Back' }).click();
      await expect(
        dialog.getByText('The app could not reach the server, so your changes are not saved.')
      ).toBeVisible();
      await expect.poll(() => readPopupLayout(page, dialog)).toEqual(laidOut);
      await context.setOffline(false);
    });
  }
});
