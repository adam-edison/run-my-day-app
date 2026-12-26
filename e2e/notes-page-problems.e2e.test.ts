import { createAccount, endAccountSessions, fillSignIn } from './_fixtures/account';
import { readToastGaps } from './_fixtures/toast-gaps';
import {
  commentField,
  commentRows,
  leaveNotesPage,
  notesField,
  openNotesPage,
} from './_fixtures/notes-page';
import { addTask } from './_fixtures/routine-run';
import { openTask } from './_fixtures/step-groups';
import { chooseImage, drawImageFile, isImageShown } from './_fixtures/task-images';
import { addAndOpenTask, completeTaskThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('comments and notes that change while their box is open', () => {
  test('puts an image into the new comment that is being written, also after its text is saved', async ({
    page,
  }) => {
    await createAccount(page, 'notes-open-image@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    const saved = page.waitForResponse('**/rpc/taskComments/add');
    await commentField(page).pressSequentially('The new valve');
    await saved;

    const valve = await drawImageFile(page, 'valve.png', 'image/png');
    await chooseImage(page, page.getByRole('button', { name: 'Add image to the comment' }), valve);

    await expect.poll(() => isImageShown(commentRows(page).first(), 'valve')).toBe(true);
    await expect(commentRows(page)).toHaveCount(1);
    await expect(commentRows(page).getByText('The new valve')).toBeVisible();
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

  test('shows open notes as formatted text when the task is completed on another device', async ({
    page,
  }) => {
    await createAccount(page, 'notes-open-done@example.com');
    const task = await addTask(page, {
      title: 'Fix the sink',
      status: 'ready',
      notes: 'Turn the **water** off',
    });
    await openTask(page, task);
    await openNotesPage(page);
    await page.getByRole('region', { name: 'Notes' }).click();
    await expect(notesField(page)).toBeFocused();

    await completeTaskThroughApi(page, task.id);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(notesField(page)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Notes' })).toHaveText('Turn the water off');
  });

  test('keeps the message of a comment that is not saved on the screen during each new try', async ({
    page,
  }) => {
    const message = 'Your comment is not saved yet. Trying again…';
    let isFailing = true;
    await createAccount(page, 'notes-open-retry@example.com');
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await page.route('**/rpc/taskComments/add', async route => {
      await new Promise(resolve => setTimeout(resolve, 600));
      await (isFailing ? route.fulfill({ status: 500, body: '{}' }) : route.continue());
    });
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await commentField(page).fill('The new valve');
    await expect(page.getByText(message)).toBeVisible();

    const secondTry = page.waitForResponse('**/rpc/taskComments/add');
    const gaps = readToastGaps(page, message);
    await secondTry;
    expect(await gaps).toBe(0);

    isFailing = false;
    await expect(page.getByText(message)).toBeHidden({ timeout: 15_000 });
    await expect(commentRows(page)).toHaveText([/The new valve/]);
  });

  test('keeps an empty title and its notes through signing in again from the Notes page', async ({
    page,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'notes-open-expiry@example.com',
      password: 'a-long-test-password',
    };
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    const signInForm = page.getByRole('form', { name: 'Sign in' });
    await createAccount(page, account.email);
    await addAndOpenTask(page, 'Fix the sink');
    await title.fill('');
    await expect(page.getByText('Enter a title.')).toBeVisible();
    await openNotesPage(page);
    await notesField(page).fill('Turn the water off');
    await notesField(page).press('Escape');
    await endAccountSessions(baseURL ?? '', account);
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await commentField(page).fill('The new valve');

    await expect(signInForm).toBeVisible();
    await fillSignIn(page, account);
    await signInForm.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('region', { name: 'Notes' })).toHaveText('Turn the water off');
    await leaveNotesPage(page);
    await expect(title).toHaveValue('');
    await expect(page.getByText('Enter a title.')).toBeVisible();
  });
});
