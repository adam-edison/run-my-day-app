import { expect, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { addLabel } from './labels';
import { dragHandleByTouch } from './touch';

const dropMilliseconds = 500;

export async function nestTagByTouch(page: Page): Promise<void> {
  for (const name of ['Home', 'Errands', 'Calls']) {
    await addLabel(page, { kind: 'tag', name });
  }
  await page.goto('/settings/tags');
  await expect.poll(() => readTagLevels(page)).toEqual(['1 Home', '1 Errands', '1 Calls']);
  await waitUntilTagsCanMove(page, 3);

  const home = await readBox(page.getByRole('listitem', { name: 'Home', exact: true }));
  await dragHandleByTouch(page, 'Calls', { y: home.y + home.height / 2, right: 0 });
  await expect.poll(() => readTagLevels(page)).toEqual(['1 Home', '2 Calls', '1 Errands']);
  await page.waitForTimeout(dropMilliseconds);

  const errands = await readBox(page.getByRole('listitem', { name: 'Errands', exact: true }));
  await dragHandleByTouch(page, 'Calls', { y: errands.y + errands.height * 0.95, right: -60 });
  await expect.poll(() => readTagLevels(page)).toEqual(['1 Home', '1 Errands', '1 Calls']);
}

function readTagLevels(page: Page): Promise<string[]> {
  return page
    .getByRole('list', { name: 'Tags', exact: true })
    .getByRole('listitem')
    .evaluateAll(rows =>
      rows.map(row => `${row.getAttribute('aria-level')} ${row.getAttribute('aria-label')}`)
    );
}

async function waitUntilTagsCanMove(page: Page, tagCount: number): Promise<void> {
  const list = page.getByRole('list', { name: 'Tags', exact: true });
  await expect
    .poll(() =>
      list.evaluate(
        element =>
          [...element.querySelectorAll('*')].filter(
            item =>
              getComputedStyle(item).position === 'absolute' &&
              item.querySelector('[role="listitem"]') !== null
          ).length
      )
    )
    .toBe(tagCount);
}
