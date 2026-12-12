import rootPackage from '../package.json' with { type: 'json' };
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
    const serverMessage = page.getByText(`The server is running version ${rootPackage.version}`);

    await page.goto('/');

    await page.getByRole('link', { name: 'Create an account' }).click();
    await fillNewAccount(page, account);
    const releaseSignUp = await holdNextRequest(page, '**/api/auth/sign-up/email');

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByRole('link', { name: 'Sign in' })).toBeDisabled();

    await releaseSignUp();

    await expect(serverMessage).toBeVisible();

    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await page.reload();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);

    await page.getByLabel('Password', { exact: true }).press('Enter');

    await expect(serverMessage).toBeVisible();
  });

  test('keeps the sign-in fields after the server ends the session', async ({ page }) => {
    const account = { name: 'Grace', email: 'grace@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('The server is running version')).toBeVisible();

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

    await expect(page.getByText('The server is running version')).toBeVisible();
  });
});
