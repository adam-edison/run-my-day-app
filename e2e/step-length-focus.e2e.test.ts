import { fillNewAccount } from './_fixtures/account';
import { readStepLengthDialogLayout } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step length focus', () => {
  test('keeps keyboard focus in the Length field after on-screen keys, a disabled delete, a press on the title, and a resize, then saves with Enter', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'length-focus@example.com',
      password: 'a-long-test-password',
    };
    const dialog = page.getByRole('dialog', { name: 'Step length' });
    const length = dialog.getByLabel('Length', { exact: true });
    const deleteDigit = dialog.getByRole('button', { name: 'Delete the last digit' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Write the report');
    await page
      .getByRole('button', { name: 'Change the length of Write the report, 5 min' })
      .click();

    await expect(length).toBeFocused();
    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        arePartsApart: true,
        isLengthTextWhole: true,
      });

    await dialog.getByRole('button', { name: '1', exact: true }).click();
    await page.keyboard.type('2');

    await expect(length).toBeFocused();
    await expect(length).toHaveValue('00h 00m 12s');

    await deleteDigit.click();
    await deleteDigit.click();
    await page.keyboard.type('3');

    await expect(length).toBeFocused();
    await expect(length).toHaveValue('00h 00m 03s');

    await page.keyboard.press('Backspace');

    await expect(deleteDigit).toBeDisabled();

    await deleteDigit.click({ force: true });
    await page.keyboard.type('34');

    await expect(length).toBeFocused();
    await expect(length).toHaveValue('00h 00m 34s');

    await dialog.getByText('Step length', { exact: true }).click();
    await page.keyboard.type('5');

    await expect(length).toBeFocused();
    await expect(length).toHaveValue('00h 03m 45s');

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.keyboard.type('6');

    await expect(length).toBeFocused();
    await expect(length).toHaveValue('00h 34m 56s');
    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        arePartsApart: true,
        isLengthTextWhole: true,
      });

    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step · 34 min 56 s')
    ).toBeVisible();
  });
});
