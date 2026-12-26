import { createAccount } from './_fixtures/account';
import { isInsideScreen, readBox } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueRow, repeatRow, toDueRowName } from './_fixtures/detail-rows';
import { typeDueDate } from './_fixtures/due';
import { addCleaningTask } from './_fixtures/editor-tasks';
import { keptRunControls } from './_fixtures/kept-run';
import { bottomEdge } from './_fixtures/layout';
import { notesRow } from './_fixtures/notes-page';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { openTask } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

const dailyRepeat = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'never' },
};

test.describe('the task page', () => {
  test('shows the main rows above the steps, no control for a missing feature, and the bar of the app alone at the bottom', async ({
    page,
  }) => {
    const form = page.getByRole('form', { name: 'Edit task' });
    await createAccount(page, 'task-page-rows@example.com');
    await openTask(page, await addCleaningTask(page));

    await expect(form.getByLabel('Title', { exact: true })).toHaveValue('Clean the kitchen');
    const rowNames = await form
      .getByRole('button', { name: /^(Status|Priority|Due|Repeat|Ends|Last done|Notes), / })
      .evaluateAll(rows => rows.map(row => row.ariaLabel));
    expect(rowNames).toEqual([
      'Status, Ready',
      'Priority, No priority',
      'Due, No due date',
      "Repeat, Doesn't repeat",
      'Notes, None, 0 comments',
    ]);
    await expect(form.getByRole('group', { name: /^(Ends|Last done), / })).toHaveCount(0);
    expect((await readBox(page.getByRole('list', { name: 'Steps' }))).y).toBeGreaterThan(
      (await readBox(notesRow(page))).y
    );
    for (const name of ['Start', 'Tags', 'Metric', 'Task settings', 'Text styles', 'Duplicate']) {
      await expect(page.getByRole('button', { name })).toHaveCount(0);
    }
    await expect(page.getByRole('toolbar')).toHaveCount(0);
    await expect.poll(() => bottomEdge(page.getByRole('tablist', { name: 'Areas' }))).toBe(659);
  });

  test('keeps the top bar in place at the end of a long task, with the last step above the bottom bar and above the run bar', async ({
    page,
  }) => {
    const { minimize, runBar } = keptRunControls(page);
    const back = page.getByRole('button', { name: 'Back to tasks', exact: true });
    const lastStep = page.getByLabel('Step 12', { exact: true });
    await createAccount(page, 'task-page-scroll@example.com');
    const task = await addCleaningTask(page);
    await addRoutine(page, 'Evening routine', [task]);
    await openTask(page, task);
    await expect(lastStep).toBeVisible();
    const top = (await readBox(back)).y;

    await page.mouse.move(195, 400);
    await page.mouse.wheel(0, 5000);
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const areasTop = (await readBox(areas)).y;
    await expect.poll(() => bottomEdge(lastStep)).toBeLessThanOrEqual(areasTop);
    expect((await readBox(back)).y).toBe(top);
    expect(await isInsideScreen(page, back)).toBe(true);

    await startRoutine(page, 'Evening routine');
    await minimize.click();
    await expect(page).toHaveURL('/routines');
    await openTask(page, task);
    await expect(runBar).toBeVisible();
    await expect(lastStep).toBeAttached();
    await page.mouse.move(195, 400);
    await page.mouse.wheel(0, 5000);
    const runBarTop = (await readBox(runBar)).y;
    await expect.poll(() => bottomEdge(lastStep)).toBeLessThanOrEqual(runBarTop);
  });

  test('shows only the statuses in the status menu, and shows a late date in red and says that it is overdue', async ({
    page,
  }) => {
    const late = dayFromToday(-3);
    await createAccount(page, 'task-page-late@example.com');
    await openTask(page, await addCleaningTask(page));
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await expect(page.getByRole('menu', { name: 'Status' })).toHaveText(
      /^InboxReadyStartedDoneCanceledArchived$/
    );
    await page.keyboard.press('Escape');

    await typeDueDate(page, toIsoDate(late));
    await expect(dueRow(page)).toHaveAccessibleName(`Due, ${toShortWeekdayName(late)}, overdue`);
    await expect(dueRow(page).getByText(toShortWeekdayName(late), { exact: true })).toHaveCSS(
      'color',
      'rgb(168, 50, 31)'
    );
  });

  test('clears the date and the repeat of a task with the X, and brings both back with Undo', async ({
    page,
  }) => {
    await createAccount(page, 'task-page-clear@example.com');
    const task = await addTask(page, {
      title: 'Water the plants',
      status: 'ready',
      due: { date: toIsoDate(dayFromToday(0)), time: null, isOptional: false },
      repeat: dailyRepeat,
    });
    await openTask(page, task);
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(dayFromToday(0)));
    await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Daily');

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(dueRow(page)).toHaveAccessibleName('Due, No due date');
    await expect(repeatRow(page)).toHaveAccessibleName("Repeat, Doesn't repeat");

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(dayFromToday(0)));
    await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Daily');
  });
});
