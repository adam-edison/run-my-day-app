import { hasNoOverlaps, isEachInside, isPageInsideScreenWidth } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import {
  addRoutineThroughApi,
  addTaskThroughApi,
  openAddPicker,
  removeEntry,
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

test.describe('routine inside routine refusals', () => {
  test('lists routines that lead back, refuses one on its row, and refuses the loop another tab makes', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const refusal = page.getByText('A routine cannot contain itself', { exact: true });
    await createAccount(page, 'routine-inside-loop@example.com');
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    const weekday = await addRoutineThroughApi(page, 'Weekday routine', []);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Cleaning routine' }).click();

    await openAddPicker(page);
    await field.fill('routine');

    await expect(matches.getByRole('option')).toHaveCount(4);
    await matches.getByRole('option', { name: 'Add Morning routine' }).click();

    await expect(refusal).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Morning routine/]);
    await expect(page.getByText('All changes saved')).toBeHidden();
    await page.getByRole('button', { name: 'Close' }).click();

    await removeEntry(page, 'Morning routine');

    await expect(refusal).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();

    const saved = await saveRoutineThroughApi(page, {
      id: weekday,
      name: 'Weekday routine',
      entries: [{ routineId: morning }],
    });
    expect(saved.status()).toBe(200);
    await openAddPicker(page);
    await field.fill('Weekday');
    await matches.getByRole('option', { name: 'Add Weekday routine' }).click();

    await expect(refusal).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Weekday routine/]);
    await page.getByRole('button', { name: 'Close' }).click();

    await removeEntry(page, 'Weekday routine');

    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(page.getByText('No tasks or routines yet.')).toBeVisible();
  });

  test('saves routines 3 deep and refuses a fourth level until it is removed', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const refusal = page.getByText('Routines can nest at most 3 deep', { exact: true });
    await createAccount(page, 'routine-inside-deep@example.com');
    await addRoutineThroughApi(page, 'Level 3', []);
    const level2 = await addRoutineThroughApi(page, 'Level 2', []);
    const level1 = await addRoutineThroughApi(page, 'Level 1', [{ routineId: level2 }]);
    const saved = await saveRoutineThroughApi(page, {
      id: await addRoutineThroughApi(page, 'Level 0', []),
      name: 'Level 0',
      entries: [{ routineId: level1 }],
    });
    expect(saved.status()).toBe(200);
    await page.goto('/routines/' + level2);

    await openAddPicker(page);
    await field.fill('Level 3');
    await page.getByRole('option', { name: 'Add Level 3' }).click();

    await expect(refusal).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Level 3/]);
    await expect(page.getByText('All changes saved')).toBeHidden();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await page.getByRole('checkbox', { name: 'Select Level 3' }).click();
    await page.getByRole('button', { name: 'Remove from routine' }).click();

    await expect(refusal).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('refuses a change that makes a routine holding this one longer than 24 hours', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await createAccount(page, 'routine-inside-long@example.com');
    const longWork = await addTaskThroughApi(page, 'Long work', 23 * 3600);
    const tidy = await addTaskThroughApi(page, 'Tidy desk', 1800);
    await addTaskThroughApi(page, 'Read', 3600);
    const short = await addRoutineThroughApi(page, 'Short routine', [{ taskId: tidy }]);
    await addRoutineThroughApi(page, 'Long routine', [{ taskId: longWork }, { routineId: short }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Short routine' }).click();

    await openAddPicker(page);
    await field.fill('Read');
    await page.getByRole('option', { name: 'Add Read' }).click();

    await expect(page.getByText('Long routine would be longer than 24 hours.')).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Tidy desk/, /Read/]);
    await expect(page.getByText('All changes saved')).toBeHidden();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await page.getByRole('checkbox', { name: 'Select Read' }).click();
    await page.getByRole('button', { name: 'Remove from routine' }).click();

    await expect(page.getByText('Long routine would be longer than 24 hours.')).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('fits long routine names, five routine matches, and a refusal at desktop and phone sizes', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const longPart = 'on gym days with a long meeting and the early train to the city';
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    await createAccount(page, 'routine-inside-fit@example.com');
    const longWork = await addTaskThroughApi(page, 'Long work', 23 * 3600 + 1800);
    await addTaskThroughApi(page, 'Read', 3600);
    const inner = await addRoutineThroughApi(page, `Inner routine ${longPart}`, []);
    for (const number of [1, 2, 3, 4, 5]) {
      await addRoutineThroughApi(page, `Extra routine ${number} ${longPart}`, []);
    }
    await addRoutineThroughApi(page, `Outer routine ${longPart}`, [
      { taskId: longWork },
      { routineId: inner },
    ]);
    await page.goto('/routines/' + inner);

    await openAddPicker(page);
    await field.fill('Read');
    await page.getByRole('option', { name: 'Add Read' }).click();
    await expect(page.getByText(/would be longer than 24 hours/)).toBeVisible();
    await field.fill('Extra');
    await expect(matches.getByRole('option')).toHaveCount(6);

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      const refusal = page.getByText(/would be longer than 24 hours/);
      await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
      await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
      await expect.poll(() => isEachInside(matches.getByRole('option'), matches)).toBe(true);
      await expect
        .poll(async () => hasNoOverlaps([await matches.boundingBox(), await refusal.boundingBox()]))
        .toBe(true);
    }
  });
});
