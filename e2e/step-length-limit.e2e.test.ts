import { fillNewAccount } from './_fixtures/account';
import { readStepLengthDialogLayout, rightEdge } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step length limit', () => {
  test('stops the step length at 24 hours, saves it, and keeps it after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'day-limit@example.com',
      password: 'a-long-test-password',
    };
    const length = page.getByLabel('Length', { exact: true });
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

    await page.keyboard.type('250000');

    await expect(length).toHaveValue('02h 50m 00s');

    for (let count = 0; count < 5; count += 1) {
      await page.keyboard.press('Backspace');
    }
    await page.keyboard.type('235999');

    await expect(length).toHaveValue('02h 35m 99s');

    for (let count = 0; count < 5; count += 1) {
      await page.keyboard.press('Backspace');
    }
    await page.keyboard.type('2400001');

    await expect(length).toHaveValue('24h 00m 00s');
    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        isLengthTextWhole: true,
      });

    await page.getByRole('button', { name: 'OK' }).click();

    await expect(page.getByText('1 step · 24 h')).toBeVisible();
    await expect.poll(() => rightEdge(oneDayStep)).toBeLessThanOrEqual(390);

    await page.reload();

    await expect(oneDayStep).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 844 });
    await oneDayStep.click();

    await expect
      .poll(() => readStepLengthDialogLayout(page))
      .toEqual({
        isDialogOnScreen: true,
        arePartsInsideDialog: true,
        isLengthTextWhole: true,
      });
  });
});
