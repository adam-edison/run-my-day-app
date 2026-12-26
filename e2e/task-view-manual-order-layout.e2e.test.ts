import { createAccount } from './_fixtures/account';
import { isBoxWithin, readBox } from './_fixtures/boxes';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { chooseSortField } from './_fixtures/manual-order';
import { createManualView } from './_fixtures/manual-views';
import { readPopupLayout } from './_fixtures/popup-layout';
import { addTask } from './_fixtures/routine-run';
import { waitForSettledScreen } from './_fixtures/screenshots';
import { countShownLines } from './_fixtures/task-list-rows';
import { readTaskRowLayout } from './_fixtures/task-row-layout';
import { chooseView, closeSheet, openFilters, openSorts } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the look of a manual task view', () => {
  test('keeps the handle, the status, and the texts of a short and a long task apart and inside the row', async ({
    page,
  }) => {
    const longTitle = 'Call the insurance company about the cracked windshield';
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    const rows = list.getByRole('listitem');
    const due = { date: toIsoDate(dayFromToday(-3)), time: '13:55', isOptional: false };
    await createAccount(page, 'manual-order-layout@example.com');
    const milk = await addTask(page, { title: 'Milk', status: 'ready' });
    await createManualView(page, 'My order', [milk.id]);
    await page.reload();
    await chooseView(page, 'My order');

    const shortHandle = page.getByLabel('Move Milk', { exact: true });
    const shortParts = [
      shortHandle,
      rows.first().getByRole('img', { name: 'Ready' }),
      rows.first().getByText('Milk', { exact: true }),
    ];
    await expect(shortHandle).toBeVisible();
    expect(await readTaskRowLayout(page, { row: rows.first(), lines: [shortParts] })).toEqual({
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      areLinesStacked: true,
      isEachPartOnOneLine: true,
    });
    const handleBox = await readBox(shortHandle);
    expect(handleBox.width).toBeGreaterThanOrEqual(28);
    expect(handleBox.height).toBeGreaterThanOrEqual(49);

    await addTask(page, { title: longTitle, status: 'ready', due });
    await page.reload();
    await chooseView(page, 'My order');
    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('call');
    await closeSheet(page);
    await expect(rows).toHaveCount(1);
    await expect(page.getByRole('button', { name: '1 filter' })).toBeVisible();
    const title = rows.first().getByText(longTitle, { exact: true });
    const longParts = [
      page.getByLabel(`Move ${longTitle}`, { exact: true }),
      rows.first().getByRole('img', { name: 'Ready' }),
      title,
      rows.first().getByText(/13:55/),
    ];
    expect(await readTaskRowLayout(page, { row: rows.first(), lines: [longParts] })).toEqual({
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      areLinesStacked: true,
      isEachPartOnOneLine: false,
    });
    expect(await countShownLines(title)).toBe(2);
    expect(await title.evaluate(text => text.scrollHeight <= text.clientHeight)).toBe(true);
  });

  test('keeps the Sort sheet with Manual and the question about the last order inside the screen', async ({
    page,
  }) => {
    const sheet = page.getByRole('dialog', { name: 'Sort' });
    const question = page.getByRole('dialog', { name: 'Use your last manual order?' });
    const laidOut = {
      isOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInside: true,
      arePartsApart: true,
    };
    await createAccount(page, 'manual-order-sheet-layout@example.com');
    const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
    const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [rent.id, milk.id]);
    await page.reload();
    await chooseView(page, 'My order');

    const sorts = await openSorts(page);
    await waitForSettledScreen(page);
    expect(await readPopupLayout(page, sheet)).toEqual(laidOut);
    expect(isBoxWithin(await readBox(sorts), await readBox(sheet))).toBe(true);
    await closeSheet(page);

    await chooseSortField(page, 'Manual', 'Title');
    await sorts.getByRole('button', { name: 'Sort field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Manual', exact: true }).click();
    await expect(question).toBeVisible();
    await waitForSettledScreen(page);
    expect(await readPopupLayout(page, question)).toEqual(laidOut);
  });
});
