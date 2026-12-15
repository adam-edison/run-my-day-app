import { fillNewAccount } from './_fixtures/account';
import { readFilterRowLayout } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('History filter wrap', () => {
  test('wraps the filter buttons inside a phone screen, filters by kind, and fits one line at desktop width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'history-filters-wrap@example.com',
      password: 'a-long-test-password',
    };
    const filters = page.getByRole('group', { name: 'Show' });
    const all = filters.getByRole('button', { name: 'All', exact: true });
    const routines = filters.getByRole('button', { name: 'Routines', exact: true });
    const steps = filters.getByRole('button', { name: 'Steps', exact: true });
    const tasks = filters.getByRole('button', { name: 'Tasks', exact: true });
    const metrics = filters.getByRole('button', { name: 'Metrics', exact: true });
    const search = page.getByLabel('Search history');
    const range = page.getByRole('button', { name: /^Date range, / });
    const entries = page.getByRole('listitem');
    const added = entries.filter({ hasText: 'Pay rent' });
    const nothingMatches = page.getByText('Nothing matches the search and filters.');
    const filterRow = {
      row: filters,
      buttons: [all, routines, steps, tasks, metrics],
      barParts: [search, filters, range],
    };
    const phoneLayout = {
      areButtonsOnScreen: true,
      areButtonsApart: true,
      areButtonsInReadingOrder: true,
      areLinesLeftAligned: true,
      isRowInsideItsWidth: true,
      isRowScrolledSideways: false,
      isPageInsideScreenWidth: true,
      buttonLineCount: 2,
      areBarPartsOnOneLine: false,
    };
    const desktopLayout = { ...phoneLayout, buttonLineCount: 1, areBarPartsOnOneLine: true };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await page.getByLabel('Task title').fill('Pay rent');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();

    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();
    await expect(search).toBeVisible();
    for (const button of filterRow.buttons) {
      await expect(button).toBeVisible();
    }
    await expect(range).toBeVisible();
    await expect(added).toBeVisible();

    expect(await readFilterRowLayout(page, filterRow)).toEqual(phoneLayout);

    await filters.hover();
    await page.mouse.wheel(400, 0);
    expect(await readFilterRowLayout(page, filterRow)).toEqual(phoneLayout);

    await metrics.click();
    await expect(metrics).toHaveAttribute('aria-pressed', 'true');
    await expect(all).toHaveAttribute('aria-pressed', 'false');
    await expect(nothingMatches).toBeVisible();
    await expect(entries).toHaveCount(0);

    await all.click();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await expect(metrics).toHaveAttribute('aria-pressed', 'false');
    await expect(nothingMatches).toBeHidden();
    await expect(added).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 600 });
    await expect(added).toBeVisible();
    expect(await readFilterRowLayout(page, filterRow)).toEqual(desktopLayout);
  });
});
