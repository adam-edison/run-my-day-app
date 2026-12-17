import { addTasksAndOpenRoutine, openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('routine add field', () => {
  test('leaves Select mode when the add field is clicked, then creates a typed task with Enter', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openRoutineWithTasks(page, 'routine-add-select-click@example.com', ['Shower']);

    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await page.getByRole('checkbox', { name: 'Select Shower' }).click();
    await field.click();

    await expect(page.getByText('1 selected')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Select tasks and routines' })).toBeVisible();

    await field.pressSequentially('Stretch');
    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Stretch/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('moves a highlight through the matches with the arrow keys, adds the highlighted task with Enter, and closes the list with Escape', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const shower = matches.getByRole('option', { name: 'Add Shower' });
    const showNotes = matches.getByRole('option', { name: 'Add Show notes' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-keys@example.com', ['Shower', 'Show notes']);

    await field.fill('Show');

    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await expect(matches.getByRole('option')).toHaveCount(2);
    await expect(field).not.toHaveAttribute('aria-activedescendant');

    await field.press('ArrowDown');

    await expect(shower).toHaveAttribute('aria-selected', 'true');
    await expect(field).toHaveAttribute('aria-activedescendant', /^matching-task-/);

    await field.press('ArrowDown');

    await expect(showNotes).toHaveAttribute('aria-selected', 'true');
    await expect(shower).toHaveAttribute('aria-selected', 'false');

    await field.press('ArrowUp');

    await expect(shower).toHaveAttribute('aria-selected', 'true');

    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('1 task · 1 step · 5 min')).toBeVisible();
    await expect(field).toHaveValue('');

    await field.fill('Show');
    await field.press('ArrowDown');
    await field.press('Escape');

    await expect(matches).toBeHidden();
    await expect(field).toHaveAttribute('aria-expanded', 'false');

    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Show/]);
    await expect(entries.getByText('Show', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await page.getByRole('tab', { name: /Tasks/ }).click();
    await expect(page.getByRole('link', { name: 'Show', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Show notes', exact: true })).toBeVisible();
  });

  test('clears the highlight with Up from the first match or Down from the last, so Enter creates a new task', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const shower = matches.getByRole('option', { name: 'Add Shower' });
    const showNotes = matches.getByRole('option', { name: 'Add Show notes' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-clear@example.com', ['Shower', 'Show notes']);

    await field.fill('Show');
    await field.press('ArrowDown');

    await expect(shower).toHaveAttribute('aria-selected', 'true');
    await expect(shower).toHaveCSS('background-color', 'rgb(241, 212, 163)');

    await field.press('ArrowUp');

    await expect(shower).toHaveAttribute('aria-selected', 'false');
    await expect(field).not.toHaveAttribute('aria-activedescendant');
    await expect(field).toHaveValue('Show');
    await expect(matches).toBeVisible();

    await field.press('ArrowUp');

    await expect(showNotes).toHaveAttribute('aria-selected', 'true');

    await field.press('ArrowDown');

    await expect(showNotes).toHaveAttribute('aria-selected', 'false');
    await expect(field).not.toHaveAttribute('aria-activedescendant');

    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Show/]);
    await expect(entries.getByText('Show', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('colors a match on mouse hover like the highlight and adds it with a click', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const shower = matches.getByRole('option', { name: 'Add Shower' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await addTasksAndOpenRoutine(page, 'routine-add-hover@example.com', ['Shower', 'Show notes']);

    await field.fill('Show');
    await shower.hover();

    await expect(shower).toHaveCSS('background-color', 'rgb(241, 212, 163)');
    await expect(shower).toHaveAttribute('aria-selected', 'false');

    await shower.click();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});

test.describe('routine add field by touch', () => {
  test('leaves Select mode when the add field is tapped, then adds a match', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-add-select-tap@example.com', ['Shower', 'Vitamins']);

    await page.getByRole('button', { name: 'Select tasks and routines' }).tap();
    await page.getByRole('checkbox', { name: 'Select Shower' }).tap();
    await field.tap();

    await expect(page.getByText('1 selected')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Select tasks and routines' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Select Shower' })).toBeHidden();

    await field.fill('Vit');
    await page.getByRole('option', { name: 'Add Vitamins' }).tap();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/, /Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test.use({ hasTouch: true });

  test('adds a match with a tap', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const showNotes = page.getByRole('option', { name: 'Add Show notes' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'routine-add-tap@example.com', ['Shower', 'Show notes']);

    await field.fill('Show');
    await showNotes.tap();

    await expect(entries.getByRole('listitem')).toHaveText([/Show notes/]);
    await expect(field).toHaveValue('');
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
