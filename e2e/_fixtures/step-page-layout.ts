import { expect, type Locator, type Page } from '@playwright/test';

import { checkScreen } from './screen-fit';
import { closeStep } from './step-list';
import { checkMessageBelowStepName } from './step-message';

export async function checkShortStep(page: Page, appBar: Locator): Promise<void> {
  const settings = page.getByRole('button', { name: /^Settings of / });
  const background = page.getByRole('switch', { name: 'Runs in the background' });

  await checkScreen(
    page,
    'the page of a step with a short name that runs in the background',
    async () => {
      await settings.last().click();
      await background.click();
      await expect(background).toBeChecked();
      await expect(page.getByRole('switch', { name: 'Wait for done' })).toBeHidden();
    }
  );
  await checkMessageBelowStepName(page, appBar);
  await checkStepSplit(page);
  await closeStep(page);
}

async function checkStepSplit(page: Page): Promise<void> {
  const sheet = page.getByRole('dialog', { name: /^Split "/ });

  await checkScreen(page, 'the sheet that splits a step into 3 steps, with an error', async () => {
    await page.getByRole('button', { name: 'Split', exact: true }).click();
    await sheet.getByRole('button', { name: 'One step more' }).click();
    await sheet.getByRole('textbox', { name: 'Name of step 2' }).fill('');
    await sheet.getByRole('button', { name: 'Split into 3 steps' }).click();
    await expect(sheet.getByRole('alert')).toBeVisible();
  });

  await checkScreen(page, 'the window for the length of a new step', async () => {
    await sheet.getByRole('button', { name: /^Length of step 1, / }).click();
    await expect(page.getByRole('dialog', { name: 'Step length' })).toBeVisible();
  });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Step length' })).toBeHidden();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();
}
