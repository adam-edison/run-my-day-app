import {
  archiveOpenRoutine,
  readRoutineEditorErrorLayout,
  readVisibleName,
} from './_fixtures/routine-archive';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'X-CSRF-Token': 'orpc' };

const editorLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsInsideScreenWidth: true,
  arePartsApart: true,
};

test.describe('archive a routine after changes from elsewhere', () => {
  test('saves a waiting name change and archives the routine', async ({ page }) => {
    await createAccount(page, 'archive-routine-waiting-save@example.com');
    const evening = await addRoutineThroughApi(page, 'Evening routine', []);
    await page.goto('/routines/' + evening);
    await expect(readVisibleName(page)).toHaveValue('Evening routine');

    await readVisibleName(page).fill('Evening wind down');
    await archiveOpenRoutine(page);

    await expect(page.getByRole('button', { name: 'Restore routine' })).toBeVisible();
    await expect(readVisibleName(page)).not.toBeEditable();
    await expect(page.getByText('All changes saved').filter({ visible: true })).toBeVisible();
    await expect
      .poll(async () => {
        const saved = await page.request.get('/api/routines/' + evening, { headers: csrf });
        const { name, isArchived } = await saved.json();
        return { name, isArchived };
      })
      .toEqual({ name: 'Evening wind down', isArchived: true });
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('shows Restore routine when another tab already archived the routine', async ({ page }) => {
    await createAccount(page, 'archive-routine-elsewhere@example.com');
    const done = await addRoutineThroughApi(page, 'Done routine', []);
    await page.goto('/routines/' + done);
    await expect(readVisibleName(page)).toHaveValue('Done routine');
    await page.request.post('/api/routines/' + done + '/archive', { headers: csrf });

    await archiveOpenRoutine(page);

    await expect(page.getByRole('button', { name: 'Restore routine' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: 'Archive this routine?' })).toBeHidden();
  });

  test('refuses a name change after another tab archived the routine', async ({ page }) => {
    await createAccount(page, 'archive-routine-locked@example.com');
    const evening = await addRoutineThroughApi(page, 'Evening routine', []);
    await page.goto('/routines/' + evening);
    await expect(readVisibleName(page)).toHaveValue('Evening routine');
    await page.request.post('/api/routines/' + evening + '/archive', { headers: csrf });

    await readVisibleName(page).fill('Evening wind down');

    await expect(page.getByRole('alert')).toHaveText(
      'This routine was archived elsewhere, so it cannot be edited. Your changes are not saved.'
    );
    const saved = await page.request.get('/api/routines/' + evening, { headers: csrf });
    const { name, isArchived } = await saved.json();
    expect({ name, isArchived }).toEqual({ name: 'Evening routine', isArchived: true });
  });

  test('keeps the routine open and says how to check after a server error on archive and on restore', async ({
    page,
  }) => {
    const longName = 'Flaky routine '.repeat(15).trim().slice(0, 200);
    await createAccount(page, 'archive-routine-error@example.com');
    const flaky = await addRoutineThroughApi(page, longName, []);
    await page.goto('/routines/' + flaky);
    await expect(readVisibleName(page)).toHaveValue(longName);
    await page.route('**/rpc/routines/archive', route => route.abort('failed'));

    await archiveOpenRoutine(page);

    await expect(page.getByRole('alert')).toHaveText(
      'The server did not confirm the archive. Open the routine again to check.'
    );
    await expect(page.getByRole('dialog', { name: 'Archive this routine?' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Archive routine' })).toBeVisible();
    await expect(readVisibleName(page)).toHaveValue(longName);

    await page.unroute('**/rpc/routines/archive');
    await archiveOpenRoutine(page);
    await expect(page.getByRole('button', { name: 'Restore routine' })).toBeVisible();
    await page.route('**/rpc/routines/restore', route => route.abort('failed'));
    await page.getByRole('button', { name: 'Restore routine' }).click();

    await expect(page.getByRole('alert')).toHaveText(
      'The server did not confirm the restore. Open the routine again to check.'
    );
    await expect(page.getByRole('button', { name: 'Restore routine' })).toBeVisible();
    await expect.poll(() => readRoutineEditorErrorLayout(page)).toEqual(editorLaidOut);
  });

  test('keeps the included routine when the outer routine is saved in another tab after it was archived', async ({
    page,
    context,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' }).filter({
      visible: true,
    });
    await createAccount(page, 'archive-routine-other-tab@example.com');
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
    await archiveOpenRoutine(otherTab);
    await expect(otherTab.getByRole('button', { name: 'Restore routine' })).toBeVisible();
    await page.bringToFront();

    await readVisibleName(page).fill('Morning start');

    await expect
      .poll(async () => {
        const saved = await page.request.get('/api/routines/' + morning, { headers: csrf });
        const { name, entries: savedEntries } = await saved.json();
        return { name, entryCount: savedEntries.length };
      })
      .toEqual({ name: 'Morning start', entryCount: 2 });
    await expect(entries.getByRole('listitem')).toHaveText([/^Shower/, /^Kitchen routine/]);
    await expect(page.getByText('All changes saved').filter({ visible: true })).toBeVisible();
  });
});
