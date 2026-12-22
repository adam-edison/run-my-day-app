import { fillNewAccount } from './_fixtures/account';
import { readDigitDialogLayout, readStepRowsLayout } from './_fixtures/step-layout';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { addAndOpenTask, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const fittingRows = {
  areRowsInsideScreenWidth: true,
  areLoopButtonsBesideMoveButtons: true,
  areLengthButtonsAboveLoopButtons: true,
  arePartsApart: true,
  summaryLineCount: 1,
};

const fittingDialog = {
  isDialogOnScreen: true,
  arePartsInsideDialog: true,
  arePartsApart: true,
  isFieldTextWhole: true,
};

test.describe('step loops', () => {
  test('sets, refuses, cancels, undoes, saves, copies, and checks off step loops, and fits on a phone and a desktop', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'step-loops@example.com',
      password: 'a-long-test-password',
    };
    const dialog = page.getByRole('dialog', { name: 'Step loops' });
    const loops = dialog.getByLabel('Loops', { exact: true });
    const steps = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    const firstLoop = steps.nth(0).getByRole('button', { name: /^Change the loop count of / });
    const secondLoop = steps.nth(1).getByRole('button', { name: /^Change the loop count of / });
    const saved = page.getByText('All changes saved');

    await page.setViewportSize({ width: 393, height: 659 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Push-ups');

    await expect(firstLoop).toHaveAccessibleName('Change the loop count of Push-ups, 1 loop');
    await expect(steps.nth(0).getByText(/^× /)).toHaveCount(0);
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step · 5 min')
    ).toBeVisible();
    await expect.poll(() => readStepRowsLayout(page)).toEqual(fittingRows);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readStepRowsLayout(page)).toEqual(fittingRows);
    await page.setViewportSize({ width: 393, height: 659 });

    await firstLoop.click();

    await expect(loops).toHaveValue('');
    await expect(loops).toBeFocused();

    await dialog.getByRole('button', { name: '3', exact: true }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(dialog).toBeHidden();
    await expect(steps.nth(0).getByText('× 3')).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step · 15 min')
    ).toBeVisible();

    await firstLoop.focus();
    await page.keyboard.press('Enter');
    await expect(loops).toBeFocused();
    await page.keyboard.type('12');
    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(firstLoop).toHaveAccessibleName('Change the loop count of Push-ups, 12 loops');
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step · 1 h')
    ).toBeVisible();

    await firstLoop.click();
    await dialog.getByRole('button', { name: '0', exact: true }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(dialog.getByRole('alert')).toHaveText('Enter at least 1 loop.');
    await expect
      .poll(() => readDigitDialogLayout(page, 'Step loops', 'Loops'))
      .toEqual(fittingDialog);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect
      .poll(() => readDigitDialogLayout(page, 'Step loops', 'Loops'))
      .toEqual(fittingDialog);
    await page.setViewportSize({ width: 393, height: 659 });

    await loops.focus();
    await page.keyboard.type('9999');

    await expect(loops).toHaveValue('999');

    await dialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(dialog).toBeHidden();
    await expect(steps.nth(0).getByText('× 12')).toBeVisible();

    await firstLoop.click();
    await page.keyboard.type('1');
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(steps.nth(0).getByText(/^× /)).toHaveCount(0);
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step · 5 min')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();

    await expect(steps.nth(0).getByText('× 12')).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step · 1 h')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Redo' }).click();

    await expect(steps.nth(0).getByText(/^× /)).toHaveCount(0);

    await page.getByRole('button', { name: 'Undo' }).click();

    await expect(steps.nth(0).getByText('× 12')).toBeVisible();

    await page.getByRole('button', { name: 'Add step' }).click();
    await steps
      .nth(1)
      .getByRole('button', { name: /^Change the length of / })
      .click();
    await page.keyboard.type('30');
    await page.keyboard.press('Enter');
    await secondLoop.click();
    await page.keyboard.type('2');
    await page.keyboard.press('Enter');

    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('2 steps · 1 h 1 min')
    ).toBeVisible();
    await expect(saved).toBeVisible();

    await page.reload();

    await expect(steps.nth(0).getByText('× 12')).toBeVisible();
    await expect(steps.nth(1).getByText('× 2')).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('2 steps · 1 h 1 min')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByRole('link', { name: 'Push-ups', exact: true })).toContainText(
      '1 h 1 min'
    );

    await page.getByRole('link', { name: 'Push-ups', exact: true }).click();
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox').nth(0).click();
    await page.getByRole('checkbox').nth(1).click();
    await page.getByRole('button', { name: 'Copy' }).click();
    await page.getByRole('button', { name: 'Paste' }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(steps).toHaveCount(4);
    await expect(steps.nth(2).getByText('× 12')).toBeVisible();
    await expect(steps.nth(3).getByText('× 2')).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('4 steps · 2 h 2 min')
    ).toBeVisible();

    await steps.nth(0).getByRole('checkbox', { name: 'Mark Push-ups done' }).click();
    await page
      .getByRole('dialog', { name: 'How long did it take?' })
      .getByRole('button', {
        name: 'Mark done',
      })
      .click();

    await expect(steps.nth(0).getByText('1 of 12')).toBeVisible();
    await expect(firstLoop).toBeEnabled();

    await steps.nth(1).getByRole('textbox').fill('a'.repeat(200));
    await steps
      .nth(3)
      .getByRole('button', { name: /^Change the length of / })
      .click();
    await page.keyboard.type('235959');
    await page.keyboard.press('Enter');
    await steps
      .nth(3)
      .getByRole('button', { name: /^Change the loop count of / })
      .click();
    await page.keyboard.type('999');
    await page.keyboard.press('Enter');
    await steps.nth(2).getByRole('textbox').fill('');

    await expect(steps.nth(3).getByText('× 999')).toBeVisible();
    await expect(page.getByText('Step 3: Enter a title.')).toBeVisible();
    await expect.poll(() => readStepRowsLayout(page)).toEqual(fittingRows);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readStepRowsLayout(page)).toEqual(fittingRows);
    await page.setViewportSize({ width: 393, height: 659 });

    await steps
      .nth(3)
      .getByRole('button', { name: /^Change the length of / })
      .click();
    await page.keyboard.type('100');
    await page.keyboard.press('Enter');
    await steps.nth(2).getByRole('textbox').fill('Push-ups again');
    await expect(saved).toBeVisible();
    await openHistory(page);

    const entry = await openHistoryEntry(page, { title: 'Push-ups', change: 'Edited' });
    await expect(historyField(entry, 'Loops')).toHaveText('LoopsBefore1After12');
  });
});
