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

  test('deletes a routine that another device already deleted, with no error', async ({ page }) => {
    await createAccount(page, 'delete-routine-elsewhere@example.com');
    const gone = await addRoutineThroughApi(page, 'Gone routine', []);
    await page.goto('/routines/' + gone);
    await expect(readVisibleName(page)).toHaveValue('Gone routine');
    await page.request.delete('/api/routines/' + gone, { headers: csrf });

    await deleteOpenRoutine(page);

    await expect(page).toHaveURL(/\/routines$/);
    await expect(page.getByText('No routines yet.')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('deletes a routine while the server fails, and sends the deletion once it answers', async ({
    page,
  }) => {
    await createAccount(page, 'delete-routine-error@example.com');
    const flaky = await addRoutineThroughApi(page, 'Flaky routine', []);
    await page.goto('/routines/' + flaky);
    await expect(readVisibleName(page)).toHaveValue('Flaky routine');
    await page.route('**/rpc/routines/delete', route => route.abort('failed'));

    await deleteOpenRoutine(page);

    await expect(page).toHaveURL(/\/routines$/);
    await expect(page.getByText('No routines yet.')).toBeVisible();
    const kept = await page.request.get('/api/routines/' + flaky, { headers: csrf });
    expect(kept.status()).toBe(200);

    await page.unroute('**/rpc/routines/delete');

    await expect
      .poll(async () => {
        const deleted = await page.request.get('/api/routines/' + flaky, { headers: csrf });
        return deleted.status();
      })
      .toBe(404);
  });

  test('shows the refusal when another device deleted an included routine before a save', async ({
    page,
  }) => {
    await createAccount(page, 'delete-routine-other-device@example.com');
    const shower = await addTaskThroughApi(page, 'Shower', 300);
    const kitchen = await addRoutineThroughApi(page, 'Kitchen routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [
      { taskId: shower },
      { routineId: kitchen },
    ]);
    await page.goto('/routines/' + morning);
    await expect(readVisibleName(page)).toHaveValue('Morning routine');
    await page.request.delete('/api/routines/' + kitchen, { headers: csrf });

    await readVisibleName(page).fill('Morning start');

    await expect(page.getByRole('alert')).toHaveText(
      'The server refused a change made on this device, so it was undone. ' +
        'A task or routine in this routine was deleted. Open the routine again.'
    );
    const saved = await page.request.get('/api/routines/' + morning, { headers: csrf });
    const { name, entries } = await saved.json();
    expect({ name, entryCount: entries.length }).toEqual({
      name: 'Morning routine',
      entryCount: 1,
    });
    await expect.poll(() => readRoutineEditorErrorLayout(page)).toEqual(editorLaidOut);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRoutineEditorErrorLayout(page)).toEqual(editorLaidOut);
  });
});
