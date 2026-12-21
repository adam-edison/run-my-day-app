import { isApartThroughout } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, hasTouch: true });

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

    await page.getByRole('button', { name: 'Select tasks and routines' }).tap();
    await page.getByRole('checkbox', { name: 'Select Shower' }).tap();
    await expect(page.getByText('1 selected')).toBeVisible();
    await page.getByRole('button', { name: 'Remove from routine' }).tap();
    await expect(page.getByText('0 selected')).toBeVisible();
    expect(await isApartThroughout(remaining, parts.form, 500)).toBe(true);
    await page.getByRole('button', { name: 'Done' }).tap();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await expect(entries.getByText('Shower', { exact: true })).toBeHidden();
    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText('1 task · 1 step · 5 min')
    ).toBeVisible();
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveCount(1);
    await expect(entries.getByText('Vitamins', { exact: true })).toBeVisible();
  });

  test('removes a task from the routine by mouse at desktop size, ignores a row click while selecting, and keeps it after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    await page.setViewportSize({ width: 1280, height: 800 });
    const remaining = parts.rows.filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-remove-mouse@example.com', ['Shower', 'Vitamins']);

    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await page.getByRole('checkbox', { name: 'Select Shower' }).click();
    await expect(page.getByText('1 selected')).toBeVisible();
    const routineUrl = page.url();
    await entries.getByText('Vitamins', { exact: true }).click();
    await expect(page).toHaveURL(routineUrl);
    await expect(page.getByText('1 selected')).toBeVisible();
    await page.getByRole('button', { name: 'Remove from routine' }).click();
    await expect(page.getByText('0 selected')).toBeVisible();
    expect(await isApartThroughout(remaining, parts.form, 500)).toBe(true);
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await expect(entries.getByText('Shower', { exact: true })).toBeHidden();
    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText('1 task · 1 step · 5 min')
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

    await page.getByRole('button', { name: 'Back' }).tap();

    await expect(page).toHaveURL(routineUrl);
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
