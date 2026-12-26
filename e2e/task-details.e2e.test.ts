import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog, setRepeatCount, typeDueTime } from './_fixtures/due';
import { readEditorRepeatLayout } from './_fixtures/layout';
import { addAndOpenTask, addTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, endsRow, repeatRow, toDueRowName, toFullDayText } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('the same task details in the task list and the task editor', () => {
  test('shows the overdue date, the repeat, the status, the step count, and the times left in the editor, shows the same date and status in the row, and fits at phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-details@example.com',
      password: 'a-long-test-password',
    };
    const red = 'rgb(168, 50, 31)';
    const redTint = 'rgba(168, 50, 31, 0.14)';
    const threeDaysAgo = dayFromToday(-3);
    const tomorrow = dayFromToday(1);
    const overdueDate = `${toShortWeekdayName(threeDaysAgo)} 08:00`;
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back' });
    const card = page.getByRole('form', { name: 'Edit task' });
    const dueField = dueRow(page);
    const overduePill = dueField.getByText(`${toFullDayText(threeDaysAgo)}, 08:00`, {
      exact: true,
    });
    const editorRepeat = repeatRow(page);
    const stamps = page.getByRole('link', { name: /^Buy stamps/ });
    const claim = page.getByRole('link', { name: new RegExp(`^${longTitle}`) });
    const editorParts = {
      card,
      repeat: editorRepeat,
      dueFields: [dueField],
      steps: card.getByText('Steps', { exact: true }),
    };
    const editorLaidOut = {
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
    await addTask(page, 'Buy stamps');
    await expect(stamps).toHaveAccessibleName('Buy stamps');

    await addAndOpenTask(page, longTitle);
    await expect(card.getByText('1 step · 5 min', { exact: true })).toBeVisible();
    await expect(dueField).toHaveAccessibleName('Due, No due date');

    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(threeDaysAgo));
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await typeDueTime(page, '08:00');
    await expect(dueField).toHaveAccessibleName(`${toDueRowName(threeDaysAgo, '08:00')}, overdue`);
    await expect(overduePill).toBeVisible();
    await expect(overduePill).toHaveCSS('color', red);
    await expect(overduePill).toHaveCSS('background-color', redTint);
    await expect(editorRepeat).toHaveAccessibleName('Repeat, Every weekday');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');
    await expect(card.getByText('overdue', { exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Send the photos');
    await expect(card.getByText('2 steps · 10 min', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(claim).toHaveAccessibleName(`${longTitle}, ${overdueDate}, overdue`);
    await expect(claim.getByText(overdueDate)).toHaveCSS('color', red);
    await expect(claim.getByText(overdueDate)).toHaveCSS('background-color', redTint);
    await expect(claim.getByRole('img', { name: 'Ready', exact: true })).toBeVisible();

    await claim.click();
    await expect(overduePill).toBeVisible();
    await editorRepeat.scrollIntoViewIfNeeded();
    await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toEqual(editorLaidOut);
    await backToTasks.click();

    await stamps.click();
    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(tomorrow));
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dueField).toHaveAccessibleName(toDueRowName(tomorrow));
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(stamps).toHaveAccessibleName('Buy stamps, Tomorrow');
  });
});
