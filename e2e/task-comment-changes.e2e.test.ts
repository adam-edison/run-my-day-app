import { fillNewAccount } from './_fixtures/account';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task comments changed on another device', () => {
  test('handles a comment deleted and the task made Done on another device', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'comments-elsewhere@example.com',
      password: 'a-long-test-password',
    };
    const csrf = { 'X-CSRF-Token': 'orpc' };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const rows = comments.getByRole('listitem');
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this comment?' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await expect(comments.getByText('No comments yet.')).toBeVisible();
    const taskId = page.url().split('/tasks/')[1] ?? '';
    const path = `/api/tasks/${taskId}/comments`;
    await newComment.fill('Plumber says the valve is worn');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(rows).toHaveCount(1);
    await newComment.fill('Bought a new valve');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(rows).toHaveCount(2);

    const list = await page.request.get(path, { headers: csrf });
    const [bought] = await list.json();
    await page.request.delete(`${path}/${bought.id}`, { headers: csrf, failOnStatusCode: true });
    const boughtRow = rows.filter({ hasText: 'Bought a new valve' });
    await boughtRow.getByRole('button', { name: 'Delete comment' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(boughtRow).toHaveCount(0);
    await expect(comments.getByRole('alert')).toHaveCount(0);

    await page.request.post(`/api/tasks/${taskId}/complete`, {
      headers: csrf,
      failOnStatusCode: true,
    });
    await newComment.fill('Valve replaced');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(
      comments.getByText(
        'This task is now Done, Canceled, or Archived, so its comments cannot change.'
      )
    ).toBeVisible();
    await expect(newComment).toHaveValue('Valve replaced');
  });
});
