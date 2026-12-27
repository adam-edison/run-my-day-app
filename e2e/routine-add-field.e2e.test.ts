import { isPointOn } from './_fixtures/boxes';
import {
  addTasksAndOpenRoutine,
  openAddPicker,
  openRoutineWithTasks,
  startSelecting,
} from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.describe('routine add field', () => {
  test('hides the add row while selecting, and creates a typed task with Enter after Done', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-add-select-click@example.com', ['Shower']);

    await startSelecting(page);
    await page.getByRole('checkbox', { name: 'Select Shower' }).click();
    await expect(page.getByRole('button', { name: 'Add a task or routine' })).toBeHidden();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByText('1 selected')).toBeHidden();
    await openAddPicker(page);

    await field.pressSequentially('Stretch');
    await field.press('Enter');

    await expect(field).toBeHidden();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Stretch/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('moves the highlight from the Create row through the matches, and adds the highlighted task with Enter and closes the picker', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const create = matches.getByRole('option', { name: 'Create "Show"' });
    const shower = matches.getByRole('option', { name: 'Add Shower' });
    const showNotes = matches.getByRole('option', { name: 'Add Show notes' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-keys@example.com', ['Shower', 'Show notes']);
    await openAddPicker(page);

    await field.fill('Show');

    await expect(matches.getByRole('option')).toHaveCount(3);
    await expect(create).toHaveAttribute('aria-selected', 'true');
    await expect(create).toHaveCSS('background-color', 'rgb(239, 211, 162)');
    await expect(field).toHaveAttribute('aria-activedescendant', 'create-task');

    await field.press('ArrowDown');

    await expect(shower).toHaveAttribute('aria-selected', 'true');
    await expect(create).toHaveAttribute('aria-selected', 'false');
    await expect(field).toHaveAttribute('aria-activedescendant', /^matching-task-/);

    await field.press('ArrowDown');

    await expect(showNotes).toHaveAttribute('aria-selected', 'true');

    await field.press('ArrowUp');

    await expect(shower).toHaveAttribute('aria-selected', 'true');

    await field.press('Enter');

    await expect(shower).toHaveAttribute('aria-selected', 'true');
    await expect(field).toBeHidden();
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByRole('button', { name: 'Add a task or routine' })).toBeFocused();
  });

  test('clears the highlight with Up from the Create row, and Enter still creates the typed task', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-clear@example.com', ['Shower', 'Show notes']);
    await openAddPicker(page);

    await field.fill('Show');
    await field.press('ArrowUp');

    await expect(matches.getByRole('option', { selected: true })).toHaveCount(0);
    await expect(field).not.toHaveAttribute('aria-activedescendant');

    await field.press('ArrowUp');

    await expect(matches.getByRole('option', { name: 'Add Show notes' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await field.press('ArrowDown');
    await field.press('Enter');

    await expect(field).toBeHidden();

    await expect(entries.getByRole('listitem')).toHaveText([/Show/]);
    await expect(entries.getByText('Show', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await page.getByRole('tab', { name: /Tasks/ }).click();
    await expect(page.getByRole('link', { name: /^Show, / })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Show notes', exact: true })).toBeVisible();
  });

  test('closes the picker with Escape and clears the typed text', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const opener = page.getByRole('button', { name: 'Add a task or routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-escape@example.com', ['Shower']);
    await openAddPicker(page);

    await field.fill('Sho');
    await field.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Add to Morning routine' })).toBeHidden();
    await expect(opener).toHaveText('Add a task or routine');
    await expect(opener).toBeFocused();

    await opener.click();

    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
  });

  test('colors no row under a resting pointer, colors a match on mouse hover like the highlight, stops coloring it once typing starts, and adds it with a click', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const shower = matches.getByRole('option', { name: 'Add Shower' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-hover@example.com', ['Shower', 'Show notes']);
    await page.mouse.move(40, 165);
    await page.getByRole('button', { name: 'Add a task or routine' }).focus();
    await page.keyboard.press('Enter');

    await expect(matches.getByRole('option')).toHaveCount(3);
    await expect.poll(() => isPointOn(matches.getByRole('option').first(), 40, 165)).toBe(true);
    for (const option of await matches.getByRole('option').all()) {
      await expect(option).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }

    await field.fill('Show');
    await shower.hover();

    await expect(shower).toHaveCSS('background-color', 'rgb(239, 211, 162)');
    await expect(shower).toHaveAttribute('aria-selected', 'false');

    await field.pressSequentially('e');

    await expect(matches.getByRole('option')).toHaveCount(2);
    await expect(shower).toHaveAttribute('aria-selected', 'false');
    await expect(shower).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

    await shower.click();

    await expect(shower).toHaveAttribute('aria-selected', 'true');
    await expect(field).toBeHidden();
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});

test.describe('routine add field by touch', () => {
  test.use({ hasTouch: true });

  test('hides the add row while selecting, and adds a match with a tap after Done', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-add-select-tap@example.com', ['Shower', 'Vitamins']);

    await startSelecting(page);
    await page.getByRole('checkbox', { name: 'Select Shower' }).tap();
    await expect(page.getByRole('button', { name: 'Add a task or routine' })).toBeHidden();
    await page.getByRole('button', { name: 'Done', exact: true }).tap();
    await expect(page.getByText('1 selected')).toBeHidden();
    await page.getByRole('button', { name: 'Add a task or routine' }).tap();

    await field.fill('Vit');
    await page.getByRole('option', { name: 'Add Vitamins' }).tap();

    await expect(field).toBeHidden();
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/, /Vitamins/]);
    await expect(page.getByRole('checkbox', { name: 'Select Shower' })).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
