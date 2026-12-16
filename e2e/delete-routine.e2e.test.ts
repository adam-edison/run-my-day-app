import {
  deleteOpenRoutine,
  readDeleteDialogLayout,
  readRoutineLinks,
  readVisibleName,
} from './_fixtures/routine-delete';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'X-CSRF-Token': 'orpc' };

const dialogLaidOut = {
  isDialogInsideScreen: true,
  arePartsInsideDialog: true,
  arePartsApart: true,
};

test.describe('delete a routine', () => {
  test('deletes a routine after a confirmation and removes it from every routine that holds it', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Delete this routine?' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' }).filter({
      visible: true,
    });
    await createAccount(page, 'delete-routine@example.com');
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const vitamins = await addTaskThroughApi(page, 'Vitamins', 300);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    await addRoutineThroughApi(page, 'Morning routine', [
      { taskId: shower },
      { routineId: cleaning },
      { taskId: vitamins },
    ]);
    await addRoutineThroughApi(page, 'Evening routine', [{ routineId: cleaning }]);
    await page.goto('/routines');
    await expect(readRoutineLinks(page)).toHaveText([
      /^Cleaning routine/,
      /^Morning routine/,
      /^Evening routine/,
    ]);

    await page.getByRole('link', { name: 'Cleaning routine' }).click();
    await expect(readVisibleName(page)).toHaveValue('Cleaning routine');
    await page.getByRole('button', { name: 'Delete routine' }).click();

    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect
      .poll(() => readDeleteDialogLayout(page, 'Delete this routine?'))
      .toEqual(dialogLaidOut);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect
      .poll(() => readDeleteDialogLayout(page, 'Delete this routine?'))
      .toEqual(dialogLaidOut);
    await page.setViewportSize({ width: 393, height: 659 });

    await dialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(dialog).toBeHidden();
    await expect(readVisibleName(page)).toHaveValue('Cleaning routine');

    const deleted = page.waitForResponse('**/rpc/routines/delete');
    await deleteOpenRoutine(page);
    await deleted;

    await expect(page).toHaveURL(/\/routines$/);
    await expect(readRoutineLinks(page)).toHaveText([
      'Morning routine2 tasks · 2 steps · 10 min',
      'Evening routine0 tasks · 0 steps · 0 min',
    ]);

    await page.getByRole('link', { name: 'Morning routine' }).click();

    await expect(entries.getByRole('listitem')).toHaveText([/^Shower/, /^Vitamins/]);

    await page.goto('/tasks');

    await expect(page.getByRole('link', { name: 'Wipe counter', exact: true })).toBeVisible();

    const gone = await page.request.get('/api/routines/' + cleaning, { headers: csrf });
    expect(gone.status()).toBe(404);

    await page.goto('/routines/' + cleaning);

    await expect(page.getByText('This routine could not be found.')).toBeVisible();
  });

  test('returns to the outer routine without the deleted included routine', async ({ page }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' }).filter({
      visible: true,
    });
    await createAccount(page, 'delete-included-routine@example.com');
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    const kitchen = await addRoutineThroughApi(page, 'Kitchen routine', []);
    await addRoutineThroughApi(page, 'Morning routine', [
      { taskId: shower },
      { routineId: kitchen },
    ]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await page.getByRole('link', { name: /^Kitchen routine, Included routine/ }).click();
    await expect(readVisibleName(page)).toHaveValue('Kitchen routine');

    await deleteOpenRoutine(page);

    await expect(readVisibleName(page)).toHaveValue('Morning routine');
    await expect(entries.getByRole('listitem')).toHaveText([/^Shower/]);
  });

  test('deletes a routine by keyboard alone', async ({ page }) => {
    await createAccount(page, 'delete-routine-keyboard@example.com');
    const quick = await addRoutineThroughApi(page, 'Quick routine', []);
    await page.goto('/routines/' + quick);
    await expect(readVisibleName(page)).toHaveValue('Quick routine');

    await page.getByRole('button', { name: 'Delete routine' }).focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Delete this routine?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Delete', exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/routines$/);
    await expect(page.getByText('No routines yet.')).toBeVisible();
  });
});
