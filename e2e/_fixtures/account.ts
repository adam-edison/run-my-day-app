import { type Page, request } from '@playwright/test';

import type { Account } from './account.domain';

export async function fillNewAccount(page: Page, account: Account): Promise<void> {
  const form = page.getByRole('form', { name: 'Create an account' });
  await form.getByLabel('Name (required)').fill(account.name);
  await form.getByLabel('Email (required)').fill(account.email);
  await form.getByLabel('Password (required)').fill(account.password);
}

export async function fillSignIn(page: Page, { email, password }: Account): Promise<void> {
  const form = page.getByRole('form', { name: 'Sign in' });
  await form.getByLabel('Email (required)').fill(email);
  await form.getByLabel('Password (required)').fill(password);
}

export async function endAccountSessions(baseURL: string, account: Account): Promise<void> {
  const client = await request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
  try {
    const credentials = { email: account.email, password: account.password };
    await client.post('/api/auth/sign-in/email', { data: credentials, failOnStatusCode: true });
    await client.post('/api/auth/revoke-sessions', { data: {}, failOnStatusCode: true });
  } finally {
    await client.dispose();
  }
}
