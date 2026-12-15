import { fillNewAccount } from './_fixtures/account';
import { readCommentsLayout } from './_fixtures/comment-layout';
import { addAndOpenTask, completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task comments', () => {
  test('adds two comments, edits one, deletes the other, and finds the result after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const addButton = comments.getByRole('button', { name: 'Add comment' });
    const rows = comments.getByRole('listitem');
    const wornRow = rows.filter({ hasText: 'Plumber says the valve is worn' });
    const boughtRow = rows.filter({ hasText: 'Bought a new valve' });
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this comment?' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await expect(comments.getByText('No comments yet.')).toBeVisible();

    await addButton.click();
    await expect(comments.getByText('Enter a comment.')).toBeVisible();

    await newComment.fill('Plumber says the valve is worn');
    await addButton.click();
    await expect(wornRow).toBeVisible();
    await newComment.fill('Bought a new valve');
    await newComment.press('Enter');
    await expect(rows).toHaveText([/Bought a new valve/, /Plumber says the valve is worn/]);
    await expect(newComment).toHaveValue('');
    await expect(newComment).toBeFocused();

    await wornRow.getByRole('button', { name: 'Edit comment' }).click();
    await comments.getByRole('textbox', { name: 'Comment text' }).fill('');
    await comments.getByRole('button', { name: 'Save comment' }).click();
    await expect(comments.getByText('Enter a comment.')).toBeVisible();
    await comments
      .getByRole('textbox', { name: 'Comment text' })
      .fill('Plumber says the valve is old');
    await comments.getByRole('button', { name: 'Save comment' }).click();
    const oldRow = rows.filter({ hasText: 'Plumber says the valve is old' });
    await expect(oldRow).toBeVisible();

    await oldRow.getByRole('button', { name: 'Edit comment' }).click();
    await comments.getByRole('textbox', { name: 'Comment text' }).fill('Changed my mind');
    await comments.getByRole('textbox', { name: 'Comment text' }).press('Escape');
    await expect(oldRow).toBeVisible();

    await boughtRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(boughtRow).toBeVisible();
    await boughtRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(rows).toHaveText([/Plumber says the valve is old/]);

    await page.reload();
    await expect(rows).toHaveText([/Plumber says the valve is old/]);

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(newComment).toBeEditable();
    await expect(oldRow.getByRole('button', { name: 'Edit comment' })).toBeEnabled();
    await newComment.fill('Valve replaced');
    await addButton.click();
    await expect(rows).toHaveText([/Valve replaced/, /Plumber says the valve is old/]);

    await page.route('**/rpc/taskComments/add', route => route.abort(), { times: 1 });
    await newComment.fill('Called the landlord');
    await addButton.click();
    await expect(
      comments.getByText(
        'The server did not confirm the new comment. Open the task again to check.'
      )
    ).toBeVisible();
    await expect(newComment).toHaveValue('Called the landlord');

    await openHistory(page);
    const entries = page.getByRole('listitem');
    await expect(
      entries.filter({ hasText: 'Plumber says the valve is old' }).filter({ hasText: 'Comment' })
    ).toContainText('Edited · was “Plumber says the valve is worn”');
    await expect(
      entries.filter({ hasText: 'Bought a new valve' }).filter({ hasText: 'Comment' })
    ).toContainText('Deleted');
  });

  test('keeps the comment parts apart and inside the editor at desktop and phone sizes', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments-layout@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const addButton = comments.getByRole('button', { name: 'Add comment' });
    const laidOut = {
      isPageInsideScreenWidth: true,
      arePartsInsideEditor: true,
      arePartsApart: true,
      areActionsOnDateLine: true,
      isEachTextInsideItsRow: true,
      areEditButtonsSideBySide: true,
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await newComment.fill('Plumber says the valve is worn');
    await addButton.click();
    await newComment.fill('Bought a new valve');
    await addButton.click();
    await expect(comments.getByRole('listitem')).toHaveCount(2);

    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);

    await newComment.fill('x'.repeat(600));
    await addButton.click();
    await expect(comments.getByRole('listitem')).toHaveCount(3);
    await comments
      .getByRole('listitem')
      .filter({ hasText: 'Bought a new valve' })
      .getByRole('button', { name: 'Edit comment' })
      .click();
    await comments.getByRole('textbox', { name: 'Comment text' }).fill('');
    await comments.getByRole('button', { name: 'Save comment' }).click();
    await page.route('**/rpc/taskComments/edit', route => route.abort(), { times: 1 });
    await comments
      .getByRole('textbox', { name: 'Comment text' })
      .fill('Bought a new valve on Friday');
    await comments.getByRole('button', { name: 'Save comment' }).click();
    await expect(
      comments.getByText(
        'The server did not confirm your edit. Save again to make sure it is kept.'
      )
    ).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
  });

  test('handles a comment and a task deleted in another tab', async ({ page, context }) => {
    const account = {
      name: 'Ada',
      email: 'comments-elsewhere@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const notFound = comments.getByText('This comment or its task could not be found.');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await comments.getByLabel('New comment').fill('Plumber says the valve is worn');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await comments.getByLabel('New comment').fill('Bought a new valve');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByRole('listitem')).toHaveCount(2);

    const other = await context.newPage();
    await other.goto('/tasks');
    await other.getByRole('link', { name: 'Fix sink', exact: true }).click();
    const otherComments = other.getByRole('group', { name: 'Comments' });
    for (const text of ['Bought a new valve', 'Plumber says the valve is worn']) {
      await otherComments
        .getByRole('listitem')
        .filter({ hasText: text })
        .getByRole('button', { name: 'Delete comment' })
        .click();
      await other
        .getByRole('dialog', { name: 'Delete this comment?' })
        .getByRole('button', { name: 'Delete' })
        .click();
    }
    await expect(otherComments.getByText('No comments yet.')).toBeVisible();

    const bought = comments.getByRole('listitem').filter({ hasText: 'Bought a new valve' });
    await bought.getByRole('button', { name: 'Delete comment' }).click();
    await page
      .getByRole('dialog', { name: 'Delete this comment?' })
      .getByRole('button', { name: 'Delete' })
      .click();
    await expect(bought).toHaveCount(0);

    await comments.getByRole('listitem').getByRole('button', { name: 'Edit comment' }).click();
    await comments.getByRole('textbox', { name: 'Comment text' }).fill('Plumber says it is old');
    await comments.getByRole('button', { name: 'Save comment' }).click();
    await expect(notFound).toBeVisible();
    await expect(comments.getByRole('textbox', { name: 'Comment text' })).toHaveValue(
      'Plumber says it is old'
    );
    await comments.getByRole('button', { name: 'Cancel' }).click();

    await other.getByRole('button', { name: 'Delete task' }).click();
    await other
      .getByRole('dialog', { name: 'Delete this task?' })
      .getByRole('button', { name: 'Delete' })
      .click();
    await comments.getByLabel('New comment').fill('Valve replaced');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(notFound).toBeVisible();
    await expect(comments.getByLabel('New comment')).toHaveValue('Valve replaced');
  });
});
