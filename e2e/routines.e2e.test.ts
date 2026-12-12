import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('routines', () => {
  test('creates a routine with two tasks, drags the second to the top, and finds the new order after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routines@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    for (const title of ['Shower', 'Vitamins']) {
      await page.getByLabel('Task title').fill(title);
      await page.getByLabel('Task title').press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    await page.getByRole('button', { name: 'Routines' }).click();

    await expect(page.getByText('No routines yet.')).toBeVisible();

    await page.getByLabel('Routine name').fill('Morning routine');
    await page.getByLabel('Routine name').press('Enter');

    await page.getByRole('link', { name: 'Morning routine', exact: true }).click();

    await page.getByRole('button', { name: 'Add a task' }).click();
    await page.getByRole('button', { name: 'Shower', exact: true }).click();
    await page.getByRole('button', { name: 'Add a task' }).click();
    await page.getByRole('button', { name: 'Vitamins', exact: true }).click();

    const entries = page
      .getByRole('list', { name: 'Entries in this routine' })
      .getByRole('listitem');

    await expect(entries).toHaveText([/Shower/, /Vitamins/]);
    await expect(page.getByText('2 tasks · 10 min')).toBeVisible();

    await page
      .getByLabel('Move Vitamins', { exact: true })
      .dragTo(page.getByLabel('Move Shower', { exact: true }), { steps: 20 });

    await expect(entries).toHaveText([/Vitamins/, /Shower/]);

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const routine = page.getByRole('listitem').filter({ hasText: 'Morning routine' });

    await expect(routine).toContainText('2 tasks · 10 min');

    await page.reload();
    await routine.getByRole('link', { name: 'Morning routine', exact: true }).click();

    await expect(entries).toHaveText([/Vitamins/, /Shower/]);
  });

  test('puts a cleaning routine inside a morning routine and finds it after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-inside-routine@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Wipe counter');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByRole('link', { name: 'Wipe counter', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Routines' }).click();

    for (const name of ['Cleaning routine', 'Morning routine']) {
      await page.getByLabel('Routine name').fill(name);
      await page.getByLabel('Routine name').press('Enter');
      await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }

    await page.getByRole('link', { name: 'Cleaning routine', exact: true }).click();
    await page.getByRole('button', { name: 'Add a task' }).click();
    await page.getByRole('button', { name: 'Wipe counter', exact: true }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await page.getByRole('link', { name: 'Morning routine', exact: true }).click();
    await page.getByRole('button', { name: 'Include a routine' }).click();
    await page.getByRole('button', { name: 'Cleaning routine', exact: true }).click();

    const entries = page
      .getByRole('list', { name: 'Entries in this routine' })
      .getByRole('listitem');

    await expect(entries).toHaveText([/Cleaning routine.*Included routine · 1 task · 5 min/]);

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const morning = page.getByRole('listitem').filter({ hasText: 'Morning routine' });

    await expect(morning).toContainText('1 task · 5 min');

    await page.reload();
    await morning.getByRole('link', { name: 'Morning routine', exact: true }).click();

    await expect(entries).toHaveText([/Cleaning routine.*Included routine · 1 task · 5 min/]);
  });

  test('loops a task entry 3 times, sees the routine estimate tripled, and finds the loops after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-loops@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Push-ups');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByRole('link', { name: 'Push-ups', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Routines' }).click();

    await page.getByLabel('Routine name').fill('Circuit routine');
    await page.getByLabel('Routine name').press('Enter');

    await page.getByRole('link', { name: 'Circuit routine', exact: true }).click();
    await page.getByRole('button', { name: 'Add a task' }).click();
    await page.getByRole('button', { name: 'Push-ups', exact: true }).click();

    await expect(page.getByText('1 task · 5 min')).toBeVisible();

    await page.getByRole('button', { name: 'Change the loop count of Push-ups, 1 loop' }).click();
    await page.keyboard.type('3');

    await expect(page.getByLabel('Loops', { exact: true })).toHaveValue('3');

    await page.keyboard.press('Enter');

    await expect(page.getByText('1 task · 15 min')).toBeVisible();

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const routine = page.getByRole('listitem').filter({ hasText: 'Circuit routine' });

    await expect(routine).toContainText('1 task · 15 min');

    await page.reload();
    await routine.getByRole('link', { name: 'Circuit routine', exact: true }).click();

    await expect(
      page.getByRole('button', { name: 'Change the loop count of Push-ups, 3 loops' })
    ).toBeVisible();
    const editor = page.getByRole('form', { name: 'Edit routine' });

    await expect(editor.getByText('× 3')).toBeVisible();
    await expect(editor.getByText('1 task · 15 min')).toBeVisible();
  });
});
