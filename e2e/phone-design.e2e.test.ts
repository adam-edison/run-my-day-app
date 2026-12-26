import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen, isPageInsideScreenWidth, readBox } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { keptRunControls, readRunBarLayout, runBarLaidOut } from './_fixtures/kept-run';
import { bottomEdge } from './_fixtures/layout';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { chooseView, closeSheet, openFilters, openViews } from './_fixtures/task-view-tools';
import { createTaskView } from './_fixtures/task-views';
import { openAddWindow } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { darkBackground, readPageBackground } from './_fixtures/theme';

test.use({ colorScheme: 'light' });

test.describe('the phone design from the Tasks page to every other page', () => {
  test('changes the view, adds tasks to it with the + button, filters, and runs a routine above the bottom bar', async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    const past = dayFromToday(-3);
    const late = { date: toIsoDate(past), time: null, isOptional: false };
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    const { minimize, tasksTab, bottomBar, runBar } = keptRunControls(page);
    await createAccount(page, 'phone-design@example.com');
    const emptyText = await readBox(page.getByText('No tasks yet.'));
    expect(emptyText.x + emptyText.width / 2).toBeCloseTo(393 / 2, 0);
    await savePullRequestScreenshot(page, testInfo, '01-no-tasks');

    await addTask(page, { title: 'Water plants', due: late, status: 'ready' });
    await addTask(page, {
      title: 'Call the insurance company about the cracked windshield',
      due: { date: '2099-12-18', time: '13:55', isOptional: false },
      status: 'started',
    });
    const shower = await addTask(page, { title: 'Shower', status: 'ready' });
    for (let number = 4; number <= 14; number += 1) {
      await addTask(page, { title: `Errand ${number}` });
    }
    await addRoutine(page, 'Morning routine', [shower]);
    await createTaskView(page, 'Due by tomorrow', {
      type: 'group',
      match: 'all',
      conditions: [
        {
          type: 'condition',
          property: 'due',
          operator: 'isOnOrBefore',
          value: { daysFromToday: 1 },
        },
      ],
    });
    await page.reload();
    await expect(rows).toHaveCount(14);
    await savePullRequestScreenshot(page, testInfo, '02-tasks');

    await openViews(page);
    await savePullRequestScreenshot(page, testInfo, '03-views');
    await page.keyboard.press('Escape');
    await chooseView(page, 'Due by tomorrow');
    await expect(page.getByRole('button', { name: 'View, Due by tomorrow, 1 task' })).toBeVisible();

    const addWindow = await openAddWindow(page);
    await addWindow.getByLabel('Task title').fill('Buy stamps');
    await savePullRequestScreenshot(page, testInfo, '04-add-window');
    await page.keyboard.press('Enter');
    await expect(addWindow).toBeHidden();
    await expect(rows).toHaveText([/^Water plants/, /^Buy stamps/]);
    await expect(rows.nth(0)).toHaveAccessibleName(
      `Water plants, ${toShortWeekdayName(past)}, overdue`
    );
    await expect(rows.nth(1)).toHaveAccessibleName('Buy stamps, Today');
    await savePullRequestScreenshot(page, testInfo, '05-view-with-the-new-task');

    await openAddWindow(page);
    await addWindow.getByLabel('Task title').fill('Call the bank');
    await page.mouse.click(200, 600);
    await expect(addWindow).toBeHidden();
    await openAddWindow(page);
    await expect(addWindow.getByLabel('Task title')).toHaveValue('Call the bank');
    await addWindow.getByRole('button', { name: 'Add and open the editor' }).click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Call the bank');
    await savePullRequestScreenshot(page, testInfo, '06-editor');
    await page.getByRole('button', { name: 'Back to tasks', exact: true }).click();

    await chooseView(page, 'All tasks');
    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('call');
    await savePullRequestScreenshot(page, testInfo, '07-filter');
    await closeSheet(page);
    await expect(rows).toHaveText([/^Call the insurance company/, /^Call the bank/]);
    await savePullRequestScreenshot(page, testInfo, '08-filtered-tasks');
    await page.getByRole('button', { name: '1 filter' }).click();
    await filters.getByRole('button', { name: 'Clear' }).click();
    await closeSheet(page);

    await startRoutine(page, 'Morning routine');
    await minimize.click();
    await tasksTab.click();
    await expect(runBar).toContainText('Shower');
    await expect.poll(() => readRunBarLayout(page, bottomBar)).toEqual(runBarLaidOut);
    const runBarBox = await readBox(runBar);
    expect(runBarBox.y + runBarBox.height).toBeCloseTo((await readBox(bottomBar)).y, 0);
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);
    await expect.poll(() => bottomEdge(rows.last())).toBeLessThanOrEqual(runBarBox.y);
    await savePullRequestScreenshot(page, testInfo, '09-running-routine');
  });

  test('turns every page dark with no part outside the screen, and follows the device again', async ({
    page,
  }, testInfo) => {
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'phone-design-dark@example.com');
    const plants = await addTask(page, { title: 'Water plants' });
    await addRoutine(page, 'Morning routine', [plants]);
    await chooseFromAccountMenu(page, 'Settings');
    const theme = page.getByRole('group', { name: 'Theme' });
    await theme.getByRole('button', { name: 'Dark' }).click();
    await savePullRequestScreenshot(page, testInfo, '10-settings-dark');
    for (const [path, name, content] of [
      ['/tasks', '11-tasks-dark', 'Water plants'],
      ['/routines', '12-routines-dark', 'Morning routine'],
      ['/history', '13-history-dark', 'Water plants'],
      ['/library', '14-library-dark', 'No tracks yet. Add a music folder and scan it.'],
    ] as const) {
      await page.goto(path);
      await expect(areas).toBeVisible();
      await expect(page.getByText(content, { exact: true }).first()).toBeVisible();
      await savePullRequestScreenshot(page, testInfo, name);
      expect(await readPageBackground(page)).toBe(darkBackground);
      expect(await isPageInsideScreenWidth(page)).toBe(true);
    }

    await chooseFromAccountMenu(page, 'Settings');
    await theme.getByRole('button', { name: 'System' }).click();
    await expect.poll(() => readPageBackground(page)).toBe('rgb(251, 247, 239)');
  });

  test('loads the tasks after a failed load with Try again, and keeps the menu and a filter three groups deep inside the screen', async ({
    page,
  }, testInfo) => {
    const filters = page.getByLabel('Filters', { exact: true });
    const menu = page.getByRole('menu', { name: 'More' });
    const deviceCopy = '**/rpc/deviceSync/readCopy';
    await page.route(deviceCopy, route => route.fulfill({ status: 503, body: '' }));
    await createAccount(page, 'phone-design-edges@example.com');
    await addTask(page, { title: 'Water plants' });

    await expect(page.getByText('Your tasks could not be loaded.')).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '15-failed-load');
    await page.unroute(deviceCopy);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('link', { name: 'Water plants' })).toBeVisible();

    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(menu.getByRole('menuitem', { name: 'Filter' })).toBeFocused();
    expect(await isInsideScreen(page, menu)).toBe(true);
    expect(await isEachInside(menu.getByText(/./), menu)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '16-menu');
    await menu.getByRole('menuitem', { name: 'Filter' }).click();
    await filters.getByRole('button', { name: 'Add group' }).click();
    await filters
      .getByLabel('Filter group')
      .first()
      .getByRole('button', { name: 'Add group' })
      .click();
    await expect(filters.getByLabel('Filter group')).toHaveCount(2);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(await isEachInside(filters.getByRole('button'), filters)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '17-three-filter-levels');
  });
});
