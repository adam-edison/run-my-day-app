import { fillNewAccount } from './_fixtures/account';
import { holdNextRequest } from './_fixtures/held-request';
import { addTasksAndOpenRoutine } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('add field focus', () => {
  for (const size of [
    { width: 393, height: 659 },
    { width: 1280, height: 800 },
  ]) {
    test(`adds two tasks to a routine in a row with no click between them at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const field = page.getByRole('combobox', { name: 'Task title' });
      const entries = page.getByRole('list', { name: 'Tasks in this routine' });
      await page.setViewportSize(size);
      await addTasksAndOpenRoutine(page, `add-focus-${size.width}@example.com`, ['Shower']);
      await expect(page.getByText('No tasks yet.')).toBeVisible();

      await field.click();
      await page.keyboard.type('Stretch');
      await page.keyboard.press('Enter');

      await expect(entries.getByRole('listitem')).toHaveText([/Stretch/]);
      await expect(field).toHaveValue('');
      await expect(field).toBeFocused();

      await page.keyboard.type('Vitamins');
      await page.keyboard.press('Enter');

      await expect(entries.getByRole('listitem')).toHaveText([/Stretch/, /Vitamins/]);
      await expect(field).toHaveValue('');
      await expect(field).toBeFocused();
      await expect(page.getByText('All changes saved')).toBeVisible();
    });
  }

  test('keeps the text typed while a new task saves, and keeps the field focused', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task title' });
    const entries = page.getByRole('list', { name: 'Tasks in this routine' });
    await addTasksAndOpenRoutine(page, 'add-focus-held@example.com', ['Brush teeth']);
    const releaseCreate = await holdNextRequest(page, '**/rpc/tasks/create');

    await field.click();
    await page.keyboard.type('Shower');
    await page.keyboard.press('Enter');

    await expect(page.getByText('Adding task…')).toBeVisible();
    await expect(field).toBeEditable();
    await expect(field).toBeFocused();

    await page.keyboard.type('Floss');

    await expect(field).toHaveValue('ShowerFloss');

    await releaseCreate();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(field).toHaveValue('Floss');
    await expect(field).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Floss/]);
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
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
