import { fillNewAccount } from './_fixtures/account';
import { readDigitDialogLayout, readStepRowsLayout } from './_fixtures/step-layout';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { addAndOpenTask, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import {
  closeStep,
  fillNewStep,
  openAdd,
  openStep,
  setLength,
  setLoops,
} from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const fittingRows = {
  areRowsInsideScreenWidth: true,
  isEachRowOnOneLine: true,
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
  test('sets, refuses, cancels, undoes, saves, copies, and checks off step loops, and fits the screen', async ({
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
    const loopRow = page.getByRole('button', { name: /^Loops, / });
    const saved = page.getByText('All changes saved');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Push-ups');

    await expect(steps.nth(0).getByRole('img', { name: /^Loops: / })).toHaveCount(0);
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 5 min')
    ).toBeVisible();
    await expect.poll(() => readStepRowsLayout(page)).toEqual(fittingRows);
    await openStep(page, 'Push-ups');
    await expect(loopRow).toHaveAccessibleName('Loops, 1');

    await loopRow.click();

    await expect(loops).toHaveValue('');
    await expect(loops).toBeFocused();

    await dialog.getByRole('button', { name: '3', exact: true }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(dialog).toBeHidden();
    await closeStep(page);
    await expect(steps.nth(0).getByRole('img', { name: 'Loops: 3' })).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 15 min')
    ).toBeVisible();

    await openStep(page, 'Push-ups');
    await loopRow.focus();
    await page.keyboard.press('Enter');
    await expect(loops).toBeFocused();
    await page.keyboard.type('12');
    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(loopRow).toHaveAccessibleName('Loops, 12');
    await closeStep(page);
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 1 h')
    ).toBeVisible();

    await openStep(page, 'Push-ups');
    await loopRow.click();
    await dialog.getByRole('button', { name: '0', exact: true }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(dialog.getByRole('alert')).toHaveText('Enter at least 1 loop.');
    await expect
      .poll(() => readDigitDialogLayout(page, 'Step loops', 'Loops'))
      .toEqual(fittingDialog);

    await loops.focus();
    await page.keyboard.type('9999');

    await expect(loops).toHaveValue('999');

    await dialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(dialog).toBeHidden();
    await closeStep(page);
    await expect(steps.nth(0).getByRole('img', { name: 'Loops: 12' })).toBeVisible();

    await setLoops(page, { name: 'Push-ups', to: 1 });

    await expect(steps.nth(0).getByRole('img', { name: /^Loops: / })).toHaveCount(0);
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 5 min')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();

    await expect(steps.nth(0).getByRole('img', { name: 'Loops: 12' })).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('1 step, 1 h')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Redo' }).click();

    await expect(steps.nth(0).getByRole('img', { name: /^Loops: / })).toHaveCount(0);

    await page.getByRole('button', { name: 'Undo' }).click();

    await expect(steps.nth(0).getByRole('img', { name: 'Loops: 12' })).toBeVisible();

    await openAdd(page, 'Step');
    const add = page.getByRole('dialog', { name: 'Add a step' });
    await add.getByRole('button', { name: 'Length, 5 min' }).click();
    await page.keyboard.type('30');
    await page.keyboard.press('Enter');
    await add.getByRole('button', { name: 'Loops, 1 loop' }).click();
    await page.keyboard.type('2');
    await page.keyboard.press('Enter');
    await expect(add.getByRole('button', { name: 'Loops, 2 loops' })).toBeVisible();
    await fillNewStep(page, { name: 'Plank' });

    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('2 steps, 1 h 1 min')
    ).toBeVisible();
    await expect(saved).toBeVisible();

    await page.reload();

    await expect(steps.nth(0).getByRole('img', { name: 'Loops: 12' })).toBeVisible();
    await expect(steps.nth(1).getByRole('img', { name: 'Loops: 2' })).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('2 steps, 1 h 1 min')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await page.getByRole('link', { name: 'Push-ups', exact: true }).click();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Push-ups' }).click();
    await page.getByRole('checkbox', { name: 'Select Plank' }).click();
    await page.getByRole('button', { name: 'Copy' }).click();
    await page.getByRole('button', { name: 'Paste' }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(steps).toHaveCount(4);
    await expect(steps.nth(2).getByRole('img', { name: 'Loops: 12' })).toBeVisible();
    await expect(steps.nth(3).getByRole('img', { name: 'Loops: 2' })).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('4 steps, 2 h 2 min')
    ).toBeVisible();

    await steps.nth(0).getByRole('checkbox', { name: 'Mark Push-ups done' }).click();
    await page
      .getByRole('dialog', { name: 'How long did it take?' })
      .getByRole('button', {
        name: 'Mark done',
      })
      .click();

    await expect(steps.nth(0).getByText('1 of 12')).toBeVisible();

    await steps.nth(1).getByRole('button', { name: 'Settings of Plank' }).click();
    await page.getByLabel('Step name').fill('a'.repeat(200));
    await closeStep(page);
    await setLength(page, { name: 'Plank', digits: '235959' });
    await setLoops(page, { name: 'Plank', to: 999 });
    await steps.nth(2).getByRole('button', { name: 'Settings of Push-ups' }).click();
    await page.getByLabel('Step name').fill('');
    await expect(page.getByRole('alert')).toHaveText('Step 3: Enter a title.');
    await closeStep(page);

    await expect(steps.nth(3).getByRole('img', { name: 'Loops: 999' })).toBeVisible();
    await expect(page.getByText('Step 3: Enter a title.')).toBeVisible();
    await expect.poll(() => readStepRowsLayout(page)).toEqual(fittingRows);

    await setLength(page, { name: 'Plank', digits: '100' });
    await steps
      .nth(2)
      .getByRole('button', { name: /^Settings of / })
      .click();
    await page.getByLabel('Step name').fill('Push-ups again');
    await closeStep(page);
    await expect(saved).toBeVisible();
    await openHistory(page);

    const entry = await openHistoryEntry(page, { title: 'Push-ups', change: 'Edited' });
    await expect(historyField(entry, 'Loops')).toHaveText('LoopsBefore1After12');
  });
});
