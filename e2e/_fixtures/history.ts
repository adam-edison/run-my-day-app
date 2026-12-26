import { expect, type Locator, type Page } from '@playwright/test';

import type { HistoryRowName } from './history.domain';

export function historyRow(page: Page, { title, change, kind }: HistoryRowName): Locator {
  const name = `${toPattern(title)}, ${toPattern(change)}`;
  const end = kind === undefined ? ', ' : `, ${toPattern(kind)}$`;
  const pattern = new RegExp(`^\\d+:\\d\\d, ${name}${end}`);
  return page.getByRole('button', { name: pattern });
}

export async function openHistoryEntry(page: Page, row: HistoryRowName): Promise<Locator> {
  await historyRow(page, row).first().click();
  return historyDialog(page);
}

export function stepRunRow(page: Page, title: string): Locator {
  const pattern = new RegExp(`^\\d+:\\d\\d, ${toPattern(title)}, (\\d+ (h|min|s) ?)+, Step$`);
  return page.getByRole('button', { name: pattern });
}

export async function openHistorySearch(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Search history' }).click();
  return page.getByRole('textbox', { name: 'Search history' });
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

function historyDialog(page: Page): Locator {
  return page.locator('[role="dialog"][aria-label]');
}

function toPattern(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
