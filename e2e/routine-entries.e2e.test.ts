import { readBox } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import { openRoutineWithTasks, startSelecting } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ hasTouch: true });

const laidOut = {
  isPageInsideScreenWidth: true,
  areRowsInsideScreenWidth: true,
  areTextsInsideRows: true,
  arePartsApart: true,
};

test.describe('routine entries', () => {
  test('removes a task from the routine by touch at phone size and keeps it after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    const remaining = parts.rows.filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-remove-touch@example.com', ['Shower', 'Vitamins']);

    await startSelecting(page);
    await page.getByRole('checkbox', { name: 'Select Shower' }).tap();
    await expect(page.getByText('1 selected')).toBeVisible();
    await page.getByRole('button', { name: 'Remove from routine' }).tap();
    await expect(page.getByText('0 selected')).toBeVisible();
    await expect(remaining).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).tap();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await expect(entries.getByText('Shower', { exact: true })).toBeHidden();
    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText('5 min', { exact: true }).first()
    ).toBeVisible();
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveCount(1);
    await expect(entries.getByText('Vitamins', { exact: true })).toBeVisible();
  });

  test('removes a task from the routine by mouse, selects a row with a click on its name without opening it, and keeps the change after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    const remaining = parts.rows.filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-remove-mouse@example.com', ['Shower', 'Vitamins']);

    await startSelecting(page);
    await page.getByRole('checkbox', { name: 'Select Shower' }).click();
    await expect(page.getByText('1 selected')).toBeVisible();
    const routineUrl = page.url();
    await entries.getByText('Vitamins', { exact: true }).click();
    await expect(page).toHaveURL(routineUrl);
    await expect(page.getByText('2 selected')).toBeVisible();
    await entries.getByText('Vitamins', { exact: true }).click();
    await expect(page.getByText('1 selected')).toBeVisible();
    await page.getByRole('button', { name: 'Remove from routine' }).click();
    await expect(page.getByText('0 selected')).toBeVisible();
    await expect(remaining).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await expect(entries.getByText('Shower', { exact: true })).toBeHidden();
    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText('5 min', { exact: true }).first()
    ).toBeVisible();
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveCount(1);
    await expect(entries.getByText('Vitamins', { exact: true })).toBeVisible();
  });

  test('opens a task from the routine and goes back to the routine with its tasks unchanged', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-open-task@example.com', ['Shower', 'Vitamins']);
    const routineUrl = page.url();

    await entries.getByRole('link', { name: 'Vitamins' }).tap();

    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Vitamins');

    await page.getByRole('button', { name: 'Back to Morning routine' }).tap();

    await expect(page).toHaveURL(routineUrl);
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('keeps the handle and the length of an entry on the screen while it is dragged', async ({
    page,
  }) => {
    const row = page
      .getByRole('list', { name: 'Tasks and routines in this routine' })
      .getByRole('listitem')
      .filter({ hasText: 'Shower' });
    const handle = page.getByLabel('Move Shower', { exact: true });
    await openRoutineWithTasks(page, 'routine-drag-fit@example.com', ['Shower', 'Vitamins']);
    await expect(row).toBeVisible();
    const start = await readBox(handle);
    const middle = { x: start.x + start.width / 2, y: start.y + start.height / 2 };

    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.waitForTimeout(400);
    await page.mouse.move(middle.x, middle.y + 30, { steps: 10 });
    await page.waitForTimeout(400);

    const [handleBox, rowBox] = [await readBox(handle), await readBox(row)];
    expect(handleBox.y).toBeGreaterThan(start.y + 15);
    expect(rowBox.x).toBeGreaterThanOrEqual(0);
    expect(rowBox.x + rowBox.width).toBeLessThanOrEqual(393);
    await page.mouse.up();
  });
});
