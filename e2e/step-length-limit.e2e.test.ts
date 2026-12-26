import { fillNewAccount } from './_fixtures/account';
import { readStepLengthDialogLayout, rightEdge } from './_fixtures/layout';
import { closeStep, openStep } from './_fixtures/step-list';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step length limit', () => {
  test('refuses a step length over 24 hours from Enter and from OK, keeps typing with the keyboard, then saves 24 hours and keeps it after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'day-limit@example.com',
      password: 'a-long-test-password',
    };
    const dialog = page.getByRole('dialog', { name: 'Step length' });
    const length = dialog.getByLabel('Length', { exact: true });
    const fiveMinuteStep = page.getByRole('button', { name: 'Length, 5 min' });
    const oneDayStep = page.getByRole('button', { name: 'Length, 24 h' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Write the report');

    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 5 min')
    ).toBeVisible();

    await openStep(page, 'Write the report');
    await fiveMinuteStep.click();

    await expect(length).toHaveValue('00h 00m 00s');
    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        arePartsApart: true,
        isLengthTextWhole: true,
      });

    await page.keyboard.type('260000');

    await expect(length).toHaveValue('26h 00m 00s');

    await page.keyboard.press('Enter');

    await expect(dialog.getByRole('alert')).toHaveText('A step can be at most 24 hours.');
    await expect(length).toHaveValue('26h 00m 00s');

    for (let count = 0; count < 6; count += 1) {
      await page.keyboard.press('Backspace');
    }
    await page.keyboard.type('235999');
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(length).toHaveValue('23h 59m 99s');
    await expect(dialog.getByRole('alert')).toHaveText('A step can be at most 24 hours.');

    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        arePartsApart: true,
        isLengthTextWhole: true,
      });

    await expect(length).toBeFocused();

    for (let count = 0; count < 6; count += 1) {
      await page.keyboard.press('Backspace');
    }
    await page.keyboard.type('240000');

    await expect(length).toHaveValue('24h 00m 00s');

    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect.poll(() => rightEdge(oneDayStep)).toBeLessThanOrEqual(393);
    await closeStep(page);
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 24 h')
    ).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await openStep(page, 'Write the report');

    await expect(oneDayStep).toBeVisible();

    await oneDayStep.click();

    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        arePartsApart: true,
        isLengthTextWhole: true,
      });
  });
});
