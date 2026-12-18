import { expect, type Locator, type Page } from '@playwright/test';

import type { HistoryRowName } from './history.domain';

export function historyRow(page: Page, { title, change }: HistoryRowName): Locator {
  const name = `${toPattern(title)}, ${toPattern(change)}`;
  const pattern = new RegExp(`^\\d+:\\d\\d, ${name}(, |$)`);
  return page.getByRole('button', { name: pattern });
}

export async function openHistoryEntry(page: Page, row: HistoryRowName): Promise<Locator> {
  await historyRow(page, row).first().click();
  return historyDialog(page);
}

export function historyDialog(page: Page): Locator {
  return page.locator('[role="dialog"][aria-label]');
}

export function historyField(dialog: Locator, label: string): Locator {
  return dialog.getByRole('group', { name: label, exact: true });
}

export async function readHistoryFieldTexts(
  page: Page,
  row: HistoryRowName,
  label: string
): Promise<string[]> {
  const texts: string[] = [];
  const dialog = historyDialog(page);
  const rows = historyRow(page, row);
  await expect(rows.first()).toBeVisible();
  for (const button of await rows.all()) {
    await button.click();
    const field = historyField(dialog, label);
    await expect(dialog).toBeVisible();
    texts.push((await field.count()) === 0 ? '' : ((await field.textContent()) ?? ''));
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
  return texts;
}

function toPattern(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
