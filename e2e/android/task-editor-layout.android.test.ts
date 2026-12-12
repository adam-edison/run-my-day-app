import { fillNewAccount } from '../_fixtures/account';
import {
  dismissChromeMessage,
  flingDown,
  flingUp,
  openInAndroidChrome,
} from '../_fixtures/android-chrome';
import { expect, test } from '../_fixtures/test-with-server';

test('keeps the task editor bar at the bottom of the screen after a hard fling to the end of a long task', async ({
  baseURL,
}) => {
  const { browser, page } = await openInAndroidChrome(`${baseURL}/create-account`);
  const account = { name: 'Ada', email: 'android@example.com', password: 'a-long-test-password' };

  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).dispatchEvent('click');
  await page.getByLabel('Task title').fill('Clean kitchen');
  await page.getByLabel('Task title').press('Enter');
  await page.getByRole('link', { name: 'Clean kitchen', exact: true }).dispatchEvent('click');

  for (const _step of Array.from({ length: 24 })) {
    await page.getByRole('button', { name: 'Add step' }).dispatchEvent('click');
  }

  await expect(page.getByText('25 steps')).toBeVisible();

  dismissChromeMessage();
  const shownHeight = await page.evaluate(() => window.innerHeight);

  for (const _round of Array.from({ length: 5 })) {
    flingUp();
    flingUp();
    flingUp();
    flingDown();
  }

  flingUp();
  flingUp();
  flingUp();
  await page.waitForTimeout(1000);

  const layout = await page.evaluate(() => {
    const bar = document.querySelector('[aria-label="Task actions"]');
    return { visibleHeight: window.innerHeight, barBottom: bar?.getBoundingClientRect().bottom };
  });
  await browser.close();

  expect(layout.visibleHeight).toBeGreaterThan(shownHeight);
  expect(layout.visibleHeight - (layout.barBottom ?? 0)).toBeLessThanOrEqual(24);
});
