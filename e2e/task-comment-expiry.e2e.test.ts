import { createAccount, endAccountSessions, fillSignIn } from './_fixtures/account';
import { commentField, commentRows, openNotesPage, writeComment } from './_fixtures/notes-page';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments after an expired session', () => {
  test('keeps a changed comment through signing in again, and saves it', async ({
    page,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments-expiry@example.com',
      password: 'a-long-test-password',
    };
    const rows = commentRows(page);
    const signInForm = page.getByRole('form', { name: 'Sign in' });

    await createAccount(page, account.email);
    await addAndOpenTask(page, 'Fix sink');
    await openNotesPage(page);
    await writeComment(page, 'Plumber says the valve is worn');
    await endAccountSessions(baseURL ?? '', account);
    await rows.getByText('Plumber says the valve is worn').click();
    await commentField(page).fill('Plumber says the valve is old');

    await expect(signInForm).toBeVisible();
    await fillSignIn(page, account);
    await signInForm.getByRole('button', { name: 'Sign in' }).click();
    await expect(rows).toHaveText([/Plumber says the valve is old/]);

    await page.reload();
    await expect(rows).toHaveText([/Plumber says the valve is old/]);
  });

  test('keeps a new comment typed after the session expired through signing in again, and saves it once', async ({
    page,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments-add-expiry@example.com',
      password: 'a-long-test-password',
    };
    const rows = commentRows(page);
    const signInForm = page.getByRole('form', { name: 'Sign in' });

    await createAccount(page, account.email);
    await addAndOpenTask(page, 'Fix sink');
    await openNotesPage(page);
    await endAccountSessions(baseURL ?? '', account);
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await commentField(page).fill('Bought a new valve');

    await expect(signInForm).toBeVisible();
    await fillSignIn(page, account);
    await signInForm.getByRole('button', { name: 'Sign in' }).click();
    await expect(rows).toHaveText([/^[A-Z][a-z]{2} \d{1,2}.*Bought a new valve/]);

    await page.reload();
    await expect(rows).toHaveText([/Bought a new valve/]);
  });
});
