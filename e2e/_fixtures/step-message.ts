import { expect, type Locator, type Page } from '@playwright/test';

import { isAbove } from './boxes';
import { checkScreen } from './screen-fit';

export async function checkMessageBelowStepName(page: Page, bar: Locator): Promise<void> {
  const field = page.getByRole('textbox', { name: 'Step name' });
  const lastSetting = page.getByRole('switch', { name: 'Runs in the background' });
  const message = page.getByText('Not saved. Fix the errors on this page to save.');
  const name = await field.inputValue();

  await checkScreen(page, 'the page of a step with an empty name', async () => {
    await field.fill('');
    await expect(message).toBeInViewport({ ratio: 1 });
    expect(await isAbove(field, message)).toBe(true);
    expect(await isAbove(lastSetting, message)).toBe(true);
    expect(await isAbove(message, bar)).toBe(true);
  });
  await field.fill(name);
  await expect(message).toBeHidden();
}
