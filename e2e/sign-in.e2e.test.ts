import {
  chooseFromAccountMenu,
  endAccountSessions,
  fillNewAccount,
  fillSignIn,
} from './_fixtures/account';
import { holdNextRequest } from './_fixtures/held-request';
import { expect, test } from './_fixtures/test-with-server';

test.describe('email sign-in', () => {
  test('creates an account, signs out, and signs in again', async ({ page }) => {
    const account = { name: 'Ada', email: 'ada@example.com', password: 'a-long-test-password' };
    const accountButton = page.getByRole('button', { name: 'Account', exact: true });

    await page.goto('/');

    await page.getByRole('link', { name: 'Create an account' }).click();
    await fillNewAccount(page, account);
    const releaseSignUp = await holdNextRequest(page, '**/api/auth/sign-up/email');

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByRole('link', { name: 'Sign in' })).toBeDisabled();

    await releaseSignUp();

    await expect(accountButton).toBeVisible();

    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await page.reload();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);

    await page.getByLabel('Password', { exact: true }).press('Enter');

    await expect(accountButton).toBeVisible();
  });

  test('refuses a short password before sending, then creates the account with a long one', async ({
    page,
  }) => {
    const signUpPath = '**/api/auth/sign-up/email';

    await page.goto('/create-account');
    await fillNewAccount(page, { name: 'Lin', email: 'lin@example.com', password: 'x'.repeat(8) });

    await expect(page.getByText('Use at least 16 characters.')).toBeVisible();
    await expect(page.getByText('Strength: Very weak')).toBeVisible();

    const shortSignUp = page.waitForRequest(signUpPath, { timeout: 1000 });
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(shortSignUp).rejects.toThrow('Timeout');
    await expect(page.getByText('Use at least 16 characters.')).toBeVisible();

    const passwordField = page.getByLabel('Password', { exact: true });
    await passwordField.fill('correct horse battery staple');

    await expect(page.getByText('Use at least 16 characters.')).toBeHidden();
    await expect(page.getByText('Strength: Very strong')).toBeVisible();

    const longSignUp = page.waitForRequest(signUpPath);
    await page.getByRole('button', { name: 'Create account' }).click();

    await longSignUp;
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  });

  test('shows the length rule and the strength meter between the label and the password field', async ({
    page,
  }) => {
    await page.goto('/create-account');
    const form = page.getByRole('form', { name: 'Create an account' });
    const passwordField = form.getByLabel('Password', { exact: true });
    await passwordField.fill('x'.repeat(8));

    const label = await form.getByText('Password', { exact: true }).boundingBox();
    const message = await form.getByText('Use at least 16 characters.').boundingBox();
    const meter = await form.getByText('Strength: Very weak').boundingBox();
    const field = await passwordField.boundingBox();

    expect(label!.y).toBeLessThan(message!.y);
    expect(message!.y).toBeLessThan(meter!.y);
    expect(meter!.y + meter!.height).toBeLessThanOrEqual(field!.y);
  });

  test('keeps the sign-in fields after the server ends the session', async ({ page }) => {
    const account = { name: 'Grace', email: 'grace@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();

    await endAccountSessions(new URL(page.url()).origin, account);
    await page.evaluate(() => localStorage.removeItem('run-my-day-signed-in'));
    const sessionPath = '**/api/auth/get-session**';
    const releaseSessionCheck = await holdNextRequest(page, sessionPath);

    await page.goto('/sign-in');
    const email = page.getByLabel('Email', { exact: true });
    const password = page.getByLabel('Password', { exact: true });
    await fillSignIn(page, account);

    const [response] = await Promise.all([
      page.waitForResponse(sessionPath),
      releaseSessionCheck(),
    ]);

    expect(await response.json()).toBeNull();
    await expect(email).toHaveValue(account.email);
    await expect(password).toHaveValue(account.password);

    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  });
});
