import {
  chooseFromAccountMenu,
  endAccountSessions,
  fillNewAccount,
  fillSignIn,
} from './_fixtures/account';
import { isSignInFormLaidOut } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('session expiry', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('returns to sign-in when the session expires, refuses a wrong password, fits each screen size, and keeps the typed title', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'expiry@example.com', password: 'a-long-test-password' };
    const signInHeading = page.getByRole('heading', { name: 'Sign in' });
    const titleField = page.getByLabel('Task title');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await page.goto('/tasks');
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await titleField.fill('Call the bank');

    await expect(titleField).toHaveValue('Call the bank');

    await endAccountSessions(new URL(page.url()).origin, account);

    await expect(signInHeading).toBeHidden();

    await titleField.press('Enter');

    await expect(signInHeading).toBeVisible();
    await expect(page).toHaveURL('/tasks');
    await expect(page.getByRole('link', { name: 'Create an account' })).toBeHidden();

    expect(await isSignInFormLaidOut(page)).toBe(true);

    await page.setViewportSize({ width: 390, height: 844 });

    expect(await isSignInFormLaidOut(page)).toBe(true);

    await fillSignIn(page, { ...account, password: 'a-wrong-password' });
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    const signInForm = page.getByRole('form', { name: 'Sign in' });
    await expect(signInForm.getByRole('alert')).toHaveText('The email or password is wrong.');
    await expect(signInHeading).toBeVisible();

    await page.setViewportSize({ width: 360, height: 680 });

    expect(await isSignInFormLaidOut(page)).toBe(true);

    await page.setViewportSize({ width: 375, height: 660 });

    expect(await isSignInFormLaidOut(page)).toBe(true);

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(signInHeading).toBeHidden();
    await expect(titleField).toHaveValue('Call the bank');

    await titleField.press('Enter');

    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
  });

  test('returns to sign-in from the task editor and keeps the changed title', async ({ page }) => {
    const account = { name: 'Lin', email: 'editor@example.com', password: 'a-long-test-password' };
    const signInHeading = page.getByRole('heading', { name: 'Sign in' });
    const editorTitle = page.getByLabel('Title', { exact: true });
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await addAndOpenTask(page, 'Call the bank');
    await expect(editorTitle).toHaveValue('Call the bank');

    await endAccountSessions(new URL(page.url()).origin, account);
    await editorTitle.fill('Call the bank today');

    await expect(signInHeading).toBeVisible();

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(signInHeading).toBeHidden();
    await expect(editorTitle).toHaveValue('Call the bank today');
  });

  test('opens the normal sign-in screen in every tab after a chosen sign-out', async ({
    page,
    context,
  }) => {
    const account = { name: 'Kai', email: 'chosen@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    const otherTab = await context.newPage();
    await otherTab.goto('/');
    await expect(otherTab.getByText('No tasks yet.')).toBeVisible();

    await chooseFromAccountMenu(otherTab, 'Sign out');

    await expect(otherTab).toHaveURL('/sign-in');
    await page.bringToFront();
    await expect(page).toHaveURL('/sign-in');
    await expect(page.getByRole('link', { name: 'Create an account' })).toBeVisible();
  });
});
