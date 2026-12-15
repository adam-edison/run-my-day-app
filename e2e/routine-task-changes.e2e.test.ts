import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('routine after task changes', () => {
  test('drops a task deleted from the task editor opened from the routine, and keeps it gone after a reload', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks in this routine' });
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

  test('drops a task deleted in another browser tab when the routine tab shows again', async ({
    page,
    context,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks in this routine' });
    await openRoutineWithTasks(page, 'routine-delete-other-tab@example.com', [
      'Shower',
      'Vitamins',
    ]);
    const otherTab = await context.newPage();

    await otherTab.goto('/tasks');
    await otherTab.getByRole('link', { name: 'Vitamins', exact: true }).click();
    await otherTab.getByRole('button', { name: 'Delete task' }).click();
    await otherTab.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(otherTab.getByRole('link', { name: 'Vitamins', exact: true })).toBeHidden();
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('drops a task deleted in another tab and saves again when a routine change is refused for it', async ({
    page,
    context,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks in this routine' });
    const nameField = page.getByLabel('Name', { exact: true });
    await openRoutineWithTasks(page, 'routine-delete-refused@example.com', ['Shower', 'Vitamins']);
    const otherTab = await context.newPage();
    await otherTab.goto('/tasks');
    await otherTab.getByRole('link', { name: 'Vitamins', exact: true }).click();
    await otherTab.getByRole('button', { name: 'Delete task' }).click();
    await otherTab.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(otherTab.getByRole('link', { name: 'Vitamins', exact: true })).toBeHidden();
    await otherTab.close();

    await nameField.fill('Early routine');

    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(nameField).toHaveValue('Early routine');
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/]);
  });
});
