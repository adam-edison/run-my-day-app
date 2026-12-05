import type { Page, Route } from '@playwright/test';

import {
  createAccount,
  createSignedInAccount,
  createTestAccount,
  fillSignIn,
  waitForHomeScreen,
} from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-accounts';

async function abortAfterServerAnswers(route: Route): Promise<void> {
  await route.fetch();
  await route.abort('internetdisconnected');
}

async function tapSignOut(page: Page): Promise<void> {
  await waitForHomeScreen(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
}

test('shows sign-in after a sign-out and a reload', async ({ page }) => {
  await createSignedInAccount(page);
  const pageLoad = page.waitForEvent('load');
  await tapSignOut(page);
  await pageLoad;
  await page.waitForURL('/sign-in');
  await page.reload();
  const signInHeading = page.getByRole('heading', { name: 'Sign in' });
  await expect(signInHeading).toBeVisible();
});

test('signs out on a retry after a lost answer', async ({ page }) => {
  await createSignedInAccount(page);
  await page.route('**/api/auth/sign-out', abortAfterServerAnswers, { times: 1 });
  await tapSignOut(page);
  const message = page.getByRole('alert');
  await expect(message).toHaveText('The server cannot be reached');
  const sessionResponse = await page.request.get('/api/auth/get-session');
  const session = await sessionResponse.json();
  expect(session).toBeNull();
  const pageLoad = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await pageLoad;
  await page.waitForURL('/sign-in');
  const signInHeading = page.getByRole('heading', { name: 'Sign in' });
  await expect(signInHeading).toBeVisible();
});

test('keeps another device signed in', async ({ page, browser, baseURL }) => {
  const account = createTestAccount();
  await createAccount(page, account);
  const otherDevice = await browser.newContext({ baseURL });
  const otherPage = await otherDevice.newPage();
  await otherPage.goto('/sign-in');
  await fillSignIn(otherPage, account);
  await otherPage.getByRole('button', { name: 'Sign in' }).click();
  await waitForHomeScreen(otherPage);
  await tapSignOut(page);
  await page.waitForURL('/sign-in');
  await otherPage.reload();
  const homeMessage = otherPage.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});

test('stays signed in after a sign-out with no connection', async ({ page, context }) => {
  await createSignedInAccount(page);
  await waitForHomeScreen(page);
  await context.setOffline(true);
  await tapSignOut(page);
  const message = page.getByRole('alert');
  await expect(message).toHaveText('The server cannot be reached');
  const homeMessage = page.getByText('The server is running version');
  await expect(homeMessage).toBeVisible();
});
