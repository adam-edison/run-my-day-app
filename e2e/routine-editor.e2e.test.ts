import { addRoutine, addThroughPicker, startSelecting } from './_fixtures/routines';
import { fillNewAccount } from './_fixtures/account';
import { isAbove, isInsideScreen } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';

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
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await page.goto('/routines');
    await addRoutine(page, 'Morning routine');
    await page.getByRole('link', { name: 'Morning routine' }).click();

    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
    await expect(page.getByText('No tasks or routines yet.')).toBeVisible();

    await addThroughPicker(page, 'Shower');
    await expect(entries.getByText('Shower')).toBeVisible();
    await addThroughPicker(page, 'Vitamins');
    await expect(entries.getByText('Vitamins')).toBeVisible();
    const editor = page.getByRole('form', { name: 'Edit routine' });
    await expect(editor.getByText('10 min', { exact: true })).toBeVisible();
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

    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);

    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(page).toHaveURL('/routines');
    await expect(page.getByRole('link', { name: 'Morning routine' })).toContainText('10 min');
  });

  test('fits long titles on two lines, a long name, and a name error, and keeps the select bar inside the screen', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-editor-fit@example.com',
      password: 'a-long-test-password',
    };
    const longPart = 'before the early train on the days with a gym class and a long meeting';
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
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
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await page.goto('/routines');
    await addRoutine(page, 'Morning');
    await page.getByRole('link', { name: 'Morning' }).click();
    await expect(nameField).toHaveValue('Morning');

    for (const title of titles) {
      await addThroughPicker(page, `${title} ${longPart}`);
      await expect(entries.getByText(`${title} ${longPart}`)).toBeVisible();
    }
    await nameField.fill(`Morning routine ${longPart}`);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await nameField.fill('');
    await expect(page.getByText('Enter a name.')).toBeVisible();

    const firstRow = parts.rows.first();
    await expect(firstRow.getByText('5 min', { exact: true })).toBeVisible();
    await expect(firstRow.getByLabel(`Move Shower ${longPart}`, { exact: true })).toBeVisible();

    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    const rowName = firstRow.getByText(`Shower ${longPart}`);
    await expect.poll(async () => (await rowName.boundingBox())?.height).toBe(40);
    await expect(firstRow.getByRole('link')).toHaveAccessibleName(`Shower ${longPart}, 5 min`);
    await expect
      .poll(() => isInsideScreen(page, page.getByRole('button', { name: 'Start', exact: true })))
      .toBe(true);

    await startSelecting(page);
    await expect
      .poll(() =>
        isInsideScreen(page, page.getByRole('toolbar', { name: 'Selected tasks and routines' }))
      )
      .toBe(true);
  });
});
