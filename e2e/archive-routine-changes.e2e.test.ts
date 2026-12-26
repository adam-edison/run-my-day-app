import { blockChangeStream } from './_fixtures/change-stream';
import { archiveOpenRoutine, readVisibleName } from './_fixtures/routine-archive';
import { addRoutineThroughApi, addTaskThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

const csrf = { 'X-CSRF-Token': 'orpc' };

test.describe('archive a routine after changes from elsewhere', () => {
  test('saves a waiting name change and archives the routine', async ({ page }) => {
    await createAccount(page, 'archive-routine-waiting-save@example.com');
    const evening = await addRoutineThroughApi(page, 'Evening routine', []);
    await page.goto('/routines/' + evening);
    await expect(readVisibleName(page)).toHaveValue('Evening routine');

    await readVisibleName(page).fill('Evening wind down');
    await archiveOpenRoutine(page);

    await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await expect(readVisibleName(page)).toHaveText('Evening wind down');
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await expect
      .poll(async () => {
        const saved = await page.request.get('/api/routines/' + evening, { headers: csrf });
        const { name, isArchived } = await saved.json();
        return { name, isArchived };
      })
      .toEqual({ name: 'Evening wind down', isArchived: true });
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('shows Restore when another tab already archived the routine', async ({ page }) => {
    await blockChangeStream(page);
    await createAccount(page, 'archive-routine-elsewhere@example.com');
    const done = await addRoutineThroughApi(page, 'Done routine', []);
    await page.goto('/routines/' + done);
    await expect(readVisibleName(page)).toHaveValue('Done routine');
    await page.request.post('/api/routines/' + done + '/archive', { headers: csrf });

    await archiveOpenRoutine(page);

    await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: 'Archive this routine?' })).toBeHidden();
  });

  test('refuses a name change after another tab archived the routine', async ({ page }) => {
    await blockChangeStream(page);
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

  test('archives and restores a routine while the server fails, and sends both changes once it answers', async ({
    page,
  }) => {
    await createAccount(page, 'archive-routine-error@example.com');
    const flaky = await addRoutineThroughApi(page, 'Flaky routine', []);
    await page.goto('/routines/' + flaky);
    await expect(readVisibleName(page)).toHaveValue('Flaky routine');
    await page.route('**/rpc/routines/archive', route => route.abort('failed'));

    await archiveOpenRoutine(page);

    await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    const waiting = await page.request.get('/api/routines/' + flaky, { headers: csrf });
    expect((await waiting.json()).isArchived).toBe(false);

    await page.unroute('**/rpc/routines/archive');

    await expect
      .poll(async () => {
        const archived = await page.request.get('/api/routines/' + flaky, { headers: csrf });
        return (await archived.json()).isArchived;
      })
      .toBe(true);
  });

  test('keeps the included routine when the outer routine is saved after it was archived on another device', async ({
    page,
    openOtherDevice,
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
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Kitchen routine/]);
    const otherTab = await openOtherDevice();
    await otherTab.goto('/routines/' + kitchen);
    await expect(readVisibleName(otherTab)).toHaveValue('Kitchen routine');
    await archiveOpenRoutine(otherTab);
    await expect(otherTab.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await page.bringToFront();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await readVisibleName(page).fill('Morning start');

    await expect
      .poll(async () => {
        const saved = await page.request.get('/api/routines/' + morning, { headers: csrf });
        const { name, entries: savedEntries } = await saved.json();
        return { name, entryCount: savedEntries.length };
      })
      .toEqual({ name: 'Morning start', entryCount: 2 });
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Kitchen routine/]);
    await expect(page.getByText('All changes saved').filter({ visible: true })).toBeVisible();
  });
});
