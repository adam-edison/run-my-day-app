import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('routine after task changes', () => {
  test('drops a task deleted from the task editor opened from the routine, and keeps it gone after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-delete-task@example.com', ['Shower', 'Vitamins']);
    const routineUrl = page.url();

    await entries.getByRole('link', { name: 'Vitamins' }).click();
    await page.getByRole('button', { name: 'Delete task' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page).toHaveURL(routineUrl);
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('1 task · 1 step · 5 min')).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page.getByText('1 task · 1 step · 5 min')).toBeVisible();
  });

  test('drops a task deleted on another device when the routine page shows again', async ({
    page,
    openOtherDevice,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-delete-other-tab@example.com', [
      'Shower',
      'Vitamins',
    ]);
    const otherDevice = await openOtherDevice();

    await otherDevice.goto('/tasks');
    await otherDevice.getByRole('link', { name: 'Vitamins', exact: true }).click();
    await otherDevice.getByRole('button', { name: 'Delete task' }).click();
    const deleted = otherDevice.waitForResponse('**/rpc/tasks/delete');
    await otherDevice.getByRole('button', { name: 'Delete', exact: true }).click();
    await deleted;
    await expect(otherDevice.getByRole('link', { name: 'Vitamins', exact: true })).toBeHidden();
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('drops a task deleted on another device and saves again when a routine change is refused for it', async ({
    page,
    openOtherDevice,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const nameField = page.getByLabel('Name', { exact: true });
    await openRoutineWithTasks(page, 'routine-delete-refused@example.com', ['Shower', 'Vitamins']);
    const otherDevice = await openOtherDevice();
    await otherDevice.goto('/tasks');
    await otherDevice.getByRole('link', { name: 'Vitamins', exact: true }).click();
    await otherDevice.getByRole('button', { name: 'Delete task' }).click();
    await otherDevice.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(otherDevice.getByRole('link', { name: 'Vitamins', exact: true })).toBeHidden();
    await otherDevice.close();

    await nameField.fill('Early routine');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(nameField).toHaveValue('Early routine');
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
  });

  test('shows a task marked Done in the task editor as Done when the routine shows again', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const vitamins = entries.getByRole('listitem').filter({ hasText: 'Vitamins' });
    await openRoutineWithTasks(page, 'routine-task-done@example.com', ['Shower', 'Vitamins']);

    await vitamins.getByRole('link').click();
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Complete all steps' }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByText('All changes saved').locator('visible=true')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(vitamins.getByRole('img', { name: 'Done' })).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/]);
  });

  test('shows a task renamed on another device when the routine page shows again', async ({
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
