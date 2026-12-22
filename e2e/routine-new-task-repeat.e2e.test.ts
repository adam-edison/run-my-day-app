import { dayFromToday } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { readTaskRowLayout } from './_fixtures/task-row-layout';
import { openAddPicker, openRoutineWithTasks, toDailyEntryParts } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, repeatRow, toDueRowName } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

const middayMilliseconds = 12 * 60 * 60 * 1000;

const laidOut = {
  isRowOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideRow: true,
  arePartsSideBySide: true,
  areLinePartsCentered: true,
  areLinesStacked: true,
  isEachPartOnOneLine: true,
};

test.describe('new task added from the routine editor', () => {
  test('repeats a new task daily from today, brings it back tomorrow after a run, lets the task editor remove the repeat, and leaves a chosen existing task unchanged', async ({
    page,
  }) => {
    const today = toDueRowName(dayFromToday(0));
    const tomorrow = toDueRowName(dayFromToday(1));
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const stretch = entries.getByRole('listitem', { name: 'Stretch', exact: true });
    const read = entries.getByRole('listitem', { name: 'Read', exact: true });
    const dueField = dueRow(page);
    const editorRepeat = page.getByRole('button', { name: 'Repeat, Daily', exact: true });
    const saved = page.getByText('All changes saved').locator('visible=true');
    const taskField = page.getByLabel('Task title');
    const entryField = page.getByRole('combobox', { name: 'Task or routine' });
    await page.clock.setFixedTime(dayFromToday(0).getTime() + middayMilliseconds);
    await openRoutineWithTasks(page, 'routine-new-task-repeat@example.com', ['Stretch']);

    await expect(stretch.getByRole('img', { name: 'Today', exact: true })).toBeVisible();
    await expect(stretch.getByRole('img', { name: 'Repeats daily', exact: true })).toBeVisible();
    await page.reload();
    await expect(stretch.getByRole('img', { name: 'Today', exact: true })).toBeVisible();
    await expect(stretch.getByRole('img', { name: 'Repeats daily', exact: true })).toBeVisible();

    await stretch.getByRole('link').click();
    await expect(dueField).toHaveAccessibleName(today);
    await expect(editorRepeat).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await page.getByRole('button', { name: 'Start Morning routine' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();

    await page.goto('/tasks');
    const stretchTask = page.getByRole('link', { name: 'Stretch', exact: true });
    await expect(stretchTask.getByRole('img', { name: 'Tomorrow', exact: true })).toBeVisible();
    await expect(
      stretchTask.getByRole('img', { name: 'Repeats daily', exact: true })
    ).toBeVisible();

    await stretchTask.click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueField).toHaveAccessibleName(tomorrow);
    await dueRow(page).click();
    await dueDateDialog(page).getByRole('button', { name: 'Remove the repeat' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(dueField).toHaveAccessibleName(tomorrow);
    await expect(repeatRow(page)).toHaveAccessibleName("Repeat, Doesn't repeat");
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await taskField.fill('Read');
    await taskField.press('Enter');
    await expect(page.getByRole('link', { name: 'Read', exact: true })).toBeVisible();
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await expect(stretch.getByRole('img', { name: 'Tomorrow', exact: true })).toBeVisible();
    await expect(stretch.getByRole('img', { name: /^Repeats / })).toHaveCount(0);
    await openAddPicker(page);
    await entryField.fill('Rea');
    await page
      .getByRole('listbox', { name: 'Matching tasks and routines' })
      .getByRole('option', { name: 'Add Read' })
      .click();
    await expect(entryField).toBeHidden();

    await expect(read).toBeVisible();
    await expect(saved).toBeVisible();
    await expect(read.getByRole('img', { name: /^Repeats / })).toHaveCount(0);
    await expect(read.getByText(/^(Today|Tomorrow)/)).toHaveCount(0);
  });

  test('fits a new task row with its due date and repeat at desktop and phone sizes, with the shortest and the longest title', async ({
    page,
  }) => {
    const longTitle = `Stretch ${'the hamstrings and the calves slowly '.repeat(6)}`
      .slice(0, 200)
      .trim();
    await page.clock.setFixedTime(dayFromToday(0).getTime() + middayMilliseconds);
    await openRoutineWithTasks(page, 'routine-new-task-repeat-fit@example.com', [
      'Stretch',
      longTitle,
    ]);

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      for (const title of ['Stretch', longTitle]) {
        const parts = toDailyEntryParts(page, title);
        await parts.row.scrollIntoViewIfNeeded();
        await expect.poll(() => readTaskRowLayout(page, parts)).toEqual(laidOut);
      }
    }
  });

  test.describe('with the time zone fixed on another device', () => {
    test.use({ timezoneId: 'Etc/GMT+11' });

    test('makes the new task due today in the fixed time zone, not in the device time zone', async ({
      page,
    }) => {
      const kiritimatiDate = new Date().toLocaleDateString('en-CA', {
        timeZone: 'Pacific/Kiritimati',
      });
      const kiritimatiToday = new Date(`${kiritimatiDate}T00:00:00`);
      const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
      const taskField = page.getByRole('combobox', { name: 'Task or routine' });
      await openRoutineWithTasks(page, 'routine-new-task-time-zone@example.com', ['Shower']);
      const settings = {
        dayStartsAt: '00:00',
        timeZoneMode: 'fixed',
        timeZone: 'Pacific/Kiritimati',
        firstDayOfWeek: 'monday',
      };
      await page.request.put('/api/settings/day-and-time', {
        headers: { 'X-CSRF-Token': 'orpc' },
        data: settings,
        failOnStatusCode: true,
      });
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      const shower = entries.getByRole('listitem', { name: 'Shower', exact: true });
      await expect(shower.getByRole('img', { name: /, overdue$/ })).toBeVisible();

      await openAddPicker(page);
      await taskField.fill('Stretch');
      await taskField.press('Enter');
      await expect(taskField).toBeHidden();
      const stretch = entries.getByRole('listitem', { name: 'Stretch', exact: true });
      await expect(stretch.getByRole('img', { name: 'Today', exact: true })).toBeVisible();
      await stretch.getByRole('link').click();

      await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(kiritimatiToday));
      await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Daily');
    });
  });
});
