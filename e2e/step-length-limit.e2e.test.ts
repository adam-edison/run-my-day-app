import { fillNewAccount } from './_fixtures/account';
import { readStepLengthDialogLayout, rightEdge } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step length limit', () => {
  test('refuses a step length over 24 hours with a message, then saves 24 hours and keeps it after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'day-limit@example.com',
      password: 'a-long-test-password',
    };
    const dialog = page.getByRole('dialog', { name: 'Step length' });
    const length = dialog.getByLabel('Length', { exact: true });
    const fiveMinuteStep = page.getByRole('button', {
      name: 'Change the length of Write the report, 5 min',
    });
    const oneDayStep = page.getByRole('button', {
      name: 'Change the length of Write the report, 24 h',
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Write the report');

    await expect(page.getByText('1 step · 5 min')).toBeVisible();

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

    await page.setViewportSize({ width: 360, height: 640 });

    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        arePartsApart: true,
        isLengthTextWhole: true,
      });

    for (let count = 0; count < 6; count += 1) {
      await dialog.getByRole('button', { name: 'Delete the last digit' }).click();
    }
    for (const key of ['2', '3', '5', '9', '9', '9', 'OK']) {
      await dialog.getByRole('button', { name: key, exact: true }).click();
    }

    await expect(length).toHaveValue('23h 59m 99s');
    await expect(dialog.getByRole('alert')).toHaveText('A step can be at most 24 hours.');

    for (let count = 0; count < 6; count += 1) {
      await dialog.getByRole('button', { name: 'Delete the last digit' }).click();
    }
    for (const digit of ['2', '4', '0', '0', '0', '0']) {
      await dialog.getByRole('button', { name: digit, exact: true }).click();
    }

    await expect(length).toHaveValue('24h 00m 00s');

    await page.getByRole('button', { name: 'OK' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('1 step · 24 h')).toBeVisible();
    await expect.poll(() => rightEdge(oneDayStep)).toBeLessThanOrEqual(360);

    await page.reload();

    await expect(oneDayStep).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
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
