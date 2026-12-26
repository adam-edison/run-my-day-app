import { createAccount } from './_fixtures/account';
import { readCommentEvents } from './_fixtures/comment-events';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { loseNextResponse } from './_fixtures/lost-response';
import {
  commentField,
  commentRows,
  leaveNotesPage,
  notesRow,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { addAndOpenTask, completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments', () => {
  test('saves two comments as they are typed, changes one in place, deletes the other, shows the result after a reload, and logs each change with its task', async ({
    page,
  }) => {
    const comments = page.getByRole('group', { name: 'Comments' });
    const field = commentField(page);
    const rows = commentRows(page);
    const wornRow = rows.filter({ hasText: 'Plumber says the valve is worn' });
    const orderedRow = rows.filter({ hasText: 'Valve ordered' });
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this comment?' });
    const entries = page.getByRole('listitem').filter({ hasText: 'Comment' });

    await createAccount(page, 'comments@example.com');
    await addAndOpenTask(page, 'Fix sink');
    const taskId = page.url().split('/tasks/')[1] ?? '';
    await expect(notesRow(page)).toHaveAccessibleName('Notes, None, 0 comments');
    await openNotesPage(page);
    await expect(comments.getByText('No comments yet.')).toBeVisible();
    await expect(
      comments.getByRole('button', { name: /^(Save|Cancel|Edit comment)$/ })
    ).toHaveCount(0);

    await writeComment(page, 'Plumber says the valve is worn');
    await expect(wornRow).toHaveText(/^\d{1,2} [A-Z][a-z]{2}.*Plumber says the valve is worn$/);
    await writeComment(page, 'Valve ordered');
    await page.reload();
    await expect(rows).toHaveText([/Valve ordered/, /Plumber says the valve is worn/]);

    await orderedRow.getByText('Valve ordered').click();
    await expect(field).toHaveValue('Valve ordered');
    await field.fill('Valve ordered, arrives Friday');
    await field.press('Escape');
    await expect(orderedRow).toHaveText(/^\d{1,2} [A-Z][a-z]{2}.*Valve ordered, arrives Friday$/);

    await orderedRow.getByText('Valve ordered').click();
    await field.fill('');
    await field.press('Escape');
    await expect(orderedRow).toContainText('Valve ordered, arrives Friday');

    await wornRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(wornRow).toBeVisible();
    await wornRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(rows).toHaveText([/Valve ordered, arrives Friday/]);
    await page.reload();
    await expect(rows).toHaveText([/Valve ordered, arrives Friday/]);

    await leaveNotesPage(page);
    await expect(notesRow(page)).toHaveAccessibleName('Notes, None, 1 comment');
    await openHistory(page);
    const commentEntries = entries.filter({
      has: page.getByRole('button', { name: /, Comment$/ }),
    });
    await expect(commentEntries.filter({ hasText: 'Valve ordered' })).toHaveText([
      /\d+:\d\dValve ordered, arrives FridayEdited/,
      /\d+:\d\dValve ordered.*Added/,
    ]);
    await expect(entries.filter({ hasText: 'Plumber says the valve is worn' })).toHaveText([
      /\d+:\d\d.*Deleted/,
      /\d+:\d\d.*Added/,
    ]);
    await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Tasks' }).click();
    await expect(entries).toHaveCount(4);

    expect(await readCommentEvents(page)).toEqual([
      { taskId, eventType: 'added', old: null, new: 'Plumber says the valve is worn' },
      { taskId, eventType: 'added', old: null, new: 'Valve ordered' },
      {
        taskId,
        eventType: 'edited',
        old: 'Valve ordered',
        new: 'Valve ordered, arrives Friday',
      },
      { taskId, eventType: 'deleted', old: 'Plumber says the valve is worn', new: null },
    ]);
  });

  test('saves a comment once after its first answer is lost, and leaves an empty new comment unsaved', async ({
    page,
  }) => {
    const rows = commentRows(page);

    await createAccount(page, 'comments-lost@example.com');
    await addAndOpenTask(page, 'Fix sink');
    await openNotesPage(page);
    await loseNextResponse(page, '**/rpc/taskComments/**');
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await commentField(page).fill('Called the plumber');
    await expect(page.getByText('Your comment is not saved yet. Trying again…')).toBeVisible();
    await expect(page.getByText('Your comment is not saved yet. Trying again…')).toBeHidden({
      timeout: 15_000,
    });
    await commentField(page).press('Escape');
    await expect(rows).toHaveText([/^\d{1,2} [A-Z][a-z]{2}.*Called the plumber$/]);

    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await expect(rows).toHaveCount(2);
    await commentField(page).press('Escape');
    await expect(rows).toHaveText([/Called the plumber/]);
    await page.reload();
    await expect(rows).toHaveText([/Called the plumber/]);
    expect(await readCommentEvents(page)).toHaveLength(1);
  });

  test('leaves a comment deleted right after it was added out of History, and keeps comments readable on a Done and an archived task', async ({
    page,
  }) => {
    const comments = page.getByRole('group', { name: 'Comments' });
    const rows = commentRows(page);
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this comment?' });

    await createAccount(page, 'comments-locked@example.com');
    await addAndOpenTask(page, 'Fix sink');
    const taskId = page.url().split('/tasks/')[1] ?? '';
    await openNotesPage(page);
    await writeComment(page, 'Called the plumber');
    await writeComment(page, 'Temporary note');
    await rows
      .filter({ hasText: 'Temporary note' })
      .getByRole('button', { name: 'Delete comment' })
      .click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(rows).toHaveText([/Called the plumber/]);
    await leaveNotesPage(page);
    await openHistory(page);
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Called the plumber' })
    ).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Temporary note' })).toHaveCount(0);

    await page.goto(`/tasks/${taskId}`);
    await completeAllSteps(page, 'Ready');
    await expect(page.getByText('Done, read-only')).toBeVisible();
    await openNotesPage(page);
    await expect(rows).toHaveText([/Called the plumber/]);
    await expect(comments.getByRole('button')).toHaveCount(0);
    await rows.getByText('Called the plumber').click();
    await expect(commentField(page)).toHaveCount(0);

    await leaveNotesPage(page);
    await chooseInEditorMenu(page, 'Archive task');
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await openNotesPage(page);
    await expect(rows).toHaveText([/Called the plumber/]);
    await expect(comments.getByRole('button')).toHaveCount(0);
  });
});
