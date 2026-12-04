import {
  createAccount,
  createSignedInAccount,
  createTestAccount,
  deleteAllSessions,
  submitNewAccount,
  waitForHomeScreen,
} from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-accounts';

test('shows sign-in at the home address (/)', async ({ page }) => {
  await page.goto('/');
  await page.waitForURL('/sign-in');
  const signInHeading = page.getByRole('heading', { name: 'Sign in' });
  await expect(signInHeading).toBeVisible();
});

test('shows home at the sign-in address (/sign-in)', async ({ page }) => {
  await createSignedInAccount(page);
  await page.goto('/sign-in');
  await page.waitForURL('/');
  const homeMessage = page.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});

test('shows home at the new account address (/create-account)', async ({ page }) => {
  await createSignedInAccount(page);
  await page.goto('/create-account');
  await page.waitForURL('/');
  const homeMessage = page.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});

test('stays signed in after a reload', async ({ page }) => {
  await createSignedInAccount(page);
  await page.reload();
  const homeMessage = page.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});

test('shows home when the session validity check fails after a new account', async ({ page }) => {
  await page.route('**/api/auth/get-session**', route => route.abort('internetdisconnected'));
  await page.goto('/create-account');
  const account = createTestAccount();
  await submitNewAccount(page, account);
  await page.waitForURL('/');
  const homeMessage = page.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});

test('shows sign-in after the session ends', async ({ page, context, baseURL }) => {
  const account = createTestAccount();
  await createAccount(page, account);
  await waitForHomeScreen(page);
  await context.setOffline(true);
  const baseUrl = String(baseURL);
  await deleteAllSessions(baseUrl, account);
  await context.setOffline(false);
  await page.waitForURL('/sign-in');
  const signInHeading = page.getByRole('heading', { name: 'Sign in' });
  await expect(signInHeading).toBeVisible();
});
