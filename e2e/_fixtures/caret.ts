import type { Locator } from '@playwright/test';

export async function focusAtEnd(field: Locator): Promise<void> {
  await field.focus();
  await field.evaluate((element: HTMLTextAreaElement) => {
    element.setSelectionRange(element.value.length, element.value.length);
  });
}
