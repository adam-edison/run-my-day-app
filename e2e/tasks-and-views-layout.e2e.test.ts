import { createAccount } from './_fixtures/account';
import { checkAddedItems } from './_fixtures/added-item-layout';
import { isAbove, readBox } from './_fixtures/boxes';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { checkLastManualOrder } from './_fixtures/manual-order';
import { createManualView } from './_fixtures/manual-views';
import { expectTallRows } from './_fixtures/parts-fit';
import { waitForRequestsLeft } from './_fixtures/request-limit';
import { addTask } from './_fixtures/routine-run';
import type { CreatedTask } from './_fixtures/routine-run.domain';
import { checkScreen } from './_fixtures/screen-fit';
import { checkSkippedView } from './_fixtures/skipped-view-layout';
import { readTaskViewsLayout, viewsLaidOut } from './_fixtures/task-view-layout';
import {
  chooseView,
  closeSheet,
  openFilters,
  openSorts,
  openViews,
  showDoneAndCanceled,
} from './_fixtures/task-view-tools';
import { createEmptyTaskView } from './_fixtures/task-views';
import { completeTaskThroughApi, openAddWindow, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { checkViewDeletion, checkLimitOfOpenView } from './_fixtures/view-limit-layout';
import { checkViewPlan } from './_fixtures/view-plan';

test('nothing on the Tasks page, in its views, or in their dialogs is cut off, overlaps, or lies under a bar', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const longTitle = `Call ${'the insurance company about the cracked windshield '.repeat(4)}`
    .slice(0, 200)
    .trim();
  const longView = `Errands ${'on the way home from the office '.repeat(7)}`.slice(0, 200).trim();
  const late = { date: toIsoDate(dayFromToday(-400)), time: '13:55', isOptional: false };
  const taskList = page.getByRole('list', { name: 'Tasks', exact: true });
  const viewDialog = page.getByRole('dialog', { name: 'Choose a view' });
  const viewMenu = viewDialog.getByRole('button', { name: `More for ${longView}` });

  await checkScreen(page, 'the Tasks page without tasks', async () => {
    await createAccount(page, 'tasks-layout@example.com');
    const emptyText = await readBox(page.getByText('No tasks yet.'));
    expect(emptyText.x + emptyText.width / 2).toBeCloseTo(393 / 2, 0);
  });

  let longTask: CreatedTask = { id: '', steps: [] };
  const first = await addTask(page, { title: 'Water the plants', status: 'ready' });
  await checkScreen(page, 'the list of views without a saved view', async () => {
    await page.reload();
    const views = await openViews(page);
    await expect(views.getByRole('button', { name: 'Recently Added', exact: true })).toBeVisible();
  });
  await page.keyboard.press('Escape');
  await expect(viewDialog).toBeHidden();

  await checkScreen(page, 'the Tasks page with 14 tasks in four statuses', async () => {
    const statuses = ['ready', 'started', 'canceled'] as const;
    for (let number = 1; number <= 11; number += 1) {
      const status = statuses[number % 3] ?? 'ready';
      await addTask(page, { title: `Task ${number}`, status, due: late, priority: 'high' });
    }
    const taxes = await addTask(page, { title: 'File taxes', status: 'ready', due: late });
    await completeTaskThroughApi(page, taxes.id);
    longTask = await addTask(page, { title: longTitle, status: 'ready', due: late });
    await createManualView(page, longView, [first.id, longTask.id]);
    await page.reload();
    await showDoneAndCanceled(page);
    await expect(taskList).toBeVisible();
    await expect(page.getByRole('button', { name: /^View, / })).toHaveAccessibleName(
      'View, All tasks, 14 tasks'
    );
  });

  await checkScreen(page, 'the menu of a held task', async () => {
    await taskList.getByRole('link', { name: longTitle }).click({ button: 'right' });
    await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeVisible();
    await expectTallRows(page);
  });

  await test.step('the message about the new date is above the bottom bar', async () => {
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    await page.getByRole('menuitem', { name: 'Tomorrow' }).click();
    await expect(page.getByText(/^Due Tomorrow \(/)).toBeVisible();
    await expect.poll(() => isAbove(undo, page.getByRole('tablist', { name: 'Areas' }))).toBe(true);
  });

  await checkScreen(page, 'a search that finds nothing', async () => {
    await page.getByRole('button', { name: 'Search tasks' }).click();
    await page.getByRole('textbox', { name: 'Search tasks' }).fill(longTitle.repeat(2));
    await expect(page.getByText(/No tasks match/)).toBeVisible();
  });
  await page.getByRole('button', { name: 'Close search' }).click();

  await checkScreen(page, 'Recently Added, with a task captured on the Plan page', async () => {
    await openPlan(page);
    const dialog = await openAddWindow(page);
    await dialog.getByLabel('Task title').fill('Call the dentist');
    await dialog.getByRole('button', { name: 'Add task' }).click();
    await expect(dialog.getByText('Added "Call the dentist".')).toBeVisible();
    await page.goto('/tasks');
    await chooseView(page, 'Recently Added');
    await expect(taskList.getByRole('link').first()).toHaveAccessibleName('Call the dentist');
    await expect(taskList.getByRole('link').first().getByLabel('Ready')).toBeVisible();
  });
  await checkSkippedView(page, { shortTask: first, longTask });
  await chooseView(page, 'All tasks');

  await checkScreen(page, 'the window to capture a task', async () => {
    await (await openAddWindow(page)).getByLabel('Task title').fill(longTitle);
  });

  await checkScreen(page, 'the status menu of the capture window', async () => {
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await expect(page.getByRole('menu', { name: 'Status' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the capture window with a date and a repeat', async () => {
    const form = page.getByRole('dialog', { name: 'Add a task' });
    const dialog = dueDateDialog(page);
    await form.getByRole('button', { name: 'Repeat', exact: true }).click();
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Every weekday' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(form.getByRole('button', { name: /^Repeat, / })).toBeVisible();
  });
  await page.mouse.click(200, 640);
  await expect(page.getByRole('dialog', { name: 'Add a task' })).toBeHidden();

  await checkScreen(page, 'the menu of the Tasks page', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menu', { name: 'More' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the window to save a view', async () => {
    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('Task');
    await closeSheet(page);
    await page.getByRole('button', { name: 'Save view' }).click();
    await page.getByRole('dialog', { name: 'Save view' }).getByLabel('Name').fill(longView);
  });
  await page.keyboard.press('Escape');
  await (await openFilters(page)).getByRole('button', { name: 'Clear' }).click();
  await closeSheet(page);

  await checkScreen(page, 'the list of 33 views, one with a name of 200 letters', async () => {
    const names = Array.from({ length: 28 }, (_, index) => `View ${index + 1}`);
    for (const name of names) {
      await createEmptyTaskView(page, name);
    }
    await page.reload();
    await openViews(page);
    const list = page.getByLabel('Views', { exact: true });
    const rows = list.getByRole('button').filter({ hasText: /\S/ });
    await expect(rows).toHaveCount(33);
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [viewDialog], list, rows }))
      .toEqual(viewsLaidOut);
  });

  await checkScreen(page, 'the end of the list of views', async () => {
    const last = viewDialog.getByRole('button', { name: 'View 28', exact: true });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  await checkScreen(page, 'the menu of a view', async () => {
    await viewMenu.click();
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
  });

  await checkScreen(page, 'the window to rename a view, with an error', async () => {
    const dialog = page.getByRole('dialog', { name: 'Rename view' });
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await dialog.getByLabel('Name').fill('');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Enter a name.')).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'a view in manual order', async () => {
    await chooseView(page, longView);
    await expect(page.getByLabel(`Move ${longTitle}`, { exact: true })).toBeAttached();
  });
  await checkAddedItems(page, { field: 'Task title', shortName: 'Mow the lawn' });

  await checkViewPlan(page, longView, { taskOfToday: 'Task 1', taskOfTomorrow: longTitle });

  await checkScreen(page, 'the Filter sheet with a filter', async () => {
    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('a');
  });

  await checkScreen(page, 'the Filter sheet with groups on three levels', async () => {
    const filters = page.getByLabel('Filters', { exact: true });
    const groups = filters.getByLabel('Filter group');
    await filters.getByRole('button', { name: 'Add group' }).click();
    await groups.first().getByRole('button', { name: 'Add group' }).click();
    await expect(groups).toHaveCount(2);
  });
  await page.getByRole('button', { name: 'Remove group' }).first().click();
  await page.getByRole('button', { name: 'Remove group' }).click();

  await checkScreen(page, 'the manual view with a filter', async () => {
    await closeSheet(page);
    await expect(page.getByRole('button', { name: '1 filter' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();
  });

  await waitForRequestsLeft(page, 60);
  await checkLimitOfOpenView(page, longView);

  await checkScreen(page, 'the Sort sheet with Manual', () => openSorts(page));
  await closeSheet(page);

  await checkLastManualOrder(page);

  await waitForRequestsLeft(page, 60);
  await checkViewDeletion(page, longView, [longView, `B ${longView}`.slice(0, 200)]);
});
