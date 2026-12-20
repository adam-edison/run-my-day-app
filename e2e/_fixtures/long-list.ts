import type { Page } from '@playwright/test';

export async function scrollDownUntilVisible(page: Page, title: string): Promise<number> {
  const list = page.getByRole('list', { name: 'Tasks', exact: true });
  const target = list.getByRole('link', { name: title, exact: true });
  let mostRows = 0;

  for (let step = 0; step < 400 && (await target.count()) === 0; step += 1) {
    await list.evaluate(scroller => {
      scroller.scrollTop = scroller.scrollHeight;
    });
    await page.waitForTimeout(100);
    mostRows = Math.max(mostRows, await list.getByRole('listitem').count());
  }

  await target.scrollIntoViewIfNeeded();

  return mostRows;
}
