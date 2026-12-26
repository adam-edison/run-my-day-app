import { createAccount } from './_fixtures/account';
import { hasNoOverlaps, isInsideScreen, readBox } from './_fixtures/boxes';
import { expectBarUsableUnderLastRow } from './_fixtures/bottom-bar';
import { readPageLook } from './_fixtures/look';
import { addTask, archiveTask, markFirstStepDone } from './_fixtures/routine-run';
import {
  addRoutineThroughApi,
  addTaskThroughApi,
  openAddPicker,
  startSelecting,
} from './_fixtures/routines';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the look of the routine editor', () => {
  test('shows the last run, numbers its entries through every change, and turns Start off without a name', async ({
    page,
  }, testInfo) => {
    const rows = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    const name = page.getByRole('textbox', { name: 'Name' });
    const start = page.getByRole('button', { name: 'Start', exact: true });
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'routine-look-numbers@example.com');
    const wake = await addTaskThroughApi(page, 'Wake up', 300);
    await addTaskThroughApi(page, 'Water plants', 300);
    await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wake }]);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ taskId: wake }]);
    await page.goto(`/routines/${morning}`);

    await expect(page.getByLabel('Last run, Not run yet')).toBeVisible();
    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText(/^(Tags|Music|Routine settings)$/)
    ).toHaveCount(0);
    await name.fill('');
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await expect(page.getByText('Not saved. Fix the errors below to save.')).toHaveCSS(
      'color',
      await page.getByText('Enter a name.').evaluate(element => getComputedStyle(element).color)
    );
    await expect(start).toBeDisabled();
    await name.fill('Morning routine');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await openAddPicker(page);
    await savePullRequestScreenshot(page, testInfo, '04-add-page');
    await field.pressSequentially('Stretch');
    await expect(page.getByRole('option').first()).toHaveText(/Create "Stretch".*New task/);
    await field.press('Enter');
    await openAddPicker(page);
    await field.fill('Water');
    await field.press('ArrowDown');
    await field.press('Enter');
    await openAddPicker(page);
    await page.getByRole('option', { name: 'Add Cleaning routine' }).click();

    await expect(rows).toHaveText([
      /^1.*Wake up.*5 min$/,
      /^2.*Stretch.*5 min$/,
      /^3.*Water plants.*5 min$/,
      /^4.*Cleaning routine.*5 min$/,
    ]);
    await savePullRequestScreenshot(page, testInfo, '03-routine-editor');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(rows).toHaveCount(3);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(rows).toHaveCount(4);

    await page.getByLabel('Move Cleaning routine', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(rows).toHaveText([/^1.*Wake/, /^2.*Stretch/, /^3.*Cleaning/, /^4.*Water/]);
    await page
      .getByLabel('Move Water plants', { exact: true })
      .dragTo(rows.first().getByText('Wake up'), { steps: 20 });
    await expect(rows).toHaveText([/^1.*Water/, /^2.*Wake/, /^3.*Stretch/, /^4.*Cleaning/]);

    await startSelecting(page);
    await expect(areas).toBeHidden();
    await page.getByRole('checkbox', { name: 'Select Water plants' }).click();
    await savePullRequestScreenshot(page, testInfo, '05-select');
    await page.getByRole('button', { name: 'Remove from routine' }).click();
    await expect(rows).toHaveText([/^1.*Wake/, /^2.*Stretch/, /^3.*Cleaning/]);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(areas).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(rows).toHaveText([/^1.*Wake/, /^2.*Stretch/, /^3.*Cleaning/]);
  });

  test('keeps the title of a group in the add page at the top while its rows scroll', async ({
    page,
  }) => {
    const picker = page.getByRole('dialog', { name: 'Add to Morning routine' });
    const field = picker.getByRole('combobox', { name: 'Task or routine' });
    await createAccount(page, 'routine-look-sticky@example.com');
    for (let index = 1; index <= 20; index += 1) {
      await addTaskThroughApi(page, `Task ${index}`, 300);
    }
    const morning = await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto(`/routines/${morning}`);
    await openAddPicker(page);
    const title = picker.getByText('Tasks', { exact: true });
    const before = await readBox(title);

    await picker.getByRole('option', { name: 'Add Task 3', exact: true }).hover();
    await page.mouse.wheel(0, 300);

    await expect(
      picker.getByRole('option', { name: 'Add Task 1', exact: true })
    ).not.toBeInViewport({ ratio: 0.9 });
    await expect.poll(async () => (await readBox(title)).y).toBeCloseTo(before.y, 0);
    expect(await isInsideScreen(page, field)).toBe(true);
  });

  test('fits 30 entries with a long name, and marks a Done task, an archived task, and an archived routine', async ({
    page,
  }) => {
    const rows = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem');
    const longName = 'Get ready for the early train to the office with the big bag';
    await createAccount(page, 'routine-look-long@example.com');
    const done = await addTask(page, { title: 'Shower' });
    const archived = await addTask(page, { title: 'Old plan' });
    const long = await addTaskThroughApi(page, longName, 80_000);
    const short = await addTaskThroughApi(page, 'Stretch', 10);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [
      { taskId: long },
      { taskId: done.id },
      { taskId: archived.id },
      { routineId: cleaning },
      ...Array.from({ length: 26 }, () => ({ taskId: short })),
    ]);
    await markFirstStepDone(page, done);
    await archiveTask(page, archived);
    await page.request.post(`/api/routines/${cleaning}/archive`, {
      headers: { 'X-CSRF-Token': 'orpc' },
      failOnStatusCode: true,
    });
    await page.goto(`/routines/${morning}`);
    await expect(rows).toHaveCount(30);

    await expect(rows.nth(1).getByRole('link')).toHaveAccessibleName(/^Shower, Done, /);
    await expect(rows.nth(2).getByRole('link')).toHaveAccessibleName(/^Old plan, Archived, /);
    await expect(rows.nth(3).getByRole('link')).toHaveAccessibleName(
      'Cleaning routine, Included routine, Archived, 0 min'
    );
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      const active = rows.last().getByText('Stretch', { exact: true });
      const quiet = rows.nth(1).getByText('Shower', { exact: true });
      await expect
        .poll(async () => {
          const [activeColor, quietColor] = await Promise.all(
            [active, quiet].map(text => text.evaluate(element => getComputedStyle(element).color))
          );
          return activeColor === quietColor;
        })
        .toBe(false);
    }
    const length = rows.first().getByText(/ h /);
    expect(
      hasNoOverlaps([await readBox(rows.first().getByText(longName)), await readBox(length)])
    ).toBe(true);
    const look = await readPageLook(page);
    expect(look.isPageInsideScreenWidth).toBe(true);
    expect(look.textsOutside).toEqual([]);

    const addRow = page.getByRole('button', { name: 'Add a task or routine' });
    await expectBarUsableUnderLastRow(page, addRow);
    expect(await isInsideScreen(page, rows.last().getByText('30', { exact: true }))).toBe(true);
  });
});
