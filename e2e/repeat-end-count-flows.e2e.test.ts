import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog, repeatCountDialog, setRepeatCount } from './_fixtures/due';
import {
  createAccountWithDailyTask,
  pressTabUntilFocused,
  repeatIcon,
} from './_fixtures/repeat-count';
import { readHistoryFieldTexts } from './_fixtures/history';
import { completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('repeat end count flows', () => {
  test('counts 1 completion after complete, undo, and complete again, keeps them through a pattern change, and starts over at 0 done after a removed repeat', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const toast = page.getByRole('status').filter({ hasText: 'Completed. Next due' });
    await createAccountWithDailyTask(page, 'repeat-count-undo@example.com');

    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 1 done, 2 left');
    await toast.getByRole('button', { name: 'Undo the completion' }).click();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 0 done, 3 left');
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 0 done, 3 left');

    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 1 done, 2 left');
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 1 done, 2 left');

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: 'Repeat, Daily' }).click();
    await page.getByRole('radio', { name: /^Weekly on / }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(repeatIcon(page)).toHaveAccessibleName(
      /^Repeats weekly on \w+, 3 times · 1 done, 2 left$/
    );

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: /^Repeat, Weekly on / }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 1 done, 2 left');
    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 2 done, 1 left');

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(repeatIcon(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 0 done, 3 left');

    await openHistory(page);
    const statusRow = { title: 'Vitamins', change: 'Status changed', kind: 'Task' };
    const editRow = { title: 'Vitamins', change: 'Edited' };
    const statuses = await readHistoryFieldTexts(page, statusRow, 'Status');
    const repeats = await readHistoryFieldTexts(page, editRow, 'Repeat');
    expect(statuses.filter(text => text.endsWith('AfterDone'))).toHaveLength(2);
    expect(repeats.filter(text => text.endsWith('3 times · 2 done, 1 left'))).toHaveLength(1);
  });

  test('refuses a number not above the completions made in another tab with its own message, and shows those completions after the other tab saves', async ({
    page,
    context,
  }) => {
    const refusal =
      'This task was completed elsewhere, so the number of times is now too low. ' +
      'Choose a higher number to save.';
    await createAccountWithDailyTask(page, 'repeat-count-stale-tab@example.com');
    const staleTab = await context.newPage();
    await staleTab.setViewportSize({ width: 393, height: 659 });
    await staleTab.goto(page.url());
    await expect(repeatIcon(staleTab)).toHaveAccessibleName(
      'Repeats daily, 3 times · 0 done, 3 left'
    );

    await page.bringToFront();
    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 3 times · 1 done, 2 left');

    await staleTab.bringToFront();
    await staleTab.getByRole('button', { name: 'Open the due date dialog' }).click();
    await setRepeatCount(staleTab, 'Ends after 3 times', '1');
    await dueDateDialog(staleTab).getByRole('button', { name: 'Set date' }).click();
    await expect(staleTab.getByRole('alert').filter({ hasText: refusal })).toBeVisible();
    await expect(staleTab.getByText('Not saved.', { exact: true })).toBeVisible();

    await staleTab.getByRole('button', { name: 'Open the due date dialog' }).click();
    await setRepeatCount(staleTab, 'Ends after 1 time', '5');
    await dueDateDialog(staleTab).getByRole('button', { name: 'Set date' }).click();
    await expect(staleTab.getByText('All changes saved')).toBeVisible();
    await expect(repeatIcon(staleTab)).toHaveAccessibleName(
      'Repeats daily, 5 times · 1 done, 4 left'
    );
    await expect(staleTab.getByRole('alert').filter({ hasText: refusal })).toHaveCount(0);

    await page.bringToFront();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 5 times · 1 done, 4 left');
  });

  test('sets the number with the keyboard alone, and Escape closes only the count dialog and keeps the date dialog open under the menu', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const countPanel = repeatCountDialog(page);
    const times = countPanel.getByRole('textbox', { name: 'Number of times' });
    const endsBox = dialog.getByRole('button', { name: /^Repeat ends, / });
    const byCount = page.getByRole('radio', { name: 'End by a repeat count' });
    await createAccountWithDailyTask(page, 'repeat-count-keyboard@example.com');

    await pressTabUntilFocused(page, page.getByLabel('Due', { exact: true }));
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(
      toIsoDate(dayFromToday(0))
    );
    await pressTabUntilFocused(page, endsBox);
    await page.keyboard.press('Enter');
    await expect(byCount).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(byCount).toBeVisible();

    await pressTabUntilFocused(page, byCount);
    await page.keyboard.press('Enter');
    await expect(times).toBeFocused();
    await expect(times).toHaveValue('3');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('6');
    await page.keyboard.press('Escape');
    await expect(countPanel).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(endsBox).toHaveAccessibleName('Repeat ends, Ends after 3 times');

    await pressTabUntilFocused(page, endsBox);
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, byCount);
    await page.keyboard.press('Enter');
    await expect(times).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('6');
    await page.keyboard.press('Enter');
    await expect(countPanel).toBeHidden();
    await expect(endsBox).toHaveAccessibleName('Repeat ends, Ends after 6 times');
    await pressTabUntilFocused(page, dialog.getByRole('button', { name: 'Set date' }));
    await page.keyboard.press('Enter');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily, 6 times · 0 done, 6 left');
  });
});
