import { chooseFromAccountMenu, createAccount, fillNewAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { readCreateAccountLayout } from './_fixtures/create-account';
import { expect, test } from './_fixtures/test-with-server';

const FORM_FITS = {
  isPageInsideScreenWidth: true,
  arePartsInsideForm: true,
  arePartsApart: true,
  arePartsInOrder: true,
};

test.describe('create an account', () => {
  test('fits the form on a phone, also with a refused email, and keeps the empty strength meter in place after a password is cleared', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'create-account-taken@example.com',
      password: 'a-long-test-password',
    };
    const form = page.getByRole('form', { name: 'Create an account' });
    const passwordField = form.getByLabel('Password', { exact: true });
    const emptyMeter = form.getByText('Strength:', { exact: true });
    await createAccount(page, account.email);
    await chooseFromAccountMenu(page, 'Sign out');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.goto('/create-account');
    await expect.poll(() => readCreateAccountLayout(page)).toEqual(FORM_FITS);
    const emptyMeterBox = await readBox(emptyMeter);

    await passwordField.fill('a'.repeat(16));
    await expect(form.getByText('Strength: Very weak')).toBeVisible();
    await passwordField.fill('');
    await expect(emptyMeter).toBeVisible();
    expect(await readBox(emptyMeter)).toEqual(emptyMeterBox);

    await fillNewAccount(page, account);
    await form.getByRole('button', { name: 'Create account' }).click();
    await expect(form.getByRole('alert')).toBeVisible();
    await expect.poll(() => readCreateAccountLayout(page)).toEqual(FORM_FITS);
  });
});
