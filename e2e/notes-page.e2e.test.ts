import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import {
  commentField,
  commentRows,
  notesField,
  notesRow,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the Notes page', () => {
  test('goes back to the task page with its unsaved changes with the Back button of the browser', async ({
    page,
  }) => {
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await createAccount(page, 'notes-page-back@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await title.fill('Fix the kitchen sink');
    await openNotesPage(page);
    await notesField(page).fill('Buy a new valve');
    await page.goBack();

    await expect(title).toHaveValue('Fix the kitchen sink');
    await expect(notesRow(page)).toHaveAccessibleName('Notes, Buy a new valve, 0 comments');
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('asks before it deletes a saved new comment with the first press, while its box is still open', async ({
    page,
  }) => {
    await createAccount(page, 'notes-open-delete@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    const saved = page.waitForResponse('**/rpc/taskComments/add');
    await commentField(page).pressSequentially('The new valve');
    await saved;

    await page.getByRole('button', { name: 'Delete comment' }).click();
    const question = page.getByRole('dialog', { name: 'Delete this comment?' });
    await expect(question).toBeVisible();
    await question.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('No comments yet.')).toBeVisible();
  });

  test('shows a failed save under the top bar while the name of the task stays', async ({
    page,
  }) => {
    const message = page.getByText('Your comment is not saved yet. Trying again…');
    const back = page.getByRole('button', { name: 'Back to the task' });
    await createAccount(page, 'notes-page-failed@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await writeComment(page, 'Valve ordered');

    await page.route('**/rpc/taskComments/**', route => route.abort('internetdisconnected'));
    await commentRows(page).getByText('Valve ordered').click();
    await commentField(page).fill('Valve arrives Friday');
    await commentField(page).press('Escape');
    await expect(message).toBeVisible();
    await expect(page.getByText('Fix the sink', { exact: true }).last()).toBeVisible();
    const backBox = await readBox(back);
    const messageBox = await readBox(message);
    expect(messageBox.y).toBeGreaterThanOrEqual(backBox.y + backBox.height);
    expect(messageBox.y).toBeLessThan(backBox.y + backBox.height + 60);
  });
});
