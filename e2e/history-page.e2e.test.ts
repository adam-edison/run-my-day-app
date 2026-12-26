import { moveTaskEventsBack } from '../apps/server/tests/_fixtures/activity-log/earlier-events';
import { createAccount } from './_fixtures/account';
import { hasNoOverlaps, isPageInsideScreenWidth, readBox } from './_fixtures/boxes';
import { dayFromUserToday, toWeekdayAndDayLabel } from './_fixtures/dates';
import { readHistoryRows, readTopDay, scrollList } from './_fixtures/history-layout';
import { bottomEdge } from './_fixtures/layout';
import { readMenuLayout } from './_fixtures/menu-layout';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { countWholeRows } from './_fixtures/task-list-rows';
import { expect, test } from './_fixtures/test-with-server';

const card = { light: 'rgb(255, 253, 248)', dark: 'rgb(51, 51, 51)' };
const stripe = { light: 'rgb(249, 244, 233)', dark: 'rgb(67, 67, 67)' };
const inks = {
  light: ['rgb(116, 103, 79)', 'rgb(42, 33, 22)'],
  dark: ['rgb(176, 176, 174)', 'rgb(216, 216, 214)'],
};
const twelve = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));

test.describe('History page', () => {
  test('shows at least 8 striped rows at once, keeps the header of the day at the top while its rows scroll, and returns to the top after a filter changes', async ({
    page,
    testPostgres,
  }, testInfo) => {
    const list = page.getByRole('list', { name: 'History' });
    const rows = list.getByRole('listitem');
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const range = page.getByRole('button', { name: /^Date range, / });
    const kinds = page.getByRole('group', { name: 'Show' });
    const menu = page.getByRole('menu', { name: 'Date range' });
    const [today, yesterday, longAgo] = [0, -1, -400]
      .map(dayFromUserToday)
      .map(toWeekdayAndDayLabel);
    await createAccount(page, 'history-page@example.com');
    await page.goto('/history');
    await expect(page.getByText('Nothing has happened yet.')).toBeVisible();

    await addTask(page, { title: 'Long ago' });
    for (const number of twelve) {
      await addTask(page, { title: `Yesterday ${number}` });
    }
    for (const number of twelve) {
      await addTask(page, { title: `Today ${number}` });
    }
    const { settings } = testPostgres;
    await moveTaskEventsBack(settings, { titleStart: 'Long ago', days: 400 });
    await moveTaskEventsBack(settings, { titleStart: 'Yesterday ', days: 1 });
    await page.reload();
    await expect(rows.first()).toContainText('Today 12');

    expect(await countWholeRows(list, areas)).toBeGreaterThanOrEqual(8);
    const light = await readHistoryRows(list);
    expect(light).toMatchObject({
      heights: [50],
      textColors: inks.light,
      areTextsApart: true,
      areTextsInsideRows: true,
    });
    expect(light.colors.slice(0, 4)).toEqual([card.light, stripe.light, card.light, stripe.light]);
    expect(await readTopDay(list)).toBe(`Today, ${today}`);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '01-history-light');

    const rangeBox = await readBox(range);
    const kindsBox = await readBox(kinds);
    await scrollList(list, 280);
    expect(await readTopDay(list)).toBe(`Today, ${today}`);
    await savePullRequestScreenshot(page, testInfo, '02-history-scrolled');
    await scrollList(list, 31 + 12 * 50 + 20);
    await expect.poll(() => readTopDay(list)).toBe(`Yesterday, ${yesterday}`);
    await scrollList(list, 100_000);
    await expect(rows.last()).toContainText('Yesterday 01');
    await expect.poll(() => bottomEdge(rows.last())).toBeLessThanOrEqual((await readBox(areas)).y);
    expect([await readBox(range), await readBox(kinds)]).toEqual([rangeBox, kindsBox]);

    await range.click();
    await expect(menu.getByRole('menuitem')).toHaveCount(4);
    await expect
      .poll(() => readMenuLayout(page, 'Date range'))
      .toEqual({ isMenuOnScreen: true, areItemsInsideMenu: true, isFocusedItemInsideMenu: true });
    await expect(menu.getByRole('menuitem', { name: 'Last 7 days' })).toBeFocused();
    await savePullRequestScreenshot(page, testInfo, '03-history-date-range');
    await page.mouse.click(200, 500);
    await expect(menu).toBeHidden();
    await expect(range).toBeFocused();

    await kinds.getByRole('button', { name: 'Metrics', exact: true }).click();
    await expect(page.getByText('Nothing matches the search and filters.')).toBeVisible();
    await kinds.getByRole('button', { name: 'Tasks', exact: true }).click();
    await expect(rows.first()).toContainText('Today 12');
    await expect(rows.first()).toBeInViewport({ ratio: 1 });

    await range.click();
    await menu.getByRole('menuitem', { name: 'Today' }).click();
    await expect(range).toHaveAccessibleName('Date range, Today');
    await expect(rows).toHaveCount(12);
    await savePullRequestScreenshot(page, testInfo, '04-history-of-today');
    await scrollList(list, 100_000);
    await range.click();
    await menu.getByRole('menuitem', { name: 'All time' }).click();
    await expect(rows.first()).toBeInViewport({ ratio: 1 });
    await scrollList(list, 100_000);
    await expect(rows.last()).toContainText('Long ago');
    await expect(list.getByRole('heading', { name: longAgo ?? '', exact: true })).toBeVisible();

    await page.emulateMedia({ colorScheme: 'dark' });
    await scrollList(list, 0);
    await expect
      .poll(async () => (await readHistoryRows(list)).colors.slice(0, 2))
      .toEqual([card.dark, stripe.dark]);
    expect((await readHistoryRows(list)).textColors).toEqual(inks.dark);
    await savePullRequestScreenshot(page, testInfo, '05-history-dark');
  });

  test('gives each filter, the date range, and the search button at least 44 pixels to press, with none overlapping', async ({
    page,
  }) => {
    await createAccount(page, 'history-press-size@example.com');
    await addTask(page, { title: 'Pay rent' });
    await page.goto('/history');
    const range = page.getByRole('button', { name: /^Date range, / });
    const search = page.getByRole('button', { name: 'Search history' });
    const kinds = page.getByRole('group', { name: 'Show' }).getByRole('button');
    await expect(kinds).toHaveCount(5);

    const controls = [range, search, ...(await kinds.all())];
    const boxes = await Promise.all(controls.map(control => readBox(control)));

    expect(boxes.every(box => box.height >= 44)).toBe(true);
    expect(hasNoOverlaps(boxes)).toBe(true);
    await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
  });
});
