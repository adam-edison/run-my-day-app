import { endAccountSessions, fillNewAccount, fillSignIn } from './_fixtures/account';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task comments after an expired session', () => {
  test('keeps a typed new comment and an open comment edit through signing in again', async ({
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

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await newComment.fill('Plumber says the valve is worn');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByRole('listitem')).toHaveCount(1);

    await newComment.fill('Bought a new valve');
    await comments.getByRole('button', { name: 'Edit comment' }).click();
    await comments
      .getByRole('textbox', { name: 'Comment text' })
      .fill('Plumber says the valve is old');
    await endAccountSessions(baseURL ?? '', account);
    await comments.getByRole('button', { name: 'Save comment' }).click();

    await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
    await fillSignIn(page, account);
    await page
      .getByRole('form', { name: 'Sign in' })
      .getByRole('button', { name: 'Sign in' })
      .click();

    await expect(comments.getByRole('textbox', { name: 'Comment text' })).toHaveValue(
      'Plumber says the valve is old'
    );
    await expect(newComment).toHaveValue('Bought a new valve');
    await comments.getByRole('button', { name: 'Save comment' }).click();
    await expect(comments.getByText('Plumber says the valve is old')).toBeVisible();
  });
});
