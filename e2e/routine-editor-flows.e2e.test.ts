import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('routine editor flows', () => {
  test('retries a save the server failed and keeps the change after a reload', async ({ page }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const failedSaves: string[] = [];
    await openRoutineWithTasks(page, 'routine-save-error@example.com', ['Shower', 'Vitamins']);
    await page.route('**/rpc/routines/update', async route => {
      if (failedSaves.length === 0) {
        failedSaves.push(route.request().url());
        await route.fulfill({ status: 500, body: '{}' });
        return;
      }
      await route.fallback();
    });

    await chooseInEditorMenu(page, 'Select tasks and routines');
    await page.getByRole('checkbox', { name: 'Select Shower' }).click();
    await page.getByRole('button', { name: 'Remove from routine' }).click();

    await expect.poll(() => failedSaves.length).toBe(1);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(entries.getByRole('listitem')).toHaveText([/Vitamins/]);
  });

  test('selects entries with Space and Enter from the keyboard and removes them', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    await openRoutineWithTasks(page, 'routine-select-keys@example.com', ['Shower', 'Vitamins']);

    await page.getByRole('button', { name: 'More', exact: true }).press('Enter');
    await page.getByRole('menuitem', { name: 'Select tasks and routines' }).press('Enter');
    await page.getByRole('checkbox', { name: 'Select Shower' }).press('Space');

    await expect(page.getByRole('checkbox', { name: 'Select Shower' })).toBeChecked();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('checkbox', { name: 'Select Vitamins' }).press('Enter');
    await page.getByRole('checkbox', { name: 'Select Vitamins' }).press('Space');

    await expect(page.getByRole('checkbox', { name: 'Select Vitamins' })).not.toBeChecked();

    await page.getByRole('button', { name: 'Remove from routine' }).press('Enter');
    await page.getByRole('button', { name: 'Done' }).press('Enter');

    await expect(entries.getByRole('listitem')).toHaveText([/Vitamins/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('keeps a saved change through browser back and forward', async ({ page }) => {
    const nameField = page.getByLabel('Name', { exact: true });
    await openRoutineWithTasks(page, 'routine-back-forward@example.com', ['Shower']);
    const routineUrl = page.url();

    await nameField.fill('Early routine');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.goBack();

    await expect(page).toHaveURL('/routines');
    await expect(page.getByRole('link', { name: 'Early routine' })).toBeVisible();

    await page.goForward();

    await expect(page).toHaveURL(routineUrl);
    await expect(nameField).toHaveValue('Early routine');
  });
});
