import { type APIRequestContext, expect, type Page, request } from '@playwright/test';

import type { Account } from './account.domain';
import { openPlan } from './tasks';

export async function createAccount(page: Page, email: string): Promise<void> {
  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Ada', email, password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  await openPlan(page);
}

export async function fillNewAccount(page: Page, account: Account): Promise<void> {
  const form = page.getByRole('form', { name: 'Create an account' });

  const nameField = form.getByLabel('Name', { exact: true });
  await nameField.fill(account.name);

  const emailField = form.getByLabel('Email', { exact: true });
  await emailField.fill(account.email);

  const passwordField = form.getByLabel('Password', { exact: true });
  await passwordField.fill(account.password);
}

export async function fillSignIn(page: Page, { email, password }: Account): Promise<void> {
  const form = page.getByRole('form', { name: 'Sign in' });

  const emailField = form.getByLabel('Email', { exact: true });
  await emailField.fill(email);

  const passwordField = form.getByLabel('Password', { exact: true });
  await passwordField.fill(password);
}

export async function chooseFromAccountMenu(
  page: Page,
  item: 'Settings' | 'Sign out'
): Promise<void> {
  await page.getByRole('button', { name: 'Account', exact: true }).click();
  const menu = page.getByRole('menu', { name: 'Account' });
  await menu.getByRole('menuitem', { name: item, exact: true }).click();
}

export async function endAccountSessions(baseURL: string, account: Account): Promise<void> {
  const client = await request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
  await revokeSessionsAndDispose(client, account);
}

async function revokeSessionsAndDispose(
  client: APIRequestContext,
  account: Account
): Promise<void> {
  try {
    const credentials = { email: account.email, password: account.password };
    await client.post('/api/auth/sign-in/email', { data: credentials, failOnStatusCode: true });

    await client.post('/api/auth/revoke-sessions', { data: {}, failOnStatusCode: true });
  } finally {
    await client.dispose();
  }
}
