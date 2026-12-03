import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

export interface Account {
  name: string;
  email: string;
  password: string;
}

export function createTestAccount(): Account {
  const email = `ada-${randomUUID()}@example.com`;
  return { name: 'Ada', email, password: 'a-long-test-password' };
}

export async function fillNewAccount(page: Page, account: Account): Promise<void> {
  await page.getByLabel('Name').fill(account.name);
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
}

export async function submitNewAccount(page: Page, account: Account): Promise<void> {
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
}

export async function createAccount(page: Page, account: Account): Promise<void> {
  await page.goto('/create-account');
  await submitNewAccount(page, account);
  await page.waitForURL('/');
}

export async function createAccountAndSignOut(page: Page, account: Account): Promise<void> {
  await createAccount(page, account);
  await page.context().clearCookies();
}

export async function fillSignIn(page: Page, { email, password }: Account): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
}
