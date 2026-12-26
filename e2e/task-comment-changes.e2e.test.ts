import { blockChangeStream } from './_fixtures/change-stream';
import { fillNewAccount } from './_fixtures/account';
import { commentField, openNotesPage, writeComment } from './_fixtures/notes-page';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments changed on another device', () => {
  test('handles a comment deleted and the task made Done on another device', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'comments-elsewhere@example.com',
      password: 'a-long-test-password',
    };
    const csrf = { 'X-CSRF-Token': 'orpc' };
    const comments = page.getByRole('group', { name: 'Comments' });
    const rows = comments.getByRole('listitem');
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this comment?' });

    await blockChangeStream(page);
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix sink');
    const taskId = page.url().split('/tasks/')[1] ?? '';
    await openNotesPage(page);
    await expect(comments.getByText('No comments yet.')).toBeVisible();
    const path = `/api/tasks/${taskId}/comments`;
    await writeComment(page, 'Plumber says the valve is worn');
    await writeComment(page, 'Bought a new valve');
    await expect(rows).toHaveCount(2);

    await expect(async () => {
      const list = await page.request.get(path, { headers: csrf, failOnStatusCode: true });
      expect(await list.json()).toHaveLength(2);
    }).toPass();
    const list = await page.request.get(path, { headers: csrf, failOnStatusCode: true });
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
    await comments.getByRole('button', { name: 'Add comment', exact: true }).click();
    await commentField(page).fill('Valve replaced');
    await expect(
      page.getByText('This task is now Done, Canceled, or Archived, so its comments cannot change.')
    ).toBeVisible();
    await expect(commentField(page)).toHaveValue('Valve replaced');
  });
});
