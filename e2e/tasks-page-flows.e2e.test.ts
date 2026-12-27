import { createAccount } from './_fixtures/account';
import { addTask, archiveTask, saveTask } from './_fixtures/routine-run';
import { openViews } from './_fixtures/task-view-tools';
import { openAddWindow, readTaskTitlesThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the Tasks page by touch', () => {
  test.use({ hasTouch: true });

  test('adds two tasks with the same title, closes the drawer and the menu with a tap outside, opens a task that browser back and forward leave and open again, and keeps the date from its right-click menu after a visit to the task, an Undo, a Redo, and a reload', async ({
    page,
  }) => {
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    const addWindow = page.getByRole('dialog', { name: 'Capture a task' });
    const menu = page.getByRole('menu', { name: 'More' });
    const editorTitle = page.getByLabel('Title', { exact: true });
    await createAccount(page, 'tasks-touch@example.com');

    await page.getByRole('button', { name: 'Add a task' }).tap();
    await addWindow.getByLabel('Task title').fill('Buy milk');
    await addWindow.getByRole('button', { name: 'Add task' }).tap();
    await expect(addWindow).toBeHidden();
    await expect(rows).toHaveText(['Buy milk']);

    await page.getByRole('button', { name: 'Quick capture a task' }).tap();
    await addWindow.getByLabel('Task title').fill('Buy milk');
    await addWindow.getByRole('button', { name: 'Add task' }).tap();
    await expect(rows).toHaveText(['Buy milk', 'Buy milk']);

    const drawer = await openViews(page);
    await page.touchscreen.tap(370, 400);
    await expect(drawer).toBeHidden();

    await page.getByRole('button', { name: 'More', exact: true }).tap();
    await expect(menu).toBeVisible();
    await page.touchscreen.tap(100, 500);
    await expect(menu).toBeHidden();
    await expect(rows).toHaveCount(2);

    await rows.last().tap();
    await expect(editorTitle).toHaveValue('Buy milk');
    const editorAddress = page.url();
    await page.goBack();
    await expect(rows).toHaveText(['Buy milk', 'Buy milk']);
    await page.goForward();
    await expect(editorTitle).toHaveValue('Buy milk');
    expect(page.url()).toBe(editorAddress);

    await page.goBack();
    const taskMenu = page.getByRole('dialog', { name: 'Buy milk' });
    await rows.last().click({ button: 'right' });
    await expect(taskMenu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(taskMenu).toBeHidden();
    await rows.last().click({ button: 'right' });
    await taskMenu.getByRole('menuitem', { name: 'Tomorrow' }).click();
    await expect(page.getByText(/^Due Tomorrow \(/)).toBeVisible();
    await rows.last().tap();
    await expect(editorTitle).toHaveValue('Buy milk');
    await page.goBack();
    await page.getByRole('button', { name: 'Undo', exact: true }).tap();
    await expect(rows).toHaveText(['Buy milk', 'Buy milk']);
    await page.getByRole('button', { name: 'Redo', exact: true }).tap();
    await expect(rows).toHaveText(['Buy milk', 'Buy milkTomorrow']);
    await page.reload();
    await expect(rows).toHaveText(['Buy milk', 'Buy milkTomorrow']);
  });
});

test.describe('the Tasks page with changes from elsewhere', () => {
  test('shows a task renamed, given a date, and archived on another device when the app shows again', async ({
    page,
  }) => {
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    await createAccount(page, 'tasks-elsewhere@example.com');
    const plants = await addTask(page, { title: 'Water plants', status: 'ready' });
    const books = await addTask(page, { title: 'Return library books', status: 'ready' });
    await page.reload();
    await expect(rows).toHaveText(['Water plants', 'Return library books']);

    await saveTask(page, plants, {
      title: 'Water the balcony plants',
      status: 'ready',
      due: { date: '2099-12-18', time: null, isOptional: false },
    });
    await archiveTask(page, books);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(rows).toHaveCount(1);
    await expect(rows).toHaveAccessibleName('Water the balcony plants, Dec 18 2099');
    await expect(page.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeVisible();
  });

  test('adds a task with no connection, shows it in the list, and sends it once the app is back online', async ({
    page,
    context,
  }) => {
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    await createAccount(page, 'tasks-offline@example.com');
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await context.setOffline(true);
    await expect(page.getByText('Offline')).toBeVisible();
    const addWindow = await openAddWindow(page);
    await addWindow.getByLabel('Task title').fill('Buy milk');
    await page.keyboard.press('Enter');

    await expect(addWindow).toBeHidden();
    await expect(rows).toHaveText(['Buy milk']);

    await context.setOffline(false);

    await expect.poll(() => readTaskTitlesThroughApi(page)).toEqual(['Buy milk']);
  });
});
