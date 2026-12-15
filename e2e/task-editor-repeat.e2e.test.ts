import { fillNewAccount } from './_fixtures/account';
import {
  dayFromToday,
  toDayLabel,
  toIsoDate,
  toShortWeekdayName,
  toWeekdayName,
} from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { readEditorRepeatLayout, readTaskRowLayout } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('repeat in the task editor', () => {
  test('shows the repeat under the Due fields after Set date, the save, a reload, and an undone clear, fits at desktop and phone width, and fits the overdue task list row on one line', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-editor-repeat@example.com',
      password: 'a-long-test-password',
    };
    const threeDaysAgo = dayFromToday(-3);
    const weekday = toWeekdayName(threeDaysAgo);
    const shortWeekday = toShortWeekdayName(threeDaysAgo);
    const weekly = `weekly on ${weekday}`;
    const dialog = dueDateDialog(page);
    const dueDate = page.getByLabel('Due date', { exact: true });
    const dueTime = page.getByLabel('Due time', { exact: true });
    const saved = page.getByText('All changes saved');
    const card = page.getByRole('form', { name: 'Edit task' });
    const repeat = card.getByRole('img', { name: /^Repeats / });
    const repeatIcon = repeat.locator('svg');
    const repeatText = repeat.getByText(weekly, { exact: true });
    const recycling = page.getByRole('link', { name: 'Take out recycling', exact: true });
    const rowRepeat = recycling.getByRole('img', { name: `Repeats ${shortWeekday}` });
    const rowDue = recycling.getByRole('img', { name: `${shortWeekday}, overdue` });
    const editorParts = {
      card,
      repeat,
      dueFields: [
        dueDate,
        dueTime,
        page.getByRole('button', { name: 'Open the due date dialog' }),
        page.getByRole('button', { name: 'Open the due time dialog' }),
      ],
      steps: card.getByText('Steps', { exact: true }),
    };
    const rowParts = {
      row: recycling,
      lineParts: [
        rowDue.getByText(shortWeekday, { exact: true }),
        rowRepeat.locator('svg'),
        rowRepeat.getByText(shortWeekday, { exact: true }),
      ],
      estimate: recycling.getByText(/^\d+ min$/),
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
    const rowLaidOut = {
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      isEachPartOnOneLine: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Take out recycling');
    await expect(dueDate).toHaveValue('');
    await expect(dueTime).toHaveValue('');
    await expect(repeat).toHaveCount(0);

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();

    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(threeDaysAgo));
    await expect(
      dialog.getByRole('button', { name: toDayLabel(threeDaysAgo), exact: true })
    ).toHaveAttribute('aria-pressed', 'true');

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await expect(page.getByRole('radio', { name: `Weekly on ${weekday}` })).toBeVisible();

    await page.getByRole('radio', { name: `Weekly on ${weekday}` }).click();
    await expect(
      dialog.getByRole('button', { name: `Repeat, Weekly on ${weekday}` })
    ).toBeVisible();

    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toBeHidden();
    await expect(dueDate).toHaveValue(toIsoDate(threeDaysAgo));
    await expect(repeat).toHaveAccessibleName(`Repeats ${weekly}`);
    await expect(repeatIcon).toBeVisible();
    await expect(repeatText).toBeVisible();

    await expect(saved).toBeVisible();
    await expect(repeatText).toBeVisible();

    await page.reload();
    await expect(card.getByLabel('Title', { exact: true })).toHaveValue('Take out recycling');
    await expect(repeat).toHaveAccessibleName(`Repeats ${weekly}`);
    await expect(repeatIcon).toBeVisible();
    await expect(repeatText).toBeVisible();
    await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toEqual(editorLaidOut);

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(dueDate).toHaveValue('');
    await expect(repeat).toHaveCount(0);

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(dueDate).toHaveValue(toIsoDate(threeDaysAgo));
    await expect(repeatIcon).toBeVisible();
    await expect(repeatText).toBeVisible();
    await expect(saved).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(repeatText).toBeVisible();
    await expect.poll(() => readEditorRepeatLayout(page, editorParts)).toEqual(editorLaidOut);

    await page.getByRole('button', { name: 'Back to tasks' }).click();
    await expect(rowRepeat).toBeVisible();
    expect(await readTaskRowLayout(page, rowParts)).toEqual(rowLaidOut);
  });
});
