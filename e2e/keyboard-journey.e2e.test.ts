import { createTagByKeyboard } from './_fixtures/add-in-a-row-keyboard';
import { blocksCalendarMenu, calendarTest, openCalendarPageAsNewUser } from './_fixtures/calendar';
import { setRepeatButton } from './_fixtures/custom-repeat';
import { dueRow, repeatRow } from './_fixtures/detail-rows';
import { dueDateDialog } from './_fixtures/due';
import { keptRunControls } from './_fixtures/kept-run';
import { useLibraryByKeyboard } from './_fixtures/library-keyboard';
import { findTaskRows } from './_fixtures/manual-order';
import { createManualView } from './_fixtures/manual-views';
import { useMusicFolders } from './_fixtures/music-folders';
import { notesRow } from './_fixtures/notes-page';
import { setRepeatCountByKeyboard } from './_fixtures/repeat-count-keyboard';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { useRoutinesByKeyboard } from './_fixtures/routines-keyboard';
import { addTabata, openTask, readOutline } from './_fixtures/step-groups';
import { moveRow } from './_fixtures/step-list';
import { chooseView } from './_fixtures/task-view-tools';
import { useTasksByKeyboard } from './_fixtures/tasks-keyboard';
import { readStepTitles } from './_fixtures/tasks';
import { expect } from './_fixtures/test-with-server';
import { pauseLengthDialog } from './_fixtures/timed-pause';

calendarTest(
  'settings, the Library, task views, a task, its due date, a routine, and a run work ' +
    'with the keyboard alone, and keep the focus in its place',
  async ({ page, google }) => {
    calendarTest.setTimeout(60_000);
    const title = page.getByLabel('Title', { exact: true });
    await useMusicFolders(page, 'computer');

    await calendarTest.step('connect a calendar and choose it', async () => {
      google.calendarList.calendars = [
        { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
        { id: 'workouts-id', summary: 'Workouts' },
      ];
      await openCalendarPageAsNewUser(page, {
        name: 'Ada',
        email: 'keyboard-journey@example.com',
        password: 'a-long-test-password',
      });
      await page.getByRole('button', { name: 'Connect Google Calendar' }).focus();
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).focus();
      await page.keyboard.press('Enter');
      await expect(
        blocksCalendarMenu(page).getByRole('menuitem', { name: 'ada@example.com' })
      ).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'Blocks calendar, Workouts' })).toBeVisible();
      await page.getByRole('button', { name: 'Back' }).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL('/settings');
    });

    await calendarTest.step('scan and search the Library', () => useLibraryByKeyboard(page));

    await calendarTest.step('move a task in a manual view', async () => {
      const handle = page.getByLabel('Move Pay rent', { exact: true });
      const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
      const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
      await createManualView(page, 'My order', [rent.id, milk.id]);
      await page.goto('/tasks');
      await chooseView(page, 'My order');
      await handle.focus();
      const viewsAfterDown = page.waitForResponse('**/rpc/deviceSync/readCopy');
      await page.keyboard.press('Alt+ArrowDown');
      await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Pay rent/]);
      await viewsAfterDown;
      await expect(handle).toBeFocused();
      const viewsAfterUp = page.waitForResponse('**/rpc/deviceSync/readCopy');
      await page.keyboard.press('Alt+ArrowUp');
      await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/]);
      await viewsAfterUp;
    });

    await calendarTest.step('cancel the new name of a view, and delete the view', async () => {
      const viewTitle = page.getByRole('button', { name: /^View, / });
      const rename = page.getByRole('dialog', { name: 'Rename view' });
      const question = page.getByRole('dialog', { name: 'Delete this view?' });
      const more = page.getByRole('button', { name: 'More for My order' });
      await viewTitle.focus();
      await page.keyboard.press('Enter');
      await more.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(rename.getByLabel('Name')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(rename).toBeHidden();
      await expect(viewTitle).toBeFocused();
      await page.keyboard.press('Enter');
      await more.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
      await page.getByRole('menuitem', { name: 'Delete' }).focus();
      await page.keyboard.press('Enter');
      await question.getByRole('button', { name: 'Delete', exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(question).toBeHidden();
      await expect(viewTitle).toBeFocused();
    });

    await calendarTest.step('use the Tasks page, a task, and History', () =>
      useTasksByKeyboard(page)
    );

    await calendarTest.step('change a routine', () => useRoutinesByKeyboard(page));

    await calendarTest.step('open, close, and move a group of steps', async () => {
      const task = await addTabata(page, 8);
      await openTask(page, task);
      await page.getByRole('button', { name: 'Expand Round' }).focus();
      await page.keyboard.press('Enter');
      await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);
      await page.keyboard.press('Enter');
      await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break']);
      await moveRow(page, 'Round', 'down');
      await expect
        .poll(() => readOutline(page, task))
        .toEqual(['Set break', 'Round x 8: Work, Rest']);
    });

    await calendarTest.step('accept a composed word in the title with Enter', async () => {
      await title.focus();
      await title.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
      await expect(title).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(title).not.toBeFocused();
    });

    await calendarTest.step('choose a due date and a custom repeat', async () => {
      const dialog = dueDateDialog(page);
      const weekly = page.getByRole('menuitem', { name: 'Weekly on Thursday' });
      await dueRow(page).focus();
      await page.keyboard.press('Enter');
      await dialog.getByLabel('Date', { exact: true }).fill('2099-01-15');
      await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: "Doesn't repeat" })).toBeFocused();
      await weekly.focus();
      await page.keyboard.press('Enter');
      await dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' }).focus();
      await page.keyboard.press('Enter');
      await expect(weekly).toBeFocused();
      await page.getByRole('menuitem', { name: 'Custom', exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeFocused();
      await setRepeatButton(page).focus();
      await page.keyboard.press('Enter');
      await expect(
        dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' })
      ).toBeFocused();
      await dialog.getByRole('button', { name: 'Set date' }).focus();
      await page.keyboard.press('Enter');
      await expect(dueRow(page)).toBeFocused();
    });

    await calendarTest.step('set a repeat count', () => setRepeatCountByKeyboard(page));

    await calendarTest.step('move through the rows of the task with Tab', async () => {
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'Clear the due date' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(repeatRow(page)).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(
        dueDateDialog(page).getByRole('button', { name: 'Repeat, Weekly on Thursday' })
      ).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(repeatRow(page)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'If missed, Keep them all' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'Category, None' })).toBeFocused();
      await page.keyboard.press('Tab');
      await createTagByKeyboard(page);
      await page.keyboard.press('Tab');
      await expect(notesRow(page)).toBeFocused();
    });

    await calendarTest.step('pause a run for a set time, and stop it', async () => {
      const { resume } = keptRunControls(page);
      const more = page.getByRole('button', { name: 'More', exact: true });
      const item = page.getByRole('menuitem', { name: 'Pause for a set time' });
      const length = pauseLengthDialog(page).getByLabel('Length', { exact: true });
      const question = page.getByRole('dialog', { name: 'Stop Morning routine?' });
      const shower = await addTask(page, { title: 'Shower' });
      await addRoutine(page, 'Morning routine', [shower]);
      await startRoutine(page, 'Morning routine');
      await more.focus();
      await page.keyboard.press('Enter');
      await expect(item).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(more).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(item).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(length).toBeFocused();
      await page.keyboard.type('2000');
      await page.keyboard.press('Enter');
      await expect(page.getByText(/^Paused, resumes in (20:00|19:5\d)$/)).toBeVisible();
      await expect(more).toBeFocused();
      await resume.focus();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
      await question.getByRole('button', { name: 'Stop' }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { name: 'Morning routine stopped' })).toBeVisible();
    });
  }
);
