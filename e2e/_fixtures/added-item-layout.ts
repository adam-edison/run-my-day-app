import { expect, type Locator, type Page } from '@playwright/test';

import type { AddedItemSetup } from './added-item-layout.domain';
import { checkScreen } from './screen-fit';

const HIGHLIGHT = 'rgb(251, 238, 219)';

export async function checkAddedItems(
  page: Page,
  { field, shortName }: AddedItemSetup
): Promise<void> {
  const longName = `${shortName} ${'with everyone who lives in the house '.repeat(7)}`
    .slice(0, 200)
    .trim();

  for (const name of [shortName, longName]) {
    await checkScreen(
      page,
      `a new, highlighted row with a name of ${name.length} letters`,
      async () => {
        await page.getByRole('button', { name: 'Add', exact: true }).click();
        await page.getByLabel(field, { exact: true }).fill(name);
        await page.keyboard.press('Enter');
        await expect(page.getByText(`Added "${name}".`)).toBeVisible();
        await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
        await expectHighlight(page.getByRole('link', { name }).last());
      }
    );
  }
}

export async function expectHighlight(row: Locator): Promise<void> {
  await expect(row).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      row.evaluate(link =>
        [link, link.parentElement].map(part => part && getComputedStyle(part).backgroundColor)
      )
    )
    .toContain(HIGHLIGHT);
}
