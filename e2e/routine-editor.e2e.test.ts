import { openAddPicker } from './_fixtures/routines';
import { fillNewAccount } from './_fixtures/account';
import { countTextLines, isAbove, isInsideScreen } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('routine editor', () => {
  test('creates a routine with two tasks, reorders them by drag and by keyboard, and finds the new order after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-editor@example.com',
      password: 'a-long-test-password',
    };
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const taskField = page.getByRole('combobox', { name: 'Task or routine' });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    const laidOut = {
      isPageInsideScreenWidth: true,
      areRowsInsideScreenWidth: true,
      areTextsInsideRows: true,
      arePartsApart: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();
    await page.goto('/routines');
    await page.getByLabel('Routine name').fill('Morning routine');
    await page.getByLabel('Routine name').press('Enter');
    await page.getByRole('link', { name: 'Morning routine' }).click();

    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
    await expect(page.getByText('No tasks or routines yet.')).toBeVisible();

    await openAddPicker(page);
    await taskField.fill('Shower');
    await taskField.press('Enter');
    await expect(entries.getByText('Shower')).toBeAttached();
    await taskField.fill('Vitamins');
    await taskField.press('Enter');
    await expect(entries.getByText('Vitamins')).toBeAttached();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByText('2 tasks · 2 steps · 10 min')).toBeVisible();
    await expect.poll(() => isAbove(parts.rows.last(), parts.form)).toBe(true);

    await page
      .getByLabel('Move Vitamins', { exact: true })
      .dragTo(entries.getByText('Shower', { exact: true }), { steps: 20 });

    await expect(parts.rows).toHaveText([/Vitamins/, /Shower/]);

    await page.getByLabel('Move Vitamins', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowDown');

    await expect(parts.rows).toHaveText([/Shower/, /Vitamins/]);

    await page.getByLabel('Move Vitamins', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowUp');

    await expect(parts.rows).toHaveText([/Vitamins/, /Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(parts.rows).toHaveText([/Vitamins/, /Shower/]);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);

    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(page).toHaveURL('/routines');
    await expect(page.getByText('2 tasks · 2 steps · 10 min')).toBeVisible();
  });

  test('shows entries as task rows with each long title on one line, and fits a long name and a name error at each screen size', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-editor-fit@example.com',
      password: 'a-long-test-password',
    };
    const longPart = 'before the early train on the days with a gym class and a long meeting';
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const taskField = page.getByRole('combobox', { name: 'Task or routine' });
    const nameField = page.getByLabel('Name', { exact: true });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    const laidOut = {
      isPageInsideScreenWidth: true,
      areRowsInsideScreenWidth: true,
      areTextsInsideRows: true,
      arePartsApart: true,
    };
    const titles = ['Shower', 'Pack the gym bag', 'Vitamins', 'Make the bed', 'Read the news'];

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();
    await page.goto('/routines');
    await page.getByLabel('Routine name').fill('Morning');
    await page.getByLabel('Routine name').press('Enter');
    await page.getByRole('link', { name: 'Morning' }).click();
    await expect(nameField).toHaveValue('Morning');

    await openAddPicker(page);
    for (const title of titles) {
      await taskField.fill(`${title} ${longPart}`);
      await taskField.press('Enter');
      await expect(entries.getByText(`${title} ${longPart}`)).toBeAttached();
    }
    await page.getByRole('button', { name: 'Close' }).click();
    await nameField.fill(`Morning routine ${longPart}`);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await nameField.fill('');
    await expect(page.getByText('Enter a name.')).toBeVisible();

    const firstRow = parts.rows.first();
    await expect(firstRow.getByRole('img', { name: 'Ready' })).toBeVisible();
    await expect(firstRow.getByRole('img', { name: 'No priority' })).toBeVisible();
    await expect(firstRow.getByText('1 step · 5 min')).toBeVisible();
    await expect(firstRow.getByLabel(`Move Shower ${longPart}`, { exact: true })).toBeVisible();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
      await expect.poll(() => countTextLines(firstRow.getByText(`Shower ${longPart}`))).toBe(1);
      await expect(firstRow.getByRole('link')).toHaveAccessibleName(`Shower ${longPart}`);
      const footer = page.getByRole('toolbar', { name: 'Routine actions' });
      await expect.poll(() => isInsideScreen(page, footer)).toBe(true);
    }

    await page.getByRole('button', { name: 'Select tasks and routines' }).click();
    await expect
      .poll(() =>
        isInsideScreen(page, page.getByRole('toolbar', { name: 'Selected tasks and routines' }))
      )
      .toBe(true);
  });
});
