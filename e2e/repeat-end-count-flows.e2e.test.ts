import { blockChangeStream } from './_fixtures/change-stream';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog, repeatCountDialog, setRepeatCount, removeRepeat } from './_fixtures/due';
import { createAccountWithDailyTask, pressTabUntilFocused } from './_fixtures/repeat-count';
import { readHistoryFieldTexts } from './_fixtures/history';
import { completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, endsRow } from './_fixtures/detail-rows';

test.describe('repeat end count flows', () => {
  test('counts 1 completion after complete, undo, and complete again, keeps them through a pattern change, and starts over at 0 done after a removed repeat', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const toast = page.getByRole('status').filter({ hasText: 'Completed. Next due' });
    await createAccountWithDailyTask(page, 'repeat-count-undo@example.com');

    await completeAllSteps(page, 'Ready');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');
    await toast.getByRole('button', { name: 'Undo the completion' }).click();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');

    await completeAllSteps(page, 'Ready');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');

    await dueRow(page).click();
    await dialog.getByRole('button', { name: 'Repeat, Daily' }).click();
    await page.getByRole('menuitem', { name: /^Weekly on / }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');

    await dueRow(page).click();
    await dialog.getByRole('button', { name: /^Repeat, Weekly on / }).click();
    await page.getByRole('menuitem', { name: 'Daily' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');
    await completeAllSteps(page, 'Ready');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 1 left');

    await dueRow(page).click();
    await removeRepeat(page);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(endsRow(page)).toHaveCount(0);
    await dueRow(page).click();
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Daily' }).click();
    await setRepeatCount(page, 'Endless', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');

    await openHistory(page);
    const statusRow = { title: 'Vitamins', change: 'Done', kind: 'Task' };
    const editRow = { title: 'Vitamins', change: 'Edited' };
    const statuses = await readHistoryFieldTexts(page, statusRow, 'Status');
    const repeats = await readHistoryFieldTexts(page, editRow, 'Repeat');
    expect(statuses.filter(text => text.endsWith('AfterDone'))).toHaveLength(2);
    expect(repeats.filter(text => text.endsWith('3 times · 2 done, 1 left'))).toHaveLength(1);
  });

  test('refuses a number not above the completions made on another device with its own message, and shows those completions after the other device saves', async ({
    page,
    openOtherDevice,
  }) => {
    const refusal =
      'This task was completed elsewhere, so the number of times is now too low. ' +
      'Choose a higher number to save.';
    await createAccountWithDailyTask(page, 'repeat-count-stale-tab@example.com');
    const staleDevice = await openOtherDevice();
    await blockChangeStream(staleDevice);
    await staleDevice.goto(page.url());
    await expect(endsRow(staleDevice)).toHaveAccessibleName('Ends, After 3 times, 3 left');

    await page.bringToFront();
    await completeAllSteps(page, 'Ready');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');

    await staleDevice.bringToFront();
    await dueRow(staleDevice).click();
    await setRepeatCount(staleDevice, 'After 3 times', '1');
    await dueDateDialog(staleDevice).getByRole('button', { name: 'Set date' }).click();
    await expect(staleDevice.getByRole('alert').filter({ hasText: refusal })).toBeVisible();
    await expect(staleDevice.getByText('Not saved.', { exact: true })).toBeVisible();

    await dueRow(staleDevice).click();
    await setRepeatCount(staleDevice, 'After 1 time', '5');
    await dueDateDialog(staleDevice).getByRole('button', { name: 'Set date' }).click();
    await expect(staleDevice.getByText('All changes saved')).toBeVisible();
    await expect(endsRow(staleDevice)).toHaveAccessibleName('Ends, After 5 times, 4 left');
    await expect(staleDevice.getByRole('alert').filter({ hasText: refusal })).toHaveCount(0);

    await page.bringToFront();
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 5 times, 4 left');
  });

  test('sets the number with the keyboard alone, and Escape closes only the top dialog and keeps the date dialog open', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const countPanel = repeatCountDialog(page);
    const times = countPanel.getByRole('textbox', { name: 'Number of times' });
    const endsBox = dialog.getByRole('button', { name: /^Repeat ends, / });
    const byCount = page.getByRole('menuitem', { name: 'End by a repeat count' });
    await createAccountWithDailyTask(page, 'repeat-count-keyboard@example.com');

    await pressTabUntilFocused(page, dueRow(page));
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(
      toIsoDate(dayFromToday(0))
    );
    await pressTabUntilFocused(page, endsBox);
    await page.keyboard.press('Enter');
    await expect(byCount).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(byCount).toBeHidden();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(endsBox).toBeFocused();

    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, byCount);
    await page.keyboard.press('Enter');
    await expect(times).toBeFocused();
    await expect(times).toHaveValue('3');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('6');
    await page.keyboard.press('Escape');
    await expect(countPanel).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(endsBox).toHaveAccessibleName('Repeat ends, After 3 times, 3 left');

    await pressTabUntilFocused(page, endsBox);
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, byCount);
    await page.keyboard.press('Enter');
    await expect(times).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('6');
    await page.keyboard.press('Enter');
    await expect(countPanel).toBeHidden();
    await expect(endsBox).toHaveAccessibleName('Repeat ends, After 6 times, 6 left');
    await pressTabUntilFocused(page, dialog.getByRole('button', { name: 'Set date' }));
    await page.keyboard.press('Enter');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 6 times, 6 left');
  });
});
