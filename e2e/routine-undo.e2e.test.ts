import { createAccount } from './_fixtures/account';
import { isToolbarLaidOut } from './_fixtures/boxes';
import { bottomEdge } from './_fixtures/layout';
import {
  addRoutineThroughApi,
  addTaskThroughApi,
  openAddPicker,
  openRoutineWithTasks,
} from './_fixtures/routines';
import { readTaskStatusesThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('undo and redo in the routine editor', () => {
  test('undoes and redoes a removal from the selection bar, a rename, and every add, archiving the new tasks', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const rows = entries.getByRole('listitem');
    const editorBar = page.getByRole('toolbar', { name: 'Routine actions' });
    const selectionBar = page.getByRole('toolbar', { name: 'Selected tasks and routines' });
    const nameField = page.getByLabel('Name', { exact: true });
    await openRoutineWithTasks(page, 'routine-undo@example.com', [
      'Make bed',
      'Shower',
      'Vitamins',
    ]);

    await expect(editorBar.getByRole('button', { name: 'Undo' })).toBeEnabled();
    await expect(editorBar.getByRole('button', { name: 'Redo' })).toBeDisabled();

    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await page.getByRole('checkbox', { name: 'Select Shower' }).click();
    await page.getByRole('checkbox', { name: 'Select Vitamins' }).click();
    await page.getByRole('button', { name: 'Remove from routine' }).click();

    await expect(rows).toHaveText([/Make bed/]);

    await selectionBar.getByRole('button', { name: 'Undo' }).click();

    await expect(rows).toHaveText([/Make bed/, /Shower/, /Vitamins/]);
    await expect(page.getByRole('checkbox', { name: 'Select Shower' })).not.toBeChecked();
    await expect(selectionBar.getByText('0 selected')).toBeVisible();

    await selectionBar.getByRole('button', { name: 'Redo' }).click();

    await expect(rows).toHaveText([/Make bed/]);
    await expect(selectionBar.getByRole('button', { name: 'Redo' })).toBeDisabled();

    await selectionBar.getByRole('button', { name: 'Done' }).click();
    await nameField.click();
    await nameField.press('End');
    await nameField.pressSequentially(' on weekdays');
    await expect(nameField).toHaveValue('Morning routine on weekdays');
    await editorBar.getByRole('button', { name: 'Undo' }).click();

    await expect(nameField).toHaveValue('Morning routine');
    await expect(rows).toHaveText([/Make bed/]);

    for (const remaining of [3, 2, 1, 0]) {
      await editorBar.getByRole('button', { name: 'Undo' }).click();
      await expect(rows).toHaveCount(remaining);
    }

    await expect(page.getByText('No tasks or routines yet.')).toBeVisible();
    await expect(editorBar.getByRole('button', { name: 'Undo' })).toBeDisabled();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect
      .poll(() => readTaskStatusesThroughApi(page))
      .toEqual({ 'Make bed': 'archived', Shower: 'archived', Vitamins: 'archived' });

    await editorBar.getByRole('button', { name: 'Redo' }).click();

    await expect(rows).toHaveText([/Make bed/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect
      .poll(() => readTaskStatusesThroughApi(page))
      .toMatchObject({ 'Make bed': 'ready' });

    await page.reload();

    await expect(rows).toHaveText([/Make bed/]);
    await expect(editorBar.getByRole('button', { name: 'Undo' })).toBeDisabled();
    await expect(editorBar.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  test('undoes a drag, two keyboard moves, an existing task, and an included routine, keeping the tasks active', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const rows = entries.getByRole('listitem');
    const editorBar = page.getByRole('toolbar', { name: 'Routine actions' });
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const undo = editorBar.getByRole('button', { name: 'Undo' });
    await createAccount(page, 'routine-undo-moves@example.com');
    const ids = await Promise.all(
      ['Make bed', 'Shower', 'Vitamins', 'Floss'].map(title => addTaskThroughApi(page, title, 300))
    );
    await addRoutineThroughApi(page, 'Evening routine', []);
    const routineEntries = ids.slice(0, 3).map(taskId => ({ taskId }));
    const routineId = await addRoutineThroughApi(page, 'Morning routine', routineEntries);
    await page.goto(`/routines/${routineId}`);
    await expect(rows).toHaveText([/Make bed/, /Shower/, /Vitamins/]);
    await expect(undo).toBeDisabled();

    await page
      .getByLabel('Move Vitamins', { exact: true })
      .dragTo(entries.getByText('Make bed', { exact: true }), { steps: 20 });

    await expect(rows).toHaveText([/Vitamins/, /Make bed/, /Shower/]);

    await undo.click();

    await expect(rows).toHaveText([/Make bed/, /Shower/, /Vitamins/]);

    await page.getByLabel('Move Vitamins', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await page.keyboard.press('Alt+ArrowUp');

    await expect(rows).toHaveText([/Vitamins/, /Make bed/, /Shower/]);

    await undo.click();

    await expect(rows).toHaveText([/Make bed/, /Vitamins/, /Shower/]);

    await undo.click();
    await openAddPicker(page);
    await field.fill('Flo');
    await page.getByRole('option', { name: /Floss/ }).click();
    await openAddPicker(page);
    await field.fill('Even');
    await page.getByRole('option', { name: /Evening routine/ }).click();

    await expect(rows).toHaveText([/Make bed/, /Shower/, /Vitamins/, /Floss/, /Evening routine/]);

    await undo.click();
    await undo.click();

    await expect(rows).toHaveText([/Make bed/, /Shower/, /Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect.poll(() => readTaskStatusesThroughApi(page)).toMatchObject({ Floss: 'ready' });
  });

  test('saves an undo again after the server fails the first save', async ({ page }) => {
    const rows = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    const failedSaves: string[] = [];
    await openRoutineWithTasks(page, 'routine-undo-retry@example.com', ['Shower', 'Vitamins']);
    await page.route('**/rpc/routines/update', async route => {
      if (failedSaves.length === 0) {
        failedSaves.push(route.request().url());
        await route.fulfill({ status: 500, body: '{}' });
        return;
      }
      await route.fallback();
    });

    await page
      .getByRole('toolbar', { name: 'Routine actions' })
      .getByRole('button', { name: 'Undo' })
      .click();

    await expect.poll(() => failedSaves.length).toBe(1);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(rows).toHaveText([/Shower/]);
  });

  test('keeps an archived new task on the device while the server fails, and archives it on the server once it answers', async ({
    page,
  }) => {
    const rows = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    let failed = true;
    await openRoutineWithTasks(page, 'routine-undo-archive-error@example.com', ['Shower']);
    await page.route('**/rpc/tasks/update', async route => {
      if (failed) {
        await route.fulfill({ status: 500, body: '{}' });
        return;
      }
      await route.fallback();
    });

    await page
      .getByRole('toolbar', { name: 'Routine actions' })
      .getByRole('button', { name: 'Undo' })
      .click();

    await expect(rows).toHaveCount(0);
    await expect(page.getByText('All changes saved')).toBeVisible();

    failed = false;
    await page.getByLabel('Name', { exact: true }).fill('Early routine');

    await expect.poll(() => readTaskStatusesThroughApi(page)).toEqual({ Shower: 'archived' });
  });

  test('keeps both bars at the bottom with every button inside the screen, for one entry and for many long entries', async ({
    page,
  }) => {
    const editorBar = page.getByRole('toolbar', { name: 'Routine actions' });
    const selectionBar = page.getByRole('toolbar', { name: 'Selected tasks and routines' });
    await createAccount(page, 'routine-undo-layout@example.com');
    const shortId = await addTaskThroughApi(page, 'Shower', 300);
    const oneEntry = await addRoutineThroughApi(page, 'Short', [{ taskId: shortId }]);
    const longTitle = 'Wipe every kitchen counter and the stove top after breakfast is done';
    const longIds = [];
    for (let index = 0; index < 40; index += 1) {
      longIds.push(await addTaskThroughApi(page, `${longTitle} ${index + 1}`, 60));
    }
    const manyEntries = await addRoutineThroughApi(
      page,
      'Long',
      longIds.map(taskId => ({ taskId }))
    );

    await page.goto(`/routines/${oneEntry}`);
    await expect(editorBar).toBeVisible();
    await expect.poll(() => bottomEdge(editorBar)).toBe(659);
    await expect.poll(() => isToolbarLaidOut(page, 'Routine actions')).toBe(true);

    await page.goto(`/routines/${manyEntries}`);
    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await page.getByRole('checkbox', { name: `Select ${longTitle} 1`, exact: true }).click();
    await page.getByRole('button', { name: 'Remove from routine' }).click();
    await expect(selectionBar.getByRole('button', { name: 'Undo' })).toBeEnabled();
    await expect.poll(() => bottomEdge(selectionBar)).toBe(659);
    await expect.poll(() => isToolbarLaidOut(page, 'Selected tasks and routines')).toBe(true);
  });
});
