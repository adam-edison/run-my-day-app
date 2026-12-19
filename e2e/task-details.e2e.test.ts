import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { chooseRepeatEnds, dueDateDialog, repeatCountDialog, typeDueTime } from './_fixtures/due';
import { isLevelWithRow, readEditorRepeatLayout, readTaskRowLayout } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('the same task details in the task list and the task editor', () => {
  test('shows the overdue date, the repeat, the status, the priority, and the step count in the row and the editor, hides the empty priority flag, and fits from desktop to small phone width', async ({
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
    const countPanel = repeatCountDialog(page);
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back to tasks' });
    const card = page.getByRole('form', { name: 'Edit task' });
    const dueField = card.getByRole('textbox', { name: 'Due', exact: true });
    const overduePill = card.getByText(`${toIsoDate(threeDaysAgo)} 08:00`, { exact: true });
    const editorRepeat = card.getByRole('img', { name: /^Repeats / });
    const stamps = page.getByRole('link', { name: 'Buy stamps', exact: true });
    const claim = page.getByRole('link', { name: `${longTitle}, Priority 1, Urgent` });
    const claimDue = claim.getByRole('img', { name: `${overdueDate}, overdue`, exact: true });
    const claimRepeat = claim.getByRole('img', { name: 'Repeats weekdays', exact: true });
    const claimRow = {
      row: claim,
      lineParts: [
        claimDue.getByText(overdueDate, { exact: true }),
        claimRepeat.locator('svg'),
        claimRepeat.getByText('weekdays', { exact: true }),
        claim.getByRole('img', { name: 'Priority 1, Urgent' }).locator('svg'),
        claim.getByText('P1', { exact: true }),
      ],
      estimate: claim.getByText('2 steps', { exact: true }),
    };
    const editorParts = {
      card,
      repeat: editorRepeat,
      dueFields: [dueField, page.getByRole('button', { name: 'Open the due date dialog' })],
      steps: card.getByText('Steps', { exact: true }),
    };
    const rowLaidOut = {
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      isEachPartOnOneLine: true,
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
    await page.getByLabel('Task title').fill('Buy stamps');
    await page.getByLabel('Task title').press('Enter');
    await expect(stamps.getByText('1 step', { exact: true })).toBeVisible();
    await expect(stamps.getByText('5 min', { exact: true })).toBeVisible();
    await expect(stamps.getByRole('img', { name: 'No priority' })).toHaveCount(0);
    await expect.poll(() => isLevelWithRow(stamps, stamps.getByText('Buy stamps'))).toBe(true);

    await addAndOpenTask(page, longTitle);
    await expect(card.getByText('1 step · 5 min', { exact: true })).toBeVisible();
    await expect(dueField).toHaveValue('');
    await expect(dueField).not.toHaveAccessibleDescription('Overdue');

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(threeDaysAgo));
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await chooseRepeatEnds(page, 'Never', 'End by a repeat count');
    await countPanel.getByRole('textbox', { name: 'Times left' }).fill('3');
    await countPanel.getByRole('button', { name: 'Set', exact: true }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await typeDueTime(page, '08:00');
    await expect(dueField).toHaveValue(`${toIsoDate(threeDaysAgo)} 08:00`);
    await expect(dueField).toHaveAccessibleDescription('Overdue');
    await expect(overduePill).toBeVisible();
    await expect(overduePill).toHaveCSS('color', red);
    await expect(overduePill).toHaveCSS('background-color', redTint);
    await expect(editorRepeat).toHaveAccessibleName('Repeats every weekday, 3 times left');
    await expect(card.getByText('overdue', { exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Send the photos');
    await expect(card.getByText('2 steps · 10 min', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(claimDue).toBeVisible();
    await expect(claimDue.getByText(overdueDate)).toHaveCSS('color', red);
    await expect(claimDue.getByText(overdueDate)).toHaveCSS('background-color', redTint);
    await expect(claim.getByText('10 min', { exact: true })).toBeVisible();
    await expect(claim).toHaveCSS('border-left-width', '4px');
    await expect(claim.getByRole('img', { name: 'Ready', exact: true })).toBeVisible();
    await expect(claim.getByText(/times left/)).toHaveCount(0);
    await expect.poll(() => readTaskRowLayout(page, claimRow)).toEqual(rowLaidOut);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => readTaskRowLayout(page, claimRow)).toEqual(rowLaidOut);
    await expect.poll(() => isLevelWithRow(stamps, stamps.getByText('Buy stamps'))).toBe(true);

    for (const viewport of [
      { width: 360, height: 680 },
      { width: 375, height: 660 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readTaskRowLayout(page, claimRow)).toEqual(rowLaidOut);
      await claim.click();
      await expect(overduePill).toBeVisible();
      await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toEqual(editorLaidOut);
      await backToTasks.click();
    }

    await stamps.click();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(tomorrow));
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dueField).toHaveValue(toIsoDate(tomorrow));
    await expect(dueField).not.toHaveAccessibleDescription('Overdue');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(stamps.getByRole('img', { name: 'Tomorrow', exact: true })).toBeVisible();
    await expect(stamps).not.toHaveCSS('border-left-width', '4px');
  });
});
