import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { readNotesLayout } from './_fixtures/notes-layout';
import { leaveNotesPage, notesRow, openNotesPage } from './_fixtures/notes-page';
import { addAndOpenTask, completeAllSteps, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const laidOut = {
  isHeadingAboveNotes: true,
  areNotesAboveComments: true,
  areNotesInsidePage: true,
  isPageInsideScreenWidth: true,
};

test.describe('task notes', () => {
  test('writes notes with a header, a list, a link, and a smaller header, collapses them after a reload, expands them with the mouse and the keyboard, shows a script as text, undoes the last edit, and records the edit', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-notes@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const saved = page.getByText('All changes saved');
    const parts = notes.getByRole('button', { name: 'Parts', exact: true });
    const section = notes.getByRole('button', { name: 'Old part numbers' });
    const link = notes.getByRole('link', { name: 'Sink manual' });
    const script = '<script>window.notesRan = true</script>';
    await page
      .context()
      .route('https://example.com/**', route => route.fulfill({ body: 'Manual' }));

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await expect(notesRow(page)).toHaveAccessibleName('Notes, None, 0 comments');
    await openNotesPage(page);
    await expect(field).toBeVisible();
    expect(await readNotesLayout(page, field)).toEqual(laidOut);

    await field.click();
    await field.pressSequentially('## Parts\n\n- Washer\n- **Wrench**\n\n');
    await field.pressSequentially('[Sink manual](https://example.com/sink)\n\n');
    await field.pressSequentially('### Old part numbers\n\nWX-12');
    await expect(field).toHaveValue(
      '## Parts\n\n- Washer\n- **Wrench**\n\n[Sink manual](https://example.com/sink)\n\n' +
        '### Old part numbers\n\nWX-12'
    );
    await field.press('Escape');
    await expect(field).toHaveCount(0);
    await expect(notes.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(notes.getByRole('listitem')).toHaveText(['•Washer', '•Wrench']);
    await expect(notes.getByText('Wrench', { exact: true })).toHaveCSS('font-family', /SemiBold/);
    await expect(link).toHaveAttribute('href', 'https://example.com/sink');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(section).toHaveAttribute('aria-expanded', 'true');
    await expect(notes.getByText('WX-12')).toBeVisible();
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);
    await leaveNotesPage(page);
    await expect(saved).toBeVisible();
    await expect(notesRow(page)).toHaveAccessibleName(/^Notes, Parts/);

    await openNotesPage(page);
    await page.reload();
    await expect(notes.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(parts).toHaveAttribute('aria-expanded', 'false');
    await expect(link).toHaveCount(0);

    await parts.click();
    await expect(link).toBeVisible();
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await section.focus();
    await page.keyboard.press('Enter');
    await expect(notes.getByText('WX-12')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(notes.getByText('WX-12')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(notes.getByText('WX-12')).toBeVisible();
    await expect(field).toHaveCount(0);

    const tabOpened = page.context().waitForEvent('page');
    await link.click();
    const manual = await tabOpened;
    await expect(manual).toHaveURL('https://example.com/sink');
    await manual.close();
    await expect(field).toHaveCount(0);

    await notes.click({ position: { x: 4, y: 4 } });
    await expect(field).toBeFocused();
    await field.press('ControlOrMeta+End');
    await field.pressSequentially(`\n\n${script}`);
    await field.press('Escape');
    await expect(notes.getByText(script)).toBeVisible();
    expect(await page.evaluate(() => 'notesRan' in window)).toBe(false);
    await leaveNotesPage(page);
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await openNotesPage(page);
    await expect(notes.getByText(script)).toHaveCount(0);
    await expect(section).toBeVisible();
    await leaveNotesPage(page);
    await expect(saved).toBeVisible();

    await openHistory(page);
    const entry = await openHistoryEntry(page, { title: 'Fix the sink', change: 'Edited' });
    await expect(historyField(entry, 'Notes')).toBeVisible();
  });

  test('keeps the notes of a Done task formatted and closed to typing, and keeps them when the task is archived', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'done-notes@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const csrf = { 'X-CSRF-Token': 'orpc' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await field.fill('- Washer');
    await leaveNotesPage(page);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await openNotesPage(page);
    await expect(notes.getByText('Washer')).toBeVisible();
    await notes.getByText('Washer').click();
    await expect(field).toHaveCount(0);
    await leaveNotesPage(page);

    await chooseInEditorMenu(page, 'Archive task');
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('Archived, read-only')).toBeVisible();

    await expect
      .poll(async () => {
        const log = await page.request.get('/api/activity-log', { headers: csrf });
        const events = await log.json();
        return events.at(-1);
      })
      .toMatchObject({
        eventType: 'statusChanged',
        changes: { status: { old: 'done', new: 'archived' } },
      });
    const tasks = await page.request.get('/api/tasks', { headers: csrf });

    expect((await tasks.json()).map((task: { notes: string }) => task.notes)).toEqual(['- Washer']);
  });

  test('keeps notes typed after the session expired, and saves them after signing in again', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Lin',
      email: 'expired-notes@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await expect(field).toBeVisible();
    const editorAddress = new URL(page.url()).pathname;

    await context.clearCookies();
    await field.fill('- Washer');
    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(editorAddress);
    await expect(page.getByRole('region', { name: 'Notes' }).getByText('Washer')).toBeVisible();
    await leaveNotesPage(page);
    await expect(page.getByText('All changes saved')).toBeVisible();

    await openNotesPage(page);
    await page.reload();
    await expect(page.getByRole('region', { name: 'Notes' }).getByText('Washer')).toBeVisible();
  });
});
