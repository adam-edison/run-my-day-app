import { expect, type Page } from '@playwright/test';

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

export async function openSettingsGroup(
  page: Page,
  group: 'Calendar' | 'Day and time' | 'Display'
): Promise<void> {
  await chooseFromAccountMenu(page, 'Settings');
  await page.getByRole('link', { name: new RegExp(`^${group}`) }).click();
}

export async function chooseFromAccountMenu(
  page: Page,
  item: 'Settings' | 'Sign out'
): Promise<void> {
  await page.getByRole('button', { name: 'Account', exact: true }).click();
  const menu = page.getByRole('menu', { name: 'Account' });
  await menu.getByRole('menuitem', { name: item, exact: true }).click();
}
