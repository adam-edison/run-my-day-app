import { createAccount, fillNewAccount } from './_fixtures/account';
import { holdNextRequest } from './_fixtures/held-request';
import {
  addRoutineThroughApi,
  addTasksAndOpenRoutine,
  addTaskThroughApi,
  openAddPicker,
} from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('add field focus', () => {
  for (const size of [
    { width: 393, height: 659 },
    { width: 1280, height: 800 },
  ]) {
    test(`adds two tasks to a routine in a row with the keyboard only at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const field = page.getByRole('combobox', { name: 'Task or routine' });
      const opener = page.getByRole('button', { name: 'Add a task or routine' });
      const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
      await page.setViewportSize(size);
      await addTasksAndOpenRoutine(page, `add-focus-${size.width}@example.com`, ['Shower']);
      await expect(page.getByText('No tasks or routines yet.')).toBeVisible();

      await openAddPicker(page);
      await page.keyboard.type('Stretch');
      await page.keyboard.press('Enter');

      await expect(field).toBeHidden();
      await expect(entries.getByRole('listitem')).toHaveText([/Stretch/]);
      await expect(opener).toBeFocused();

      await page.keyboard.press('Enter');
      await expect(field).toBeFocused();
      await page.keyboard.type('Vitamins');
      await page.keyboard.press('Enter');

      await expect(field).toBeHidden();
      await expect(entries.getByRole('listitem')).toHaveText([/Stretch/, /Vitamins/]);
      await expect(opener).toBeFocused();
      await expect(page.getByText('All changes saved')).toBeVisible();
    });
  }

  test('adds an included routine with Enter, then a typed task, with the keyboard only', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const opener = page.getByRole('button', { name: 'Add a task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await createAccount(page, 'add-focus-included@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    await addRoutineThroughApi(page, 'Morning routine', []);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await expect(page.getByText('No tasks or routines yet.')).toBeVisible();

    await openAddPicker(page);
    await page.keyboard.type('Cleaning');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    await expect(field).toBeHidden();
    await expect(entries.getByRole('listitem')).toHaveText([/Cleaning routine/]);
    await expect(opener).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(field).toBeFocused();
    await page.keyboard.type('Stretch');
    await page.keyboard.press('Enter');

    await expect(field).toBeHidden();
    await expect(entries.getByRole('listitem')).toHaveText([/Cleaning routine/, /Stretch/]);
    await expect(opener).toBeFocused();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('closes the picker while a new task saves, shows Adding task under the add field, then lists the task and clears the add field', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await addTasksAndOpenRoutine(page, 'add-focus-held@example.com', ['Brush teeth']);
    const releaseCreate = await holdNextRequest(page, '**/rpc/tasks/create');

    await openAddPicker(page);
    await page.keyboard.type('Shower');
    await page.keyboard.press('Enter');

    await expect(field).toBeHidden();
    await expect(page.getByRole('button', { name: 'Add a task or routine, Shower' })).toBeFocused();
    await expect(page.getByText('Adding task…')).toBeVisible();

    await releaseCreate();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByRole('button', { name: 'Add a task or routine' })).toBeFocused();
  });

  test('adds two routines in a row with no click between them', async ({ page }) => {
    const field = page.getByLabel('Routine name');
    const list = page.getByRole('list', { name: 'Routines' });
    const account = {
      name: 'Ada',
      email: 'add-focus-routines@example.com',
      password: 'a-long-test-password',
    };
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await page.goto('/routines');
    await expect(page.getByText('No routines yet.')).toBeVisible();

    await field.click();
    await page.keyboard.type('Evening routine');
    await page.keyboard.press('Enter');

    await expect(list.getByRole('listitem')).toHaveText([/Evening routine/]);
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();

    await page.keyboard.type('Weekend routine');
    await page.keyboard.press('Enter');

    await expect(list.getByRole('listitem')).toHaveText([/Evening routine/, /Weekend routine/]);
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
  });

  test('adds two tasks on the Tasks screen in a row with no click between them', async ({
    page,
  }) => {
    const field = page.getByLabel('Task title');
    const account = {
      name: 'Ada',
      email: 'add-focus-tasks@example.com',
      password: 'a-long-test-password',
    };
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await field.click();
    await page.keyboard.type('Pay rent');
    await page.keyboard.press('Enter');

    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();

    await page.keyboard.type('Water plants');
    await page.keyboard.press('Enter');

    await expect(page.getByRole('link', { name: 'Water plants', exact: true })).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
  });
});
