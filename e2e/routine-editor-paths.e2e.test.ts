import { createAccount } from './_fixtures/account';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { isInsideScreen, readBox } from './_fixtures/boxes';
import {
  addRoutineThroughApi,
  addTaskThroughApi,
  addThroughPicker,
  openAddPicker,
} from './_fixtures/routines';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the ways out of the routine editor', () => {
  test('names the screen that the back arrow opens', async ({ page }) => {
    const name = page.getByRole('textbox', { name: 'Name' });
    await createAccount(page, 'routine-look-back@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await expect(page.getByRole('button', { name: 'Back to routines' })).toBeVisible();

    await page.getByRole('link', { name: /^Cleaning routine, Included/ }).click();
    await expect(name).toHaveValue('Cleaning routine');
    await expect(page.getByRole('button', { name: 'Back to Morning routine' })).toBeVisible();
    await page.getByRole('link', { name: /^Wipe counter/ }).click();
    await page.getByRole('button', { name: 'Back to Cleaning routine' }).click();
    await page.getByRole('button', { name: 'Back to Morning routine' }).click();

    await expect(name).toHaveValue('Morning routine');
  });

  test('shows the reason for a refused save under the name, and scrolls to it from the red status', async ({
    page,
  }, testInfo) => {
    const refusal = page.getByText('An included routine cannot include another routine');
    const status = page.getByRole('button', { name: /^Not saved/ });
    await createAccount(page, 'routine-look-refusal@example.com');
    const stretch = await addTaskThroughApi(page, 'Stretch', 60);
    const inner = await addRoutineThroughApi(page, 'Inner routine', []);
    await addRoutineThroughApi(page, 'Outer routine', [{ routineId: inner }]);
    const morning = await addRoutineThroughApi(
      page,
      'Morning routine',
      Array.from({ length: 20 }, () => ({ taskId: stretch }))
    );
    await page.goto(`/routines/${morning}`);
    await openAddPicker(page);
    await page.getByRole('option', { name: 'Add Outer routine' }).click();
    await expect(refusal).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);
    await expect(refusal).not.toBeInViewport();
    await status.click();
    await expect(refusal).toBeInViewport({ ratio: 1 });
    await savePullRequestScreenshot(page, testInfo, '08-refused-save');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();

    await expect(refusal).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('opens an entry from the outline, which moves each level further to the right', async ({
    page,
  }, testInfo) => {
    const outline = page.getByRole('dialog', { name: 'Outline' });
    await createAccount(page, 'routine-look-outline@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    await page.goto(`/routines/${morning}`);

    await chooseInEditorMenu(page, 'Outline');
    const lefts = [];
    for (const text of ['Morning routine', 'Cleaning routine', 'Wipe counter', 'Wipe counter 1']) {
      const line = outline.getByText(text, { exact: true });
      await expect(line).toBeVisible();
      lefts.push((await readBox(line)).x);
    }
    await savePullRequestScreenshot(page, testInfo, '06-outline');
    expect(lefts).toEqual([...lefts].sort((first, second) => first - second));
    expect(new Set(lefts).size).toBe(4);
    expect(await isInsideScreen(page, outline)).toBe(true);
    await outline.getByRole('button', { name: 'Wipe counter, Task' }).click();

    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Wipe counter');
  });

  test('starts with the change just made, shows the run in the list and the editor, and dates the last run', async ({
    page,
    context,
  }, testInfo) => {
    const rows = page.getByRole('list', { name: 'Routines' }).getByRole('listitem');
    const start = page.getByRole('button', { name: 'Start', exact: true });
    const current = page.getByRole('region', { name: 'Current step' });
    const minimize = page.getByRole('button', { name: 'Minimize routine' });
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'routine-look-run@example.com');
    const wake = await addTaskThroughApi(page, 'Wake up', 300);
    await addRoutineThroughApi(page, 'Evening routine', [{ taskId: wake }]);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ taskId: wake }]);
    await page.goto(`/routines/${morning}`);
    await addThroughPicker(page, 'Stretch');
    await start.click();

    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await minimize.click();
    await expect(page.getByLabel('Last run, today')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open', exact: true })).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '07-running');
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(rows.filter({ hasText: 'Morning routine' })).toContainText('Running');
    await page.getByRole('button', { name: 'Open the run of Morning routine' }).click();
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await minimize.click();
    await expect(rows.filter({ hasText: 'Morning routine' })).toContainText('Paused');
    await page.getByRole('button', { name: 'Resume Morning routine' }).click();
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Stop Morning routine?' })
      .getByRole('button', { name: 'Stop' })
      .click();
    await expect(page.getByRole('heading', { name: 'Morning routine stopped' })).toBeVisible();

    await page.goto(`/routines/${morning}`);
    await expect(page.getByLabel('Last run, today')).toBeVisible();
    await page.clock.setSystemTime(new Date('2026-12-17T12:00:00.000Z'));
    await page.reload();
    await expect(page.getByLabel('Last run, yesterday')).toBeVisible();

    await page.goto('/routines');
    await expect(rows).toHaveCount(2);
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Start Evening routine' }).click();
    await minimize.click();
    await page.getByRole('link', { name: /^Evening routine/ }).click();
    await expect(page.getByLabel('Last run, today')).toBeVisible();
    await context.setOffline(false);
  });
});
