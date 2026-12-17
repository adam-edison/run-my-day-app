import type { Page } from '@playwright/test';

export function readStepTitles(page: Page): Promise<string[]> {
  return page
    .getByRole('list', { name: 'Steps' })
    .getByRole('textbox')
    .evaluateAll(fields => fields.map(field => (field as HTMLTextAreaElement).value));
}
