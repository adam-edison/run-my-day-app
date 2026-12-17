import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { isInsideScreen } from './_fixtures/boxes';
import { isSignInFormLaidOut } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('a task editor change refused with 401', () => {
  test.use({ viewport: { width: 393, height: 659 } });

  test('is saved after signing in again, through a reload of the sign-in page', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'refused-save@example.com',
      password: 'a-long-test-password',
    };
    const editorTitle = page.getByLabel('Title', { exact: true });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await addAndOpenTask(page, 'Call the bank');
    await expect(editorTitle).toHaveValue('Call the bank');
    const editorAddress = new URL(page.url()).pathname;

    await context.clearCookies();
    const refusedSave = page.waitForResponse('**/rpc/tasks/update');
    await editorTitle.press('End');
    await editorTitle.pressSequentially(' today');

    expect((await refusedSave).status()).toBe(401);
    await expect(page).toHaveURL('/sign-in');
    expect(await isSignInFormLaidOut(page)).toBe(true);

    await page.setViewportSize({ width: 393, height: 659 });

    expect(await isSignInFormLaidOut(page)).toBe(true);

    await page.reload();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL(editorAddress);
    await expect(editorTitle).toHaveValue('Call the bank today');
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect(await isInsideScreen(page, editorTitle)).toBe(true);

    await page.reload();

    await expect(editorTitle).toHaveValue('Call the bank today');

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(
      page.getByRole('link', { name: 'Call the bank today', exact: true })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toHaveCount(0);
  });
});
