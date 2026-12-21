import { readRoutineListLayout } from './_fixtures/layout';
import {
  addRoutineThroughApi,
  addTaskThroughApi,
  openAddPicker,
  saveRoutineThroughApi,
} from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = {
  isPageInsideScreenWidth: true,
  areRowsInsideScreenWidth: true,
  areTextsInsideRows: true,
  arePartsApart: true,
};

test.describe('routines inside routines', () => {
  test('puts a cleaning routine inside a morning routine by keyboard and finds it after a reload', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    await createAccount(page, 'routine-inside-keyboard@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const sweep = await addTaskThroughApi(page, 'Sweep floor', 300);
    await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }, { taskId: sweep }]);
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    await addRoutineThroughApi(page, 'Morning routine', [{ taskId: shower }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();

    await openAddPicker(page);
    await field.fill('routine');

    await expect(matches.getByRole('option')).toHaveText([
      'Create task “routine”',
      /Cleaning routine.*Routine · 2 steps · 10 min/,
      /Morning routine.*Routine · 1 step · 5 min/,
    ]);

    await field.press('ArrowDown');
    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([
      /Shower/,
      /Cleaning routine.*Included routine · 2 steps · 10 min/,
    ]);
    const editor = page.getByRole('form', { name: 'Edit routine' });
    await expect(field).toBeHidden();
    await expect(editor.getByText('3 tasks · 3 steps · 15 min')).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Cleaning routine/]);
    await expect(editor.getByText('3 tasks · 3 steps · 15 min')).toBeVisible();
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);

    await page.getByRole('button', { name: 'Back to routines' }).click();
    await page.getByRole('link', { name: 'Cleaning routine' }).click();
    await openAddPicker(page);
    await field.fill('Mop floor');
    await field.press('Enter');
    await expect(field).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(page.getByRole('link', { name: 'Cleaning routine' })).toContainText(
      '3 tasks · 3 steps · 15 min'
    );
    await expect(page.getByRole('link', { name: 'Morning routine' })).toContainText(
      '4 tasks · 4 steps · 20 min'
    );
  });

  test('follows an inner routine changed on another device, and keeps a task archived there', async ({
    page,
    openOtherDevice,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await createAccount(page, 'routine-inside-other-tab@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const sweep = await addTaskThroughApi(page, 'Sweep floor', 300);
    const mop = await addTaskThroughApi(page, 'Mop floor', 300);
    const cleaningEntries = [{ taskId: wipe }, { taskId: sweep }];
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', cleaningEntries);
    await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await expect(entries.getByText('Included routine · 2 steps · 10 min')).toBeVisible();
    const otherDevice = await openOtherDevice();

    await saveRoutineThroughApi(otherDevice, {
      id: cleaning,
      name: 'Cleaning routine',
      entries: [...cleaningEntries, { taskId: mop }],
    });
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(entries.getByText('Included routine · 3 steps · 15 min')).toBeVisible();

    await otherDevice.goto('/tasks');
    await otherDevice.getByRole('link', { name: 'Sweep floor', exact: true }).click();
    await otherDevice.getByRole('button', { name: 'Archive task' }).click();
    const archived = otherDevice.waitForResponse('**/rpc/tasks/update');
    await otherDevice.getByRole('button', { name: 'Archive', exact: true }).click();
    await archived;
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(entries.getByText('Included routine · 3 steps · 15 min')).toBeVisible();
    await expect(
      page.getByText('3 tasks · 3 steps · 15 min', { exact: true }).filter({ visible: true })
    ).toBeVisible();
  });

  test('keeps an added routine on screen and saves it again after a server error', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const failedSaves: string[] = [];
    await createAccount(page, 'routine-inside-error@example.com');
    await addRoutineThroughApi(page, 'Cleaning routine', []);
    await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await page.route('**/rpc/routines/update', async route => {
      if (failedSaves.length === 0) {
        failedSaves.push(route.request().url());
        await route.fulfill({ status: 500, body: '{}' });
        return;
      }
      await route.fallback();
    });

    await openAddPicker(page);
    await field.fill('Clean');
    await page.getByRole('option', { name: 'Add Cleaning routine' }).click();

    await expect.poll(() => failedSaves.length).toBe(1);
    await expect(entries.getByRole('listitem')).toHaveText([/Cleaning routine/]);
    await expect(field).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(entries.getByRole('listitem')).toHaveText([/Cleaning routine/]);
  });
});

test.describe('routines inside routines by touch', () => {
  test.use({ hasTouch: true });

  test('adds a routine by touch twice, removes one, and moves the other with the keyboard', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await createAccount(page, 'routine-inside-touch@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    await addRoutineThroughApi(page, 'Morning routine', [{ taskId: shower }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).tap();

    for (const round of [1, 2]) {
      await page.getByRole('button', { name: 'Add a task or routine' }).tap();
      await field.fill('Clean');
      await page.getByRole('option', { name: 'Add Cleaning routine' }).tap();
      await expect(field).toBeHidden();
      await expect(entries.getByRole('listitem')).toHaveCount(round + 1);
    }

    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText('3 tasks · 3 steps · 15 min')
    ).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Select tasks and routines' }).tap();
    await page.getByRole('checkbox', { name: 'Select Cleaning routine' }).last().tap();
    await page.getByRole('button', { name: 'Remove from routine' }).tap();
    await page.getByRole('button', { name: 'Done' }).tap();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Cleaning routine/]);

    await page.getByLabel('Move Cleaning routine', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowUp');

    await expect(entries.getByRole('listitem')).toHaveText([/Cleaning routine/, /Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(entries.getByRole('listitem')).toHaveText([/Cleaning routine/, /Shower/]);
  });
});
