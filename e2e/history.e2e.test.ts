import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History', () => {
  test('renames a task, opens History under Progress, and finds the rename and the add', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'history@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Pay rent');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();

    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await title.fill('Pay December rent');

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Back to tasks' }).click();
    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();

    await expect(page.getByLabel('Search history')).toBeVisible();
    const rename = page.getByRole('listitem').filter({ hasText: 'Renamed from Pay rent' });
    const add = page.getByRole('listitem').filter({ hasText: 'Added' });

    await expect(rename).toContainText('Pay December rent');
    await expect(add).toContainText('Pay rent');
  });

  test('wraps every filter button inside a 390 by 844 window with no sideways scrolling', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'filters@example.com', password: 'a-long-test-password' };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();

    const filters = page.getByRole('group', { name: 'Show' });
    await expect(filters.getByRole('button', { name: 'All', exact: true })).toBeVisible();

    for (const label of ['All', 'Routines', 'Steps', 'Tasks', 'Metrics']) {
      const box = await filters.getByRole('button', { name: label, exact: true }).boundingBox();

      expect(box).not.toBeNull();
      if (box === null) continue;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    }
    const all = await filters.getByRole('button', { name: 'All', exact: true }).boundingBox();
    const metrics = await filters
      .getByRole('button', { name: 'Metrics', exact: true })
      .boundingBox();
    expect(metrics?.y).toBeGreaterThanOrEqual((all?.y ?? 0) + (all?.height ?? 0));
    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth).toBe(390);
  });
});
