import { mkdirSync, readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

const ticket = '<number>';
test.use({ viewport: { width: 393, height: 659 } });

const folder = `/tmp/walk-${ticket}`;
const steps = readFileSync(`/tmp/test-steps-${ticket}.md`, 'utf8').replace(/^Preconditions:.*$/m, '');
const browserToolTexts: string[] = [];
const quotes = [...new Set([...steps.matchAll(/"([^"]+)"/g)].map(match => match[1]))].filter(
  quote => !browserToolTexts.includes(quote)
);
const seen = new Set<string>();

async function recordCase(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(800);
  const visible = await page.locator('body').innerText();
  const placeholders = await page
    .locator('input, textarea')
    .evaluateAll(fields => fields.map(field => (field as HTMLInputElement).placeholder));
  const values = await page
    .locator('input, textarea')
    .evaluateAll(fields => fields.map(field => (field as HTMLInputElement).value));
  const screen = [visible, ...placeholders, ...values].join('\n').replace(/ /g, ' ');
  quotes.filter(quote => screen.includes(quote)).forEach(quote => seen.add(quote));
  await page.screenshot({ path: `${folder}/case-${name}.png` });
}

async function press(page: Page, visibleText: string): Promise<void> {
  await page.getByText(visibleText, { exact: true }).filter({ visible: true }).first().click();
  seen.add(visibleText);
}

test(`walk the hand test for #${ticket}`, async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(folder, { recursive: true });
  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Hand Test', email: 'walk@example.com', password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();

  await recordCase(page, '1');

  expect(quotes.filter(quote => !seen.has(quote)), 'quoted texts never visible on screen').toEqual([]);
});
