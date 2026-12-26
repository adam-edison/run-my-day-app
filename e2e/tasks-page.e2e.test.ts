import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { holdNextRequest } from './_fixtures/held-request';
import { bottomEdge } from './_fixtures/layout';
import { addTask, markFirstStepDone } from './_fixtures/routine-run';
import { countShownLines, countWholeRows, readTaskListRows } from './_fixtures/task-list-rows';
import {
  chooseView,
  closeSheet,
  openFilters,
  openSorts,
  showDoneAndCanceled,
} from './_fixtures/task-view-tools';
import { createTaskView } from './_fixtures/task-views';
import { completeTaskThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the Tasks page', () => {
  test('shows at least 9 whole rows of one height with stripes, marks only the late task overdue, opens a task from its status icon, and keeps the bars in place while the list scrolls', async ({
    page,
  }) => {
    const past = dayFromToday(-3);
    const pastDue = { date: toIsoDate(past), time: null, isOptional: false };
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    const rows = list.getByRole('link');
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const planPages = page.getByRole('tablist', { name: 'Plan pages' });
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const step = { estimateSeconds: 60 };
    const steps = ['Wash', 'Dry', 'Fold', 'Iron'].map(title => ({ ...step, title }));
    await createAccount(page, 'tasks-page-rows@example.com');
    await addTask(page, { title: 'Pay rent', due: pastDue, status: 'ready' });
    const laundry = await addTask(page, { title: 'Do laundry', steps, status: 'started' });
    await markFirstStepDone(page, laundry);
    const taxes = await addTask(page, { title: 'File taxes', due: pastDue, status: 'ready' });
    await completeTaskThroughApi(page, taxes.id);
    await addTask(page, { title: 'Buy a tent', due: pastDue, status: 'canceled' });
    await addTask(page, {
      title: longTitle,
      due: { date: '2099-12-18', time: '13:55', isOptional: false },
    });
    for (let number = 6; number <= 14; number += 1) {
      await addTask(page, { title: `Task ${number}` });
    }
    await page.reload();
    await showDoneAndCanceled(page);

    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 14 tasks');
    await expect(rows).toHaveCount(14);
    expect(await countWholeRows(list, areas)).toBeGreaterThanOrEqual(9);
    const card = 'rgb(255, 253, 248)';
    const stripe = 'rgb(249, 244, 233)';
    expect(await readTaskListRows(list)).toEqual({
      heights: [50],
      colors: Array.from({ length: 7 }, () => [card, stripe]).flat(),
      areTextsApart: true,
      areTextsInsideRows: true,
    });
    expect(await countShownLines(list.getByText(longTitle, { exact: true }))).toBe(2);

    const shortDay = toShortWeekdayName(past);
    await expect(rows.nth(0)).toHaveAccessibleName(`Pay rent, ${shortDay}, overdue`);
    await expect(rows.nth(1)).toHaveAccessibleName('Do laundry');
    await expect(rows.nth(2)).toHaveAccessibleName(`File taxes, ${shortDay}`);
    await expect(rows.nth(3)).toHaveAccessibleName(`Buy a tent, ${shortDay}`);
    await expect(rows.nth(4)).toHaveAccessibleName(`${longTitle}, Dec 18 2099 13:55`);
    await expect(rows.nth(0).getByText(shortDay)).toHaveCSS('color', 'rgb(168, 50, 31)');
    await expect(rows.nth(2).getByText(shortDay)).toHaveCSS('color', 'rgb(116, 103, 79)');
    await expect(rows.nth(3).getByText(shortDay)).toHaveCSS('color', 'rgb(116, 103, 79)');

    const bars = [planPages, viewTitle, areas];
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();
    const places = await Promise.all(bars.map(bar => bar.boundingBox()));
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);
    const barTop = places[2]?.y ?? 0;
    await expect.poll(() => bottomEdge(rows.last())).toBeLessThanOrEqual(barTop);
    expect(await Promise.all(bars.map(bar => bar.boundingBox()))).toEqual(places);
    await page.mouse.wheel(0, -5000);
    await expect(rows.first()).toBeInViewport({ ratio: 1 });
    expect(await Promise.all(bars.map(bar => bar.boundingBox()))).toEqual(places);

    await rows.nth(0).getByRole('img', { name: 'Ready' }).click();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
  });

  test('counts the filters and sorts under the view name, hides the Done and Canceled switch while a filter is set, and says when nothing matches', async ({
    page,
  }) => {
    const filters = page.getByLabel('Filters', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    const showSwitch = page.getByRole('menuitemcheckbox', { name: 'Show Done and Canceled tasks' });
    await createAccount(page, 'tasks-page-query@example.com');
    await addTask(page, { title: 'Reply to boss' });
    await addTask(page, { title: 'Pay rent' });
    await page.reload();

    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('reply');
    await closeSheet(page);
    await expect(rows).toHaveText([/^Reply to boss/]);
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Filter, 1 filter' })).toBeFocused();
    await expect(showSwitch).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: '1 filter' }).click();
    await filters.getByLabel('Value').fill('nothing like this');
    await closeSheet(page);
    await expect(page.getByText('No tasks match.')).toBeVisible();

    await page.getByRole('button', { name: '1 filter' }).click();
    await filters.getByRole('button', { name: 'Clear' }).click();
    await closeSheet(page);
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(showSwitch).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Escape');

    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await closeSheet(page);
    await expect(page.getByRole('button', { name: '1 sort' })).toBeVisible();
  });

  test('puts the first filter of a saved view back with Reset, and keeps the name of a new view that is closed with a press outside', async ({
    page,
  }) => {
    const filters = page.getByLabel('Filters', { exact: true });
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    const dialog = page.getByRole('dialog', { name: 'Save view' });
    await createAccount(page, 'tasks-page-reset@example.com');
    await addTask(page, { title: 'Reply to boss' });
    await addTask(page, { title: 'Pay rent' });
    await createTaskView(page, 'Replies', {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'reply' }],
    });
    await page.reload();

    await chooseView(page, 'Replies');
    await page.getByRole('button', { name: '1 filter' }).click();
    await filters.getByLabel('Value').fill('pay');
    await closeSheet(page);
    await expect(rows).toHaveText([/^Pay rent/]);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(rows).toHaveText([/^Reply to boss/]);

    await chooseView(page, 'All tasks');
    await openSorts(page);
    await page.getByRole('button', { name: 'Add sort' }).click();
    await closeSheet(page);
    await page.getByRole('button', { name: 'Save view' }).click();
    await dialog.getByLabel('Name').fill('By name');
    await page.mouse.click(200, 640);
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Save view' }).click();
    await expect(dialog.getByLabel('Name')).toHaveValue('By name');

    const release = await holdNextRequest(page, '**/rpc/taskViews/create');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await page.mouse.click(200, 640);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await release();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'View, By name, 2 tasks' })).toBeVisible();
  });
});
