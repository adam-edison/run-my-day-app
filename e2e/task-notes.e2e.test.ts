import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { readNotesLayout } from './_fixtures/notes-layout';
import { addAndOpenTask, completeAllSteps, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  isDueAboveNotes: true,
  isNotesAboveSteps: true,
  areNotesInsideForm: true,
  isPageInsideScreenWidth: true,
};

test.describe('task notes', () => {
  test('writes notes with a heading, a list, a link, and a collapsible section, keeps them formatted after a reload, shows a script as text, undoes the last edit, and records the edit', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-notes@example.com',
      password: 'a-long-test-password',
    };
    const form = page.getByRole('form', { name: 'Edit task' });
    const title = form.getByLabel('Title', { exact: true });
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const saved = page.getByText('All changes saved');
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
    await expect(field).toBeVisible();
    expect(await readNotesLayout(page, field)).toEqual(laidOut);

    await field.click();
    await field.pressSequentially('## Parts\n\n- Washer\n- **Wrench**\n\n');
    await field.pressSequentially('[Sink manual](https://example.com/sink)\n\n');
    await field.pressSequentially(
      '<details>\n<summary>Old part numbers</summary>\nWX-12\n</details>'
    );
    await expect(field).toHaveValue(
      '## Parts\n\n- Washer\n- **Wrench**\n\n[Sink manual](https://example.com/sink)\n\n' +
        '<details>\n<summary>Old part numbers</summary>\nWX-12\n</details>'
    );
    await expect(saved).toBeVisible();

    await title.click();
    await expect(field).toHaveCount(0);
    await expect(notes.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(notes.getByRole('listitem')).toHaveText(['•Washer', '•Wrench']);
    await expect(notes.getByText('Wrench', { exact: true })).toHaveCSS('font-family', /SemiBold/);
    await expect(link).toHaveAttribute('href', 'https://example.com/sink');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(section).toHaveAttribute('aria-expanded', 'false');
    await expect(notes.getByText('WX-12')).toHaveCount(0);
    await expect(notes.getByText(/<details>|<summary>/)).toHaveCount(0);
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);

    await page.reload();
    await expect(notes.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(link).toBeVisible();
    await expect(section).toHaveAttribute('aria-expanded', 'false');

    await section.click();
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
    await title.click();
    await expect(notes.getByText(script)).toBeVisible();
    expect(await page.evaluate(() => 'notesRan' in window)).toBe(false);
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(notes.getByText(script)).toHaveCount(0);
    await expect(section).toBeVisible();
    await expect(saved).toBeVisible();

    await openHistory(page);
    const entry = await openHistoryEntry(page, { title: 'Fix the sink', change: 'Edited' });
    await expect(historyField(entry, 'Notes')).toBeVisible();
  });

  test('keeps the notes of a Done task formatted without the Edit notes button, and keeps them when the task is archived', async ({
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
    await field.fill('- Washer');
    await page
      .getByRole('form', { name: 'Edit task' })
      .getByLabel('Title', { exact: true })
      .click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(notes.getByText('Washer')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit notes' })).toHaveCount(0);

    await notes.click();
    await expect(field).toHaveCount(0);

    await page.getByRole('button', { name: 'Archive task' }).click();
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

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
    await expect(field).toBeVisible();
    const editorAddress = new URL(page.url()).pathname;

    await context.clearCookies();
    await field.fill('- Washer');
    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(editorAddress);
    await expect(page.getByRole('region', { name: 'Notes' }).getByText('Washer')).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('region', { name: 'Notes' }).getByText('Washer')).toBeVisible();
  });
});
