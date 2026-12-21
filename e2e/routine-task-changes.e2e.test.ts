import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('routine after task changes', () => {
  test('keeps a task archived from the task editor opened from the routine, shows it as Archived, and keeps it after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const vitamins = entries.getByRole('listitem').filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-archive-task@example.com', ['Shower', 'Vitamins']);
    const routineUrl = page.url();

    await vitamins.getByRole('link').click();
    await page.getByRole('button', { name: 'Archive task' }).click();
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page).toHaveURL(routineUrl);
    const editor = page.getByRole('form', { name: 'Edit routine' });
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
    await expect(vitamins.getByRole('img', { name: 'Archived' })).toBeVisible();
    await expect(editor.getByText('2 tasks · 2 steps · 10 min')).toBeVisible();

    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
    await expect(vitamins.getByRole('img', { name: 'Archived' })).toBeVisible();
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
    await otherDevice.getByRole('link', { name: 'Vitamins', exact: true }).click();
    await otherDevice.getByRole('button', { name: 'Archive task' }).click();
    const archived = otherDevice.waitForResponse('**/rpc/tasks/update');
    await otherDevice.getByRole('button', { name: 'Archive', exact: true }).click();
    await archived;
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(vitamins.getByRole('img', { name: 'Archived' })).toBeVisible();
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
    await otherDevice.getByRole('link', { name: 'Vitamins', exact: true }).click();
    await otherDevice.getByRole('button', { name: 'Archive task' }).click();
    await otherDevice.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(otherDevice.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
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
    await expect(page.getByText('All changes saved').locator('visible=true')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(vitamins.getByRole('img', { name: 'Done' })).toBeVisible();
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
    await otherDevice.getByRole('link', { name: 'Shower', exact: true }).click();
    await otherDevice.getByLabel('Title', { exact: true }).fill('Cold shower');
    await expect(otherDevice.getByText('All changes saved').locator('visible=true')).toBeVisible();
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(entries.getByRole('listitem')).toHaveText([/Cold shower/, /Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
