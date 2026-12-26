import { endAccountSessions, fillNewAccount, fillSignIn } from './_fixtures/account';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments after an expired session', () => {
  test('keeps an open comment edit and a typed new comment through signing in again', async ({
    page,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments-expiry@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const editField = comments.getByRole('textbox', { name: 'Comment text' });
    const signInForm = page.getByRole('form', { name: 'Sign in' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix sink');
    await newComment.fill('Plumber says the valve is worn');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByRole('listitem')).toHaveCount(1);

    await newComment.fill('Bought a new valve');
    await comments.getByRole('button', { name: 'Edit comment' }).click();
    await editField.fill('Plumber says the valve is old');
    await endAccountSessions(baseURL ?? '', account);
    await comments.getByRole('button', { name: 'Save' }).click();

    await expect(signInForm).toBeVisible();
    await fillSignIn(page, account);
    await signInForm.getByRole('button', { name: 'Sign in' }).click();

    await expect(editField).toHaveValue('Plumber says the valve is old');
    await expect(newComment).toHaveValue('Bought a new valve');
    await comments.getByRole('button', { name: 'Save' }).click();
    await expect(editField).toHaveCount(0);
    await expect(comments.getByText('Plumber says the valve is old')).toBeVisible();
  });

  test('keeps a new comment sent after the session expired through signing in again', async ({
    page,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments-add-expiry@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const signInForm = page.getByRole('form', { name: 'Sign in' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix sink');
    await newComment.fill('Bought a new valve');
    await endAccountSessions(baseURL ?? '', account);
    await comments.getByRole('button', { name: 'Add comment' }).click();

    await expect(signInForm).toBeVisible();
    await fillSignIn(page, account);
    await signInForm.getByRole('button', { name: 'Sign in' }).click();

    await expect(newComment).toHaveValue('Bought a new valve');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByRole('listitem')).toHaveText([/Bought a new valve/]);
  });
});
