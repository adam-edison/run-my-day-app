import { createAccount } from './_fixtures/account';
import { isAbove, isInsideScreen } from './_fixtures/boxes';
import { archiveTask } from './_fixtures/routine-run';
import { addRoutineThroughApi, addTaskThroughApi, openAddPicker } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const longEnding = ' before the morning shower';

const taskTitles = [
  'Shower',
  'Brush teeth',
  'Stretch',
  'Shave',
  'Make bed',
  'Vitamins',
  'Journal',
  'Water plants',
];

test.describe('routine add picker', () => {
  test('lists every task and routine before typing, puts a highlighted Create task row first after typing, and adds the row the arrow keys reach', async ({
    page,
  }) => {
    const picker = page.getByRole('dialog', { name: 'Add to Morning routine' });
    const field = picker.getByRole('combobox', { name: 'Task or routine' });
    const options = picker.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await createAccount(page, 'routine-add-picker@example.com');
    for (const title of taskTitles) {
      await addTaskThroughApi(page, title, 300);
    }
    await addRoutineThroughApi(page, 'Fresh start', []);
    await addRoutineThroughApi(page, 'Wind down', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto(`/routines/${morning}`);

    await page.screenshot({ path: '/tmp/shots-446/editor.png' });
    await openAddPicker(page);
    await page.waitForTimeout(500);
    await page.screenshot({ path: '/tmp/shots-446/picker-empty.png' });

    await expect(picker).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toHaveAttribute('placeholder', 'Search tasks and routines');
    await expect(options.getByRole('group', { name: 'Tasks' }).getByRole('option')).toHaveText(
      taskTitles.map(title => new RegExp(`^${title}`))
    );
    await expect(options.getByRole('group', { name: 'Routines' }).getByRole('option')).toHaveText([
      /^Fresh start/,
      /^Wind down/,
      /^Morning routine/,
    ]);
    await expect(options.getByRole('option', { selected: true })).toHaveCount(0);
    await expect(options.getByRole('option', { name: /^Create task/ })).toHaveCount(0);
    await expect(field).not.toHaveAttribute('aria-activedescendant');

    await field.press('ArrowUp');

    await expect(options.getByRole('option', { name: 'Add Morning routine' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expect
      .poll(() =>
        isInsideScreen(page, options.getByRole('option', { name: 'Add Morning routine' }))
      )
      .toBe(true);

    await field.pressSequentially('sh');

    await expect(options.getByRole('option')).toHaveText([
      'Create task “sh”',
      /^Shower/,
      /^Brush teeth/,
      /^Shave/,
      /^Fresh start/,
    ]);
    await expect(options.getByRole('option', { name: 'Create task “sh”' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await page.screenshot({ path: '/tmp/shots-446/picker-typed.png' });
    await field.press('ArrowDown');
    await field.press('ArrowDown');

    await expect(options.getByRole('option', { name: 'Add Brush teeth' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Brush teeth/]);
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await expect(options.getByRole('option', { name: /^Create task/ })).toHaveCount(0);

    await field.pressSequentially('Floss');
    await field.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Brush teeth/, /Floss/]);
    await expect(field).toHaveValue('');
    await expect(options.getByRole('group', { name: 'Tasks' }).getByRole('option')).toHaveCount(9);

    await options.getByRole('option', { name: 'Add Fresh start' }).click();

    await expect(entries.getByRole('listitem')).toHaveText([/Brush teeth/, /Floss/, /Fresh start/]);

    await page.keyboard.press('Escape');

    await expect(picker).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(
      entries
        .getByRole('listitem', { name: 'Floss' })
        .getByRole('img', { name: 'Today', exact: true })
    ).toBeVisible();
  });

  test('creates the typed task with a press on the Create task row', async ({ page }) => {
    const picker = page.getByRole('dialog', { name: 'Add to Morning routine' });
    const field = picker.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await createAccount(page, 'routine-add-picker-create-press@example.com');
    await addTaskThroughApi(page, 'Shower', 300);
    const morning = await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto(`/routines/${morning}`);
    await openAddPicker(page);

    await field.pressSequentially('Shower');
    await picker.getByRole('option', { name: 'Create task “Shower”' }).click();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(picker.getByRole('group', { name: 'Tasks' }).getByRole('option')).toHaveCount(2);
  });

  test('shows the refusal inside the picker when the open routine is picked', async ({ page }) => {
    const picker = page.getByRole('dialog', { name: 'Add to Morning routine' });
    await createAccount(page, 'routine-add-picker-refused@example.com');
    const morning = await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto(`/routines/${morning}`);
    await openAddPicker(page);

    await picker.getByRole('option', { name: 'Add Morning routine' }).click();

    await expect(picker.getByRole('alert')).toHaveText('A routine cannot contain itself');
    await page.screenshot({ path: '/tmp/shots-446/picker-refused.png' });
    await expect(page.getByRole('alert')).toHaveCount(1);
    await expect(page.getByText('Not saved. Fix the errors below to save.')).toBeAttached();
  });

  test('leaves archived tasks and routines out of the picker', async ({ page }) => {
    const picker = page.getByRole('dialog', { name: 'Add to Morning routine' });
    const options = picker.getByRole('listbox', { name: 'Matching tasks and routines' });
    await createAccount(page, 'routine-add-picker-archived@example.com');
    await addTaskThroughApi(page, 'Shower', 300);
    const oldTask = await addTaskThroughApi(page, 'Old gym plan', 300);
    const oldRoutine = await addRoutineThroughApi(page, 'Old routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', []);
    await archiveTask(page, { id: oldTask, steps: [] });
    await page.request.post(`/api/routines/${oldRoutine}/archive`, {
      headers: { 'X-CSRF-Token': 'orpc' },
      failOnStatusCode: true,
    });
    await page.goto(`/routines/${morning}`);

    await openAddPicker(page);

    await expect(options.getByRole('option')).toHaveText([/^Shower/, /^Morning routine/]);
  });

  test('fits the picker inside the screen with a long title and many rows', async ({ page }) => {
    const picker = page.getByRole('dialog', { name: 'Add to Morning routine' });
    const field = picker.getByRole('combobox', { name: 'Task or routine' });
    const options = picker.getByRole('listbox', { name: 'Matching tasks and routines' });
    const longTitle = 'Shave and trim the beard with the long electric trimmer' + longEnding;
    await createAccount(page, 'routine-add-picker-layout@example.com');
    for (const title of [...taskTitles, longTitle]) {
      await addTaskThroughApi(page, title, 300);
    }
    await addRoutineThroughApi(page, 'Fresh start', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto(`/routines/${morning}`);
    await openAddPicker(page);

    await expect.poll(() => isInsideScreen(page, picker)).toBe(true);
    await expect.poll(() => isAbove(field, options.getByRole('option').first())).toBe(true);
    const longRow = options.getByRole('option', { name: `Add ${longTitle}` });
    await longRow.scrollIntoViewIfNeeded();
    await expect.poll(() => isInsideScreen(page, longRow)).toBe(true);

    await field.pressSequentially(longTitle);

    const createRow = options.getByRole('option', { name: `Create task “${longTitle}”` });
    await expect.poll(() => isInsideScreen(page, createRow)).toBe(true);
    await expect.poll(() => isAbove(field, createRow)).toBe(true);
    await page.screenshot({ path: '/tmp/shots-446/picker-long.png' });
  });
});
