import { addTasksAndOpenRoutine } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('routine add field', () => {
  test('moves a highlight through the matches with the arrow keys, adds the highlighted task with Enter, and closes the list with Escape', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task title' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks' });
    const shower = matches.getByRole('option', { name: 'Add Shower' });
    const showNotes = matches.getByRole('option', { name: 'Add Show notes' });
    const entries = page.getByRole('list', { name: 'Tasks in this routine' });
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
});
