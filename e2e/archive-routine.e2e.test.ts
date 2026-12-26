import {
  archiveOpenRoutine,
  readConfirmationDialogLayout,
  readRoutineLinks,
  readVisibleName,
} from './_fixtures/routine-archive';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const dialogLaidOut = {
  isDialogInsideScreen: true,
  arePartsInsideDialog: true,
  arePartsApart: true,
};

test.describe('archive a routine', () => {
  test('archives a routine after a confirmation, hides it from the Routines page, keeps it in every routine that holds it, and restores it', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Archive this routine?' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' }).filter({
      visible: true,
    });
    await createAccount(page, 'archive-routine@example.com');
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const vitamins = await addTaskThroughApi(page, 'Vitamins', 300);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    await addRoutineThroughApi(page, 'Morning routine', [
      { taskId: shower },
      { routineId: cleaning },
      { taskId: vitamins },
    ]);
    await page.goto('/routines');
    await expect(readRoutineLinks(page)).toHaveText([/^Cleaning routine/, /^Morning routine/]);

    await page.getByRole('link', { name: 'Cleaning routine' }).click();
    await expect(readVisibleName(page)).toHaveValue('Cleaning routine');
    await chooseInEditorMenu(page, 'Archive routine');

    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Archive', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect
      .poll(() => readConfirmationDialogLayout(page, 'Archive this routine?', 'Archive'))
      .toEqual(dialogLaidOut);

    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();

    const archived = page.waitForResponse('**/rpc/routines/archive');
    await archiveOpenRoutine(page);
    await archived;

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await expect(readVisibleName(page)).toHaveText('Cleaning routine');
    await expect(page.getByText('Archived, read-only')).toBeVisible();

    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page).toHaveURL(/\/routines$/);
    await expect(readRoutineLinks(page)).toHaveText([/^Morning routine/]);

    await page.getByRole('link', { name: 'Morning routine' }).click();
    await expect(entries.getByRole('listitem')).toHaveText([
      /Shower/,
      /Cleaning routine/,
      /Vitamins/,
    ]);
    await expect(
      entries.getByRole('link', { name: 'Cleaning routine, Included routine, Archived, 5 min' })
    ).toBeVisible();

    await page.goto('/tasks');
    await expect(page.getByRole('link', { name: 'Wipe counter', exact: true })).toBeVisible();

    await page.goto('/routines/' + cleaning);
    await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    const restored = page.waitForResponse('**/rpc/routines/restore');
    await page.getByRole('button', { name: 'Restore', exact: true }).click();
    await restored;

    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(readRoutineLinks(page)).toHaveText([/^Cleaning routine/, /^Morning routine/]);
  });

  test('archives a routine by keyboard alone and stays in its editor', async ({ page }) => {
    await createAccount(page, 'archive-routine-keyboard@example.com');
    const quick = await addRoutineThroughApi(page, 'Quick routine', []);
    await page.goto('/routines/' + quick);
    await expect(readVisibleName(page)).toHaveValue('Quick routine');

    await page.getByRole('button', { name: 'More', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Outline' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Archive routine' })).toBeFocused();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Archive this routine?' });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More', exact: true })).not.toBeFocused();
    await dialog.getByRole('button', { name: 'Archive', exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page.getByText('No routines yet.')).toBeVisible();
  });
});
