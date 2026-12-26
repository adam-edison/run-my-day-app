import { fillNewAccount } from './_fixtures/account';
import { readHistoryLayout } from './_fixtures/layout';
import { addAndOpenTask, completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('History search', () => {
  test('finds entries by title, change, and kind, shows nothing for no match, and fits at desktop and phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'history-search@example.com',
      password: 'a-long-test-password',
    };
    const search = page.getByLabel('Search history');
    const entries = page.getByRole('listitem');
    const statusEntry = entries
      .filter({ hasText: 'Status changed' })
      .filter({ has: page.getByText('Task', { exact: true }) });
    const stepEntry = entries
      .filter({ hasText: 'Status changed' })
      .filter({ has: page.getByText('Step', { exact: true }) });
    const addedEntry = entries.filter({ hasText: 'Added' });
    const taskEntries = entries.filter({ has: page.getByText('Task', { exact: true }) });
    const noMatch = page.getByText('Nothing matches the search and filters.');
    const filters = page
      .getByRole('group', { name: 'Show' })
      .getByRole('button')
      .or(page.getByRole('button', { name: /^Date range, / }));
    const historyParts = { search, filters, entries };
    const allLaidOut = {
      arePartsOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsApart: true,
      isSearchTextWhole: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();

    await addAndOpenTask(page, 'Pay rent');
    await expect(page.getByRole('form', { name: 'Edit task' }).getByLabel('Title')).toHaveValue(
      'Pay rent'
    );

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await openHistory(page);
    await expect(search).toBeVisible();
    await expect(entries).toHaveCount(3);
    await expect(entries.filter({ hasText: 'Pay rent' })).toHaveCount(3);
    await expect(statusEntry.getByText('Task', { exact: true })).toBeVisible();
    await expect(stepEntry.getByText('Step', { exact: true })).toBeVisible();
    await expect(addedEntry.getByText('Task', { exact: true })).toBeVisible();
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(allLaidOut);

    await search.fill('status changed');
    await expect(entries).toHaveCount(2);
    await expect(statusEntry).toBeVisible();
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(allLaidOut);

    await search.fill('added');
    await expect(entries).toHaveCount(1);
    await expect(addedEntry).toBeVisible();

    await search.fill('task');
    await expect(entries).toHaveCount(2);
    await expect(taskEntries).toHaveCount(2);
    await expect(stepEntry).toHaveCount(0);

    await search.fill('step');
    await expect(entries).toHaveCount(1);
    await expect(stepEntry.getByText('Step', { exact: true })).toBeVisible();

    await search.fill('pay');
    await expect(entries).toHaveCount(3);
    await expect(statusEntry).toBeVisible();
    await expect(stepEntry).toBeVisible();
    await expect(addedEntry).toBeVisible();
    await expect(noMatch).toHaveCount(0);

    await search.fill('payzz');
    await expect(noMatch).toBeVisible();
    await expect(entries).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await search.fill('status changed');
    await expect(entries).toHaveCount(2);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(allLaidOut);

    await search.fill('');
    await expect(entries).toHaveCount(3);
    await expect(noMatch).toHaveCount(0);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(allLaidOut);
  });
});
