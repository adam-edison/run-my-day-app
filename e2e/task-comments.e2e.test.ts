import { fillNewAccount } from './_fixtures/account';
import { loseNextResponse } from './_fixtures/lost-response';
import { addAndOpenTask, completeAllSteps, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments', () => {
  test('adds two comments, edits one, deletes the other, finds the result after a reload, logs each change with its task, and keeps the comments read-only when the task is archived', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments@example.com',
      password: 'a-long-test-password',
    };
    const csrf = { 'X-CSRF-Token': 'orpc' };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const editField = comments.getByRole('textbox', { name: 'Comment text' });
    const rows = comments.getByRole('listitem');
    const wornRow = rows.filter({ hasText: 'Plumber says the valve is worn' });
    const orderedRow = rows.filter({ hasText: 'Valve ordered' });
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this comment?' });
    const entries = page.getByRole('listitem');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix sink');
    await expect(comments.getByText('No comments yet.')).toBeVisible();
    await expect(newComment).toHaveAttribute('placeholder', 'Write a comment in Markdown');
    const taskId = page.url().split('/tasks/')[1] ?? '';

    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByText('Enter a comment.')).toBeVisible();
    await expect(rows).toHaveCount(0);

    await newComment.fill('Plumber says the valve is worn');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(wornRow).toHaveText(/^\d{1,2} [A-Z][a-z]{2}.*Plumber says the valve is worn$/);
    await expect(newComment).toHaveValue('');
    await newComment.fill('Valve ordered');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(rows).toHaveText([/Valve ordered/, /Plumber says the valve is worn/]);

    await page.reload();
    await expect(rows).toHaveText([/Valve ordered/, /Plumber says the valve is worn/]);

    await orderedRow.getByRole('button', { name: 'Edit comment' }).click();
    await editField.fill('Valve ordered, arrives Friday');
    await comments.getByRole('button', { name: 'Save' }).click();
    await expect(orderedRow).toHaveText(/^\d{1,2} [A-Z][a-z]{2}.*Valve ordered, arrives Friday$/);

    await orderedRow.getByRole('button', { name: 'Edit comment' }).click();
    await editField.fill('Changed my mind');
    await editField.press('Escape');
    await expect(orderedRow).toContainText('Valve ordered, arrives Friday');

    await orderedRow.getByRole('button', { name: 'Edit comment' }).click();
    await editField.fill('');
    await comments.getByRole('button', { name: 'Save' }).click();
    await expect(comments.getByText('Enter a comment.')).toBeVisible();
    await comments.getByRole('button', { name: 'Cancel' }).click();
    await expect(orderedRow).toContainText('Valve ordered, arrives Friday');

    await wornRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(wornRow).toBeVisible();
    await wornRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(rows).toHaveText([/Valve ordered, arrives Friday/]);

    await page.reload();
    await expect(rows).toHaveText([/Valve ordered, arrives Friday/]);

    await loseNextResponse(page, '**/rpc/taskComments/add');
    await newComment.fill('Called the plumber');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByText('The server did not confirm this comment.')).toBeVisible();
    await expect(newComment).toHaveValue('Called the plumber');
    await comments.getByRole('button', { name: 'Try again' }).click();
    await expect(rows.filter({ hasText: 'Called the plumber' })).toHaveCount(1);
    await expect(newComment).toHaveValue('');

    await page.reload();
    await expect(rows).toHaveText([/Called the plumber/, /Valve ordered, arrives Friday/]);

    await openHistory(page);
    const commentEntries = entries.filter({
      has: page.getByRole('button', { name: /, Comment$/ }),
    });
    await expect(commentEntries.filter({ hasText: 'Called the plumber' })).toContainText(
      /\d+:\d\d.*Added/
    );
    await expect(commentEntries.filter({ hasText: 'Valve ordered' })).toHaveText([
      /\d+:\d\dValve ordered, arrives FridayEdited/,
      /\d+:\d\dValve ordered.*Added/,
    ]);
    await expect(commentEntries.filter({ hasText: 'Plumber says the valve is worn' })).toHaveText([
      /\d+:\d\d.*Deleted/,
      /\d+:\d\d.*Added/,
    ]);
    await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Tasks' }).click();
    await expect(commentEntries).toHaveCount(5);

    const log = await page.request.get('/api/activity-log', { headers: csrf });
    const commentEvents = (await log.json()).filter(
      (event: { itemType: string }) => event.itemType === 'comment'
    );
    expect(commentEvents).toEqual([
      expect.objectContaining({
        taskId,
        eventType: 'added',
        changes: { text: { old: null, new: 'Plumber says the valve is worn' } },
      }),
      expect.objectContaining({
        taskId,
        eventType: 'added',
        changes: { text: { old: null, new: 'Valve ordered' } },
      }),
      expect.objectContaining({
        taskId,
        eventType: 'edited',
        changes: { text: { old: 'Valve ordered', new: 'Valve ordered, arrives Friday' } },
      }),
      expect.objectContaining({
        taskId,
        eventType: 'deleted',
        changes: { text: { old: 'Plumber says the valve is worn', new: null } },
      }),
      expect.objectContaining({
        taskId,
        eventType: 'added',
        changes: { text: { old: null, new: 'Called the plumber' } },
      }),
    ]);

    await page.goto('/tasks/' + taskId);
    await newComment.fill('Temporary note');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    const temporaryRow = rows.filter({ hasText: 'Temporary note' });
    await temporaryRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(temporaryRow).toHaveCount(0);
    await openHistory(page);
    await expect(commentEntries.filter({ hasText: 'Called the plumber' })).toBeVisible();
    await expect(entries.filter({ hasText: 'Temporary note' })).toHaveCount(0);

    await page.goto('/tasks/' + taskId);
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(rows).toHaveText([/Called the plumber/, /Valve ordered, arrives Friday/]);
    await expect(newComment).not.toBeEditable();
    await expect(rows.getByRole('button', { name: 'Edit comment' })).toHaveCount(2);
    for (const button of await rows.getByRole('button', { name: /comment$/ }).all()) {
      await expect(button).toBeDisabled();
    }

    await page.getByRole('button', { name: 'Archive task' }).click();
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
    await expect(rows).toHaveText([/Called the plumber/, /Valve ordered, arrives Friday/]);
    await expect(newComment).not.toBeEditable();
    for (const button of await rows.getByRole('button', { name: /comment$/ }).all()) {
      await expect(button).toBeDisabled();
    }
    const finalLog = await page.request.get('/api/activity-log', { headers: csrf });
    const finalEvents: { itemType: string; eventType: string; changes: object }[] =
      await finalLog.json();
    const deletions = finalEvents.filter(
      event => event.itemType === 'comment' && event.eventType === 'deleted'
    );
    expect(deletions).toEqual([
      expect.objectContaining({
        taskId,
        changes: { text: { old: 'Plumber says the valve is worn', new: null } },
      }),
    ]);
  });
});
