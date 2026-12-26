import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('routine after task changes', () => {
  test('keeps a task archived from the task editor opened from the routine, shows it as Archived, and keeps it after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const vitamins = entries.getByRole('listitem').filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-archive-task@example.com', ['Shower', 'Vitamins']);
    const routineUrl = page.url();

    await vitamins.getByRole('link').click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Vitamins');
    await chooseInEditorMenu(page, 'Archive task');
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await page.getByRole('button', { name: 'Back to Morning routine' }).click();

    await expect(page).toHaveURL(routineUrl);
    const editor = page.getByRole('form', { name: 'Edit routine' });
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
    await expect(vitamins.getByRole('link', { name: 'Vitamins, Archived, 5 min' })).toBeVisible();
    await expect(editor.getByText('10 min', { exact: true })).toBeVisible();

    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
    await expect(vitamins.getByRole('link', { name: 'Vitamins, Archived, 5 min' })).toBeVisible();
  });

  test('shows a task archived in another device as Archived when the routine page shows again', async ({
    page,
    openOtherDevice,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const vitamins = entries.getByRole('listitem').filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-archive-other-tab@example.com', [
      'Shower',
      'Vitamins',
    ]);
    const otherDevice = await openOtherDevice();

    await otherDevice.goto('/tasks');
    await otherDevice.getByRole('link', { name: /^Vitamins/ }).click();
    await expect(otherDevice.getByLabel('Title', { exact: true })).toHaveValue('Vitamins');
    await chooseInEditorMenu(otherDevice, 'Archive task');
    const archived = otherDevice.waitForResponse('**/rpc/tasks/update');
    await otherDevice.getByRole('button', { name: 'Archive', exact: true }).click();
    await archived;
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(vitamins.getByRole('link', { name: 'Vitamins, Archived, 5 min' })).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
  });

  test('saves a routine change after one of its tasks was archived on another device', async ({
    page,
    openOtherDevice,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const nameField = page.getByLabel('Name', { exact: true });
    await openRoutineWithTasks(page, 'routine-archive-saved@example.com', ['Shower', 'Vitamins']);
    const otherDevice = await openOtherDevice();
    await otherDevice.goto('/tasks');
    await otherDevice.getByRole('link', { name: /^Vitamins/ }).click();
    await expect(otherDevice.getByLabel('Title', { exact: true })).toHaveValue('Vitamins');
    await chooseInEditorMenu(otherDevice, 'Archive task');
    await otherDevice.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(otherDevice.getByText('Archived, read-only')).toBeVisible();
    await otherDevice.close();

    await nameField.fill('Early routine');

    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(nameField).toHaveValue('Early routine');
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
  });

  test('shows a task marked Done in the task editor as Done when the routine shows again', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const vitamins = entries.getByRole('listitem').filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-task-done@example.com', ['Shower', 'Vitamins']);

    await vitamins.getByRole('link').click();
    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Complete all steps' }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByText('Done, read-only').locator('visible=true')).toBeVisible();
    await page.getByRole('button', { name: 'Back to Morning routine' }).click();

    await expect(vitamins.getByRole('link', { name: 'Vitamins, Done, 5 min' })).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
  });

  test('shows a task renamed in another device when the routine page shows again', async ({
    page,
    openOtherDevice,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-task-renamed@example.com', ['Shower', 'Vitamins']);
    const otherDevice = await openOtherDevice();

    await otherDevice.goto('/tasks');
    await otherDevice.getByRole('link', { name: /^Shower/ }).click();
    await otherDevice.getByLabel('Title', { exact: true }).fill('Cold shower');
    await expect(otherDevice.getByText('All changes saved').locator('visible=true')).toBeVisible();
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(entries.getByRole('listitem')).toHaveText([/Cold shower/, /Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
