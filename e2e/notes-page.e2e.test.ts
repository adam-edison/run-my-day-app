import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import {
  commentField,
  commentRows,
  expectSavedNotes,
  leaveNotesPage,
  notesField,
  notesRow,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { chooseImage, drawImageFile, isImageShown } from './_fixtures/task-images';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the Notes page', () => {
  test('shows the name of the task, its notes, and its comments, and the Notes row follows the first line and the comment count', async ({
    page,
  }) => {
    await createAccount(page, 'notes-page-row@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await expect(notesRow(page)).toHaveAccessibleName('Notes, None, 0 comments');

    await openNotesPage(page);
    await expect(page.getByText('Fix the sink', { exact: true }).last()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Notes and comments' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Notes', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Comments', exact: true })).toBeVisible();
    await expect(page.getByText('No comments yet.')).toBeVisible();

    await notesField(page).fill('Buy a new valve\nCall the plumber');
    await notesField(page).press('Escape');
    await writeComment(page, 'Valve ordered');
    await expectSavedNotes(page, 'Buy a new valve');
    await expect(page.getByRole('button', { name: /^(Edit|Save)/ })).toHaveCount(0);
    await leaveNotesPage(page);

    await expect(notesRow(page)).toHaveAccessibleName('Notes, Buy a new valve, 1 comment');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(notesRow(page)).toHaveAccessibleName('Notes, None, 1 comment');
  });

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

  test('starts a new comment with the image in it when no comment is open', async ({ page }) => {
    await createAccount(page, 'notes-page-image@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);

    const valve = await drawImageFile(page, 'valve.png', 'image/png');
    await chooseImage(page, page.getByRole('button', { name: 'Add image to the comment' }), valve);

    await expect(commentRows(page)).toHaveCount(1);
    await expect.poll(() => isImageShown(commentRows(page).first(), 'valve')).toBe(true);
  });

  test('keeps all the text of a comment when the app is opened again while its box is still open', async ({
    page,
  }) => {
    await createAccount(page, 'notes-page-reload@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await expect(commentField(page)).toBeFocused();
    const saved = page.waitForResponse('**/rpc/taskComments/add');
    await commentField(page).pressSequentially('The valve is worn');
    await saved;

    await page.reload();

    await expect(commentRows(page)).toHaveCount(1);
    await expect(commentRows(page).getByText('The valve is worn')).toBeVisible();
  });

  test('gives an emptied comment its last text back, and shows a failed save under the top bar while the name of the task stays', async ({
    page,
  }) => {
    const message = page.getByText('Your comment is not saved yet. Trying again…');
    const back = page.getByRole('button', { name: 'Back to the task' });
    await createAccount(page, 'notes-page-failed@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await writeComment(page, 'Valve ordered');

    await commentRows(page).getByText('Valve ordered').click();
    await commentField(page).fill('');
    await commentField(page).press('Escape');
    await expect(commentRows(page).getByText('Valve ordered')).toBeVisible();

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

    await page.unroute('**/rpc/taskComments/**');
    await expect(message).toBeHidden({ timeout: 20_000 });
    await expect(commentRows(page).getByText('Valve arrives Friday')).toBeVisible();
  });
});
