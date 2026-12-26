import { createAccount, fillSignIn } from './_fixtures/account';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { hasNoOverlaps, isInsideScreen, readBox } from './_fixtures/boxes';
import { expectBarUsableUnderLastRow } from './_fixtures/bottom-bar';
import { readPageLook } from './_fixtures/look';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

const twoLineName = 'Morning routine before the early train to the office';

test.describe('the look of the Routines page', () => {
  test('adds routines from the + window, which keeps what was typed for each kind', async ({
    page,
  }, testInfo) => {
    const kinds = page.getByRole('tablist', { name: 'What to add' });
    const add = page.getByRole('button', { name: 'Add', exact: true });
    const routineWindow = page.getByRole('dialog', { name: 'Add a routine' });
    const taskWindow = page.getByRole('dialog', { name: 'Add a task' });
    const name = routineWindow.getByLabel('Routine name');
    const list = page.getByRole('list', { name: 'Routines' });
    await createAccount(page, 'routines-look-add@example.com');
    await page.goto('/routines');
    await expect(page.getByText('No routines yet.')).toBeVisible();

    await page.getByRole('button', { name: 'Add a routine' }).click();
    await expect(name).toBeFocused();
    await expect(kinds.getByRole('tab', { name: 'Routine' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await page.keyboard.press('Escape');
    await add.click();
    await expect(kinds.getByRole('tab', { name: 'Task' })).toHaveAttribute('aria-selected', 'true');

    await kinds.getByRole('tab', { name: 'Routine' }).click();
    await expect(routineWindow.getByRole('button', { name: 'Add routine' })).toBeDisabled();
    await expect(
      routineWindow.getByRole('button', { name: 'Add and open the editor' })
    ).toBeDisabled();
    await name.fill('Evening walk');
    await savePullRequestScreenshot(page, testInfo, '02-add-a-routine');
    expect(await isInsideScreen(page, routineWindow)).toBe(true);
    await kinds.getByRole('tab', { name: 'Task' }).click();
    await taskWindow.getByLabel('Task title').fill('Water plants');
    await kinds.getByRole('tab', { name: 'Routine' }).click();
    await expect(name).toHaveValue('Evening walk');
    await page.mouse.click(200, 620);
    await expect(routineWindow).toBeHidden();
    await add.click();
    await kinds.getByRole('tab', { name: 'Routine' }).click();
    await expect(name).toHaveValue('Evening walk');
    await name.press('Enter');

    await expect(routineWindow).toBeHidden();
    await expect(list.getByRole('link')).toHaveText(['Evening walk']);
  });

  test('keeps a typed routine name through an expired session and a new sign-in', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routines-look-expiry@example.com',
      password: 'a-long-test-password',
    };
    const kinds = page.getByRole('tablist', { name: 'What to add' });
    const name = page.getByRole('dialog', { name: 'Add a routine' }).getByLabel('Routine name');
    await createAccount(page, account.email);
    await page.goto('/routines');
    await page.getByRole('button', { name: 'Add a routine' }).click();
    await name.fill('Weekly review');
    await context.clearCookies();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL('/routines');
    if (!(await name.isVisible())) {
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      await kinds.getByRole('tab', { name: 'Routine' }).click();
    }

    await expect(name).toHaveValue('Weekly review');
  });

  test('shows 14 routines with stripes, keeps the top bar in place, and has no search or view buttons', async ({
    page,
  }, testInfo) => {
    const rows = page.getByRole('list', { name: 'Routines' }).getByRole('listitem');
    const plan = page.getByRole('tablist', { name: 'Plan pages' });
    await createAccount(page, 'routines-look-list@example.com');
    const read = await addTaskThroughApi(page, 'Read', 86_340);
    await addRoutineThroughApi(page, twoLineName, [{ taskId: read }]);
    for (let index = 2; index <= 14; index += 1) {
      await addRoutineThroughApi(page, `Routine ${index}`, index === 2 ? [] : [{ taskId: read }]);
    }
    await page.goto('/routines');
    await expect(rows).toHaveCount(14);
    await savePullRequestScreenshot(page, testInfo, '01-routines');

    await expect(rows.nth(1)).toHaveCSS('background-color', 'rgb(249, 244, 233)');
    await expect(rows.nth(3)).toHaveCSS('background-color', 'rgb(249, 244, 233)');
    await expect(rows.nth(2)).not.toHaveCSS('background-color', 'rgb(249, 244, 233)');
    await expect(page.getByRole('button', { name: /search|view|more/i })).toHaveCount(0);
    const look = await readPageLook(page);
    expect(look.isPageInsideScreenWidth).toBe(true);
    expect(look.textsOutside).toEqual([]);

    const top = await readBox(plan);
    await expectBarUsableUnderLastRow(page, rows.last());
    expect(await readBox(plan)).toEqual(top);
  });

  test('archives a routine from its editor, takes it off the list, and restores it by its address', async ({
    page,
  }) => {
    const list = page.getByRole('list', { name: 'Routines' });
    const start = page.getByRole('button', { name: 'Start', exact: true });
    const restore = page.getByRole('button', { name: 'Restore', exact: true });
    const addRow = page.getByRole('button', { name: 'Add a task or routine' });
    await createAccount(page, 'routines-look-archive@example.com');
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    const evening = await addRoutineThroughApi(page, 'Evening', [{ taskId: shower }]);
    await addRoutineThroughApi(page, 'Morning', [{ taskId: shower }]);
    await page.goto(`/routines/${evening}`);

    await chooseInEditorMenu(page, 'Archive routine');
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(restore).toBeVisible();
    await page.goto('/routines');
    await expect(list.getByRole('link')).toHaveText([/Morning/]);

    await page.goto(`/routines/${evening}`);
    await expect(restore).toBeVisible();
    await expect(start).toHaveCount(0);
    await expect(addRow).toHaveCount(0);
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await restore.click();

    await expect(start).toBeVisible();
    await expect(addRow).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeEditable();
  });

  test('keeps a two-line name apart from its length and its start button in the dark theme', async ({
    page,
  }, testInfo) => {
    const row = page.getByRole('list', { name: 'Routines' }).getByRole('listitem').first();
    await page.emulateMedia({ colorScheme: 'dark' });
    await createAccount(page, 'routines-look-dark@example.com');
    const read = await addTaskThroughApi(page, 'Read', 86_340);
    await addRoutineThroughApi(page, twoLineName, [{ taskId: read }]);
    await addRoutineThroughApi(page, 'Evening walk', []);
    await page.goto('/routines');
    await expect(row.getByText('23 h 59 min')).toBeVisible();

    const boxes = await Promise.all([
      readBox(row.getByText(twoLineName)),
      readBox(row.getByText('23 h 59 min')),
      readBox(row.getByRole('button')),
    ]);
    expect(hasNoOverlaps(boxes)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '09-routines-dark');
  });
});
