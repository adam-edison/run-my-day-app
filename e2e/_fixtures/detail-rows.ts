import type { Locator, Page } from '@playwright/test';

export function dueRow(page: Page): Locator {
  return readRow(page, /^Due, /);
}

export function repeatRow(page: Page): Locator {
  return readRow(page, /^Repeat, /);
}

function readRow(page: Page, name: RegExp): Locator {
  return page.getByRole('button', { name }).or(page.getByRole('group', { name }));
}
