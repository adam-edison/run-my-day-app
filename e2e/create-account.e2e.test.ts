import { chooseFromAccountMenu, createAccount, fillNewAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { readCreateAccountLayout } from './_fixtures/create-account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('create an account', () => {
  test('rates sixteen repeated letters Very weak without an alert, and brings back the empty meter in the same place when the password is cleared', async ({
    page,
  }) => {
    const form = page.getByRole('form', { name: 'Create an account' });
    const passwordField = form.getByLabel('Password', { exact: true });
    const emptyMeter = form.getByText('Strength:', { exact: true });

    await page.goto('/create-account');
    const emptyMeterBox = await readBox(emptyMeter);

    await passwordField.fill('a'.repeat(16));

    await expect(form.getByText('Strength: Very weak')).toBeVisible();
    await expect(form.getByText('Use at least 16 characters.')).toBeVisible();
    await expect(form.getByRole('alert')).toBeHidden();

    await passwordField.fill('');

    await expect(emptyMeter).toBeVisible();
    expect(await readBox(emptyMeter)).toEqual(emptyMeterBox);
  });

  test('refuses an email that already has an account, keeps every field, and fits the form at desktop and phone size', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'create-account-taken@example.com',
      password: 'a-long-test-password',
    };
    const form = page.getByRole('form', { name: 'Create an account' });
    const laidOut = {
      isPageInsideScreenWidth: true,
      arePartsInsideForm: true,
      arePartsApart: true,
      arePartsInOrder: true,
    };
    const sizes = [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ];

    await createAccount(page, account.email);
    await chooseFromAccountMenu(page, 'Sign out');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.goto('/create-account');
    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readCreateAccountLayout(page)).toEqual(laidOut);
    }

    await fillNewAccount(page, account);
    await form.getByRole('button', { name: 'Create account' }).click();

    await expect(form.getByRole('alert')).toHaveText('An account with this email already exists.');
    await expect(form.getByLabel('Name', { exact: true })).toHaveValue(account.name);
    await expect(form.getByLabel('Email', { exact: true })).toHaveValue(account.email);
    await expect(form.getByLabel('Password', { exact: true })).toHaveValue(account.password);
    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readCreateAccountLayout(page)).toEqual(laidOut);
    }
  });
});
