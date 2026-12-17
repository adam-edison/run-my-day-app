import { dayFromToday } from './_fixtures/dates';
import {
  chooseRepeatEnds,
  chooseTodayAndDaily,
  dueDateDialog,
  repeatEndsBox,
  setRepeatCount,
} from './_fixtures/due';
import { readEditorRepeatLayout } from './_fixtures/layout';
import { createAccountWithDailyTask, repeatIcon } from './_fixtures/repeat-count';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('undoing a removed repeat after other repeat edits in one visit', () => {
  test('brings back 0 done after the end changed to Endless and back, through removing the repeat, clearing the due date, redo, the keyboard, and reload, and fits the editor at phone size', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const openDueDialog = page.getByRole('button', { name: 'Open the due date dialog' });
    const card = page.getByRole('form', { name: 'Edit task' });
    const editorParts = {
      card,
      repeat: repeatIcon(page),
      dueFields: [page.getByLabel('Due', { exact: true }), openDueDialog],
      steps: card.getByText('Steps', { exact: true }),
    };
    const fittedLayout = {
      isRepeatOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideCard: true,
      arePartsSideBySide: true,
      isRepeatBelowDueFields: true,
      isRepeatAboveSteps: true,
    };
    const oneDone = 'Repeats daily, 3 times · 1 done, 2 left';
    const startedOver = 'Repeats daily, 3 times · 0 done, 3 left';
    await createAccountWithDailyTask(page, 'repeat-edits-undo@example.com');
    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName(oneDone);

    await openDueDialog.click();
    await chooseRepeatEnds(page, 'Ends after 3 times', 'Endless');
    await expect(repeatEndsBox(page, 'Never')).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily');
    await expect(saved).toBeVisible();
    await openDueDialog.click();
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);
    await expect(saved).toBeVisible();
    await openDueDialog.click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.click();
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);
    await expect
      .poll(() => readEditorRepeatLayout(page, editorParts))
      .toEqual({ ...fittedLayout, isEachPartOnOneLine: true });

    await page.getByRole('button', { name: 'Back' }).click();
    await addAndOpenTask(page, 'Antibiotics');
    await chooseTodayAndDaily(page, dayFromToday(0));
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName(oneDone);
    await openDueDialog.click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveCount(0);
    await undo.click();
    await expect(repeatIcon(page)).toHaveAccessibleName(oneDone);
    await expect(saved).toBeVisible();
    await openDueDialog.click();
    await chooseRepeatEnds(page, 'Ends after 3 times', 'Endless');
    await expect(repeatEndsBox(page, 'Never')).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveAccessibleName('Repeats daily');
    await expect(saved).toBeVisible();
    await openDueDialog.click();
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(repeatIcon(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.click();
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(repeatIcon(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.focus();
    await page.keyboard.press('Enter');
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName(startedOver);

    await openDueDialog.click();
    await dialog.getByRole('button', { name: 'Repeat, Daily' }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await setRepeatCount(page, 'Ends after 3 times', '999');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(repeatIcon(page)).toHaveAccessibleName(
      'Repeats every weekday, 999 times · 0 done, 999 left'
    );
    await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toMatchObject(fittedLayout);
  });
});
