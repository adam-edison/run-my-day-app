import type { Request, Route } from '@playwright/test';

import {
  createAccount,
  createAccountAndSignOut,
  createTestAccount,
  fillNewAccount,
  fillSignIn,
  submitNewAccount,
} from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-accounts';

test('creates an account and signs the user in', async ({ page }) => {
  const account = createTestAccount();
  await createAccount(page, account);
  const response = await page.request.get('/api/auth/get-session');
  const session = await response.json();
  expect(session.user.email).toBe(account.email);
});

test('refuses an email that already has an account', async ({ page }) => {
  const account = createTestAccount();
  await createAccountAndSignOut(page, account);
  await page.goto('/create-account');
  await submitNewAccount(page, account);
  const message = page.getByRole('alert');
  await expect(message).toContainText('User already exists');
});

test('refuses a password with fewer than 16 characters', async ({ page }) => {
  const account = { ...createTestAccount(), password: 'x'.repeat(15) };
  await page.goto('/create-account');
  await submitNewAccount(page, account);
  const message = page.getByRole('alert');
  await expect(message).toContainText('Password too short');
});

test('signs in with the correct password', async ({ page }) => {
  const account = createTestAccount();
  await createAccountAndSignOut(page, account);
  await page.goto('/sign-in');
  await fillSignIn(page, account);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('/');
  const response = await page.request.get('/api/auth/get-session');
  const session = await response.json();
  expect(session.user.email).toBe(account.email);
});

test('signs in on Enter in the password field', async ({ page }) => {
  const account = createTestAccount();
  await createAccountAndSignOut(page, account);
  await page.goto('/sign-in');
  await fillSignIn(page, account);
  await page.getByLabel('Password').press('Enter');
  await page.waitForURL('/');
  const homeMessage = page.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});

test('refuses a wrong password', async ({ page }) => {
  const account = createTestAccount();
  const wrongPassword = `wrong ${account.password}`;
  await createAccountAndSignOut(page, account);
  await page.goto('/sign-in');
  await fillSignIn(page, { ...account, password: wrongPassword });
  await page.getByRole('button', { name: 'Sign in' }).click();
  const message = page.getByRole('alert');
  await expect(message).toContainText('Invalid email or password');
});

test('moves between the sign-in and create account screens', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.waitForURL('/create-account');
  await page.getByRole('link', { name: 'Sign in to an existing account' }).click();
  await page.waitForURL('/sign-in');
  const signInHeading = page.getByRole('heading', { name: 'Sign in' });
  await expect(signInHeading).toBeVisible();
});

test('scrolls to the last control in a browser window shorter than the form', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 250 });
  await page.goto('/create-account');
  const heading = page.getByRole('heading', { name: 'Create an account' });
  await expect(heading).toBeInViewport({ ratio: 1 });
  await page.mouse.move(200, 100);
  await page.mouse.wheel(0, 1000);
  const signInLink = page.getByRole('link', { name: 'Sign in to an existing account' });
  await expect(signInLink).toBeInViewport({ ratio: 1 });
});

test('sends one request for two presses at once', async ({ page }) => {
  const account = createTestAccount();
  const requests: Request[] = [];
  page.on('request', request => requests.push(request));
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  const createButton = page.getByRole('button', { name: 'Create account' });
  await createButton.evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });
  await page.waitForURL('/');
  const requestUrls = requests.map(request => request.url());
  const signUpUrls = requestUrls.filter(url => url.endsWith('/sign-up/email'));
  expect(signUpUrls).toHaveLength(1);
});

test('ignores a second form during a request', async ({ page }) => {
  const account = createTestAccount();
  const signUpRoutes: Route[] = [];
  await page.route('**/api/auth/sign-up/email', route => {
    signUpRoutes.push(route);
  });
  await page.goto('/create-account');
  await submitNewAccount(page, account);
  await expect.poll(() => signUpRoutes.length).toBe(1);
  await page.getByRole('link', { name: 'Sign in to an existing account' }).click();
  await page.waitForURL('/sign-in');
  const signInButton = page.getByRole('button', { name: 'Sign in', exact: true });
  await expect(signInButton).toBeDisabled();
  await signUpRoutes[0]?.continue();
  await expect(page).toHaveURL('/');
});

test('explains a lost answer to a new account', async ({ page }) => {
  const account = createTestAccount();
  const signUpPath = '**/api/auth/sign-up/email';
  await page.route(signUpPath, async route => {
    await route.fetch();
    await route.abort('connectionreset');
  });
  await page.goto('/create-account');
  await submitNewAccount(page, account);
  const message = page.getByRole('alert');
  await expect(message).toContainText('Your account may already exist');
  await page.unroute(signUpPath);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(message).toContainText('User already exists');
});

test('shows that the server is unreachable while offline', async ({ page, context }) => {
  const account = createTestAccount();
  await page.goto('/sign-in');
  await fillSignIn(page, account);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const message = page.getByRole('alert');
  await expect(message).toContainText('The server cannot be reached');
});
