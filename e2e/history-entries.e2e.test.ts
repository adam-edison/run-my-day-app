import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { historyField } from './_fixtures/history';
import { readHistoryLayout } from './_fixtures/layout';
import { addAndOpenTask, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('History entries', () => {
  test('shows one Task row with the rename and due date of one visit, one Added row for a step renamed in the same visit, nothing for a step added and deleted, and an Edited row for a move that opens to the step order', async ({
    page,
  }) => {
    const saved = page.getByText('All changes saved');
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    const today = page.getByRole('list', { name: /^Today · / });
    const entries = today.getByRole('listitem');

    await createAccount(page, 'history-entries@example.com');
    await addAndOpenTask(page, 'Pay rent');
    await expect(title).toHaveValue('Pay rent');

    await title.fill('Pay December rent');
    await expect(saved).toBeVisible();
    await dueRow(page).click();
    await dueDateDialog(page)
      .getByLabel('Date', { exact: true })
      .fill(toIsoDate(dayFromToday(1)));
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Sweep');
    await expect(saved).toBeVisible();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Sweep floor');
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Mop');
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Mop' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveCount(0);
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await page.getByRole('link', { name: 'Pay December rent', exact: true }).click();
    await page.getByRole('button', { name: 'Move Sweep floor up' }).click();
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue(
      'Sweep floor'
    );
    await expect(saved).toBeVisible();

    await openHistory(page);

    await expect(entries).toHaveCount(4);
    await expect(entries.nth(0)).toContainText('Pay December rent');
    await expect(entries.nth(0)).toContainText('Edited');
    await expect(entries.nth(1)).toContainText('Sweep floor');
    await expect(entries.nth(1)).toContainText('Added');
    await expect(entries.nth(1).getByText('Step', { exact: true })).toBeVisible();
    await expect(entries.nth(2)).toContainText('Pay December rent');
    await expect(entries.nth(2)).toContainText('Edited');
    await expect(entries.nth(3)).toContainText('Added');
    await expect(today.getByText('Mop')).toHaveCount(0);
    for (const entry of await entries.all()) {
      await expect(entry.getByText(/^\d{1,2}:\d{2}$/)).toBeVisible();
    }
    await expect(entries.nth(0).getByText('Task', { exact: true })).toBeVisible();

    await entries.nth(0).getByRole('button').click();
    const reorder = page.getByRole('dialog', { name: 'Pay December rent' });
    await expect(historyField(reorder, 'Step order')).toContainText(
      /Before1\. .*After1\. Sweep floor/
    );
    await reorder.getByRole('button', { name: 'Close' }).click();
    await entries.nth(2).getByRole('button').click();
    const rename = page.getByRole('dialog', { name: 'Pay December rent' });
    await expect(historyField(rename, 'Title')).toHaveText(
      'TitleBeforePay rentAfterPay December rent'
    );
    await expect(historyField(rename, 'Due')).toContainText(
      /BeforeNo due dateAfter\d{1,2} [A-Z][a-z]{2}/
    );
  });

  test('lists the date range choices, shows All time on the button after choosing it, and fits a History day at phone size', async ({
    page,
  }) => {
    const search = page.getByLabel('Search history');
    const entries = page.getByRole('listitem');
    const rangeDialog = page.getByRole('dialog', { name: 'Date range' });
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
    const longTitle = 'Call the insurance company about the cracked windshield claim';

    await createAccount(page, 'history-range@example.com');
    await addAndOpenTask(page, 'Pay rent');
    await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill(longTitle);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await openHistory(page);
    await expect(entries).toHaveCount(2);

    await page.getByRole('button', { name: 'Date range, Last 7 days' }).click();
    await expect(
      rangeDialog.getByRole('radiogroup', { name: 'Date range' }).getByRole('button')
    ).toHaveText(['Today', 'Last 7 days', 'Last 30 days', 'All time']);
    await rangeDialog.getByRole('button', { name: 'All time' }).click();
    await expect(rangeDialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Date range, All time' })).toBeVisible();
    await expect(entries).toHaveCount(2);

    await page.setViewportSize({ width: 393, height: 659 });
    await search.fill('added');
    await expect(entries).toHaveCount(1);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(allLaidOut);
    await search.fill('');
    await expect(entries).toHaveCount(2);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(allLaidOut);
  });
});
