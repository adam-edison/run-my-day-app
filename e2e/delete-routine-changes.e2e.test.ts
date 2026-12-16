import {
  deleteOpenRoutine,
  readRoutineEditorErrorLayout,
  readVisibleName,
} from './_fixtures/routine-delete';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'X-CSRF-Token': 'orpc' };

const editorLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsInsideScreenWidth: true,
  arePartsApart: true,
};

test.describe('delete a routine after changes from elsewhere', () => {
  test('stops a waiting name change when the routine is deleted', async ({ page }) => {
    const saves: string[] = [];
    page.on('request', request => {
      if (request.url().endsWith('/rpc/routines/update')) {
        saves.push(request.url());
      }
    });
    await createAccount(page, 'delete-routine-waiting-save@example.com');
    await addRoutineThroughApi(page, 'Evening routine', []);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Evening routine' }).click();
    await expect(readVisibleName(page)).toHaveValue('Evening routine');
    const savesBefore = saves.length;

    await readVisibleName(page).fill('Evening wind down');
    await deleteOpenRoutine(page);

    await expect(page).toHaveURL(/\/routines$/);
    await expect(page.getByText('No routines yet.')).toBeVisible();
    await page.waitForTimeout(1500);
    expect(saves.length).toBe(savesBefore);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('says the routine could not be found when another tab already deleted it', async ({
    page,
  }) => {
    await createAccount(page, 'delete-routine-elsewhere@example.com');
    const gone = await addRoutineThroughApi(page, 'Gone routine', []);
    await page.goto('/routines/' + gone);
    await expect(readVisibleName(page)).toHaveValue('Gone routine');
    await page.request.delete('/api/routines/' + gone, { headers: csrf });

    await deleteOpenRoutine(page);

    await expect(page.getByRole('alert')).toHaveText('This routine could not be found.');
    await expect(page.getByRole('dialog', { name: 'Delete this routine?' })).toBeHidden();
  });

  test('keeps the routine open and says how to check after a server error', async ({ page }) => {
    const longName = 'Flaky routine '.repeat(15).trim().slice(0, 200);
    await createAccount(page, 'delete-routine-error@example.com');
    const flaky = await addRoutineThroughApi(page, 'Flaky routine', []);
    await page.goto('/routines/' + flaky);
    await expect(readVisibleName(page)).toHaveValue('Flaky routine');
    await page.route('**/rpc/routines/delete', route => route.abort('failed'));

    await deleteOpenRoutine(page);

    await expect(page.getByRole('alert')).toHaveText(
      'The server did not confirm the deletion. See whether your routine list still has it.'
    );
    await expect(page.getByRole('dialog', { name: 'Delete this routine?' })).toBeHidden();
    await expect(readVisibleName(page)).toHaveValue('Flaky routine');

    await page.unroute('**/rpc/routines/delete');
    await page.route('**/rpc/routines/update', route => route.abort('failed'));
    await readVisibleName(page).fill(longName);
    await expect(page.getByText('Not saved yet. The app keeps trying')).toBeVisible();
    await page.route('**/rpc/routines/delete', route => route.abort('failed'));
    await deleteOpenRoutine(page);

    await expect(page.getByRole('alert')).toHaveText(
      'The server did not confirm the deletion. See whether your routine list still has it.'
    );
    await expect.poll(() => readRoutineEditorErrorLayout(page)).toEqual(editorLaidOut);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRoutineEditorErrorLayout(page)).toEqual(editorLaidOut);
  });

  test('saves the outer routine in another tab after its included routine was deleted', async ({
    page,
    context,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' }).filter({
      visible: true,
    });
    await createAccount(page, 'delete-routine-other-tab@example.com');
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    const kitchen = await addRoutineThroughApi(page, 'Kitchen routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [
      { taskId: shower },
      { routineId: kitchen },
    ]);
    await page.goto('/routines/' + morning);
    await expect(entries.getByRole('listitem')).toHaveText([/^Shower/, /^Kitchen routine/]);
    const otherTab = await context.newPage();
    await otherTab.goto('/routines/' + kitchen);
    await expect(readVisibleName(otherTab)).toHaveValue('Kitchen routine');
    await deleteOpenRoutine(otherTab);
    await expect(otherTab).toHaveURL(/\/routines$/);
    await page.bringToFront();

    await readVisibleName(page).fill('Morning start');

    await expect
      .poll(async () => {
        const saved = await page.request.get('/api/routines/' + morning, { headers: csrf });
        const { name, entries: savedEntries } = await saved.json();
        return { name, entryCount: savedEntries.length };
      })
      .toEqual({ name: 'Morning start', entryCount: 1 });
    await expect(entries.getByRole('listitem')).toHaveText([/^Shower/]);
    await expect(page.getByText('All changes saved').filter({ visible: true })).toBeVisible();
  });
});
