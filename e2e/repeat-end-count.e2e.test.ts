import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import {
  chooseTodayAndDaily,
  dueDateDialog,
  repeatCountDialog,
  repeatEndsBox,
  setRepeatCount,
} from './_fixtures/due';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { readEditorRepeatLayout } from './_fixtures/layout';
import { addAndOpenTask, completeAllSteps, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, endsRow, toDueRowName } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('repeat end count', () => {
  test('keeps the number of times, counts each completion, keeps the completions when the number changes, refuses a number not above them, and fits in the editor at desktop and phone sizes', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'repeat-end-count@example.com',
      password: 'a-long-test-password',
    };
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    const dialog = dueDateDialog(page);
    const countPanel = repeatCountDialog(page);
    const times = countPanel.getByRole('textbox', { name: 'Number of times' });
    const dueDate = dueRow(page);
    const saved = page.getByText('All changes saved');
    const card = page.getByRole('form', { name: 'Edit task' });
    const repeat = endsRow(page);
    const editorParts = {
      card,
      repeat,
      dueFields: [dueDate],
      steps: card.getByText('Steps', { exact: true }),
    };
    const oneLineLayout = {
      isRepeatOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideCard: true,
      arePartsSideBySide: true,
      isEachPartOnOneLine: true,
      isRepeatBelowDueFields: true,
      isRepeatAboveSteps: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();

    await addAndOpenTask(page, 'Antibiotics');
    await chooseTodayAndDaily(page, today);
    await setRepeatCount(page, 'Never', '3');
    await expect(repeatEndsBox(page, 'Ends after 3 times')).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeat).toHaveAccessibleName('Ends, After 3 times, 3 left');
    await expect(saved).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(dueDate).toHaveAccessibleName(toDueRowName(tomorrow));
    await expect(repeat).toHaveAccessibleName('Ends, After 3 times, 2 left');

    await dueRow(page).click();
    await expect(repeatEndsBox(page, 'Ends after 3 times')).toBeVisible();
    await setRepeatCount(page, 'Ends after 3 times', '1');
    await expect(
      countPanel.getByText('Choose more than 1 time, because this task has been done 1 time.')
    ).toBeVisible();

    await times.fill('10');
    await expect(
      countPanel.getByText('Choose more than 1 time, because this task has been done 1 time.')
    ).toBeHidden();
    await countPanel.getByRole('button', { name: 'Set', exact: true }).click();
    await expect(repeatEndsBox(page, 'Ends after 10 times')).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeat).toHaveAccessibleName('Ends, After 10 times, 9 left');
    await expect(saved).toBeVisible();

    await page.reload();
    await expect(repeat).toHaveAccessibleName('Ends, After 10 times, 9 left');
    await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toEqual(oneLineLayout);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toEqual(oneLineLayout);

    await openHistory(page);
    const entry = await openHistoryEntry(page, { title: 'Antibiotics', change: 'Edited' });
    await expect(historyField(entry, 'Repeat')).toContainText('3 times · 1 done, 2 left');
    await entry.getByRole('button', { name: 'Close' }).click();

    await openPlan(page);
    await addAndOpenTask(page, 'Write the weekly report');
    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(today));
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await setRepeatCount(page, 'Never', '999');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeat).toHaveAccessibleName('Ends, After 999 times, 999 left');

    for (const viewport of [
      { width: 393, height: 659 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() => readEditorRepeatLayout(page, editorParts))
        .toMatchObject({
          isRepeatOnScreen: true,
          isPageInsideScreenWidth: true,
          arePartsInsideCard: true,
          arePartsSideBySide: true,
          isRepeatBelowDueFields: true,
          isRepeatAboveSteps: true,
        });
    }
  });
});
