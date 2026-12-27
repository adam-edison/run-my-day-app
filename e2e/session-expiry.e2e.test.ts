import { chooseFromAccountMenu, fillNewAccount, fillSignIn } from './_fixtures/account';
import { isSignInFormLaidOut } from './_fixtures/layout';
import { readServerTasks } from './_fixtures/offline';
import { addAndOpenTask, openAddWindow, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('session expiry', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('opens the sign-in page, refuses a wrong password, fits the screen, and sends the task saved on the device after signing in', async ({
    page,
    context,
  }) => {
    const account = { name: 'Ada', email: 'expiry@example.com', password: 'a-long-test-password' };
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await page.goto('/tasks');
    const addWindow = await openAddWindow(page);
    await addWindow.getByLabel('Task title').fill('Call the bank');

    await context.clearCookies();
    await addWindow.getByLabel('Task title').press('Enter');

    await expect(page).toHaveURL('/sign-in');
    await expect(page.getByRole('link', { name: 'Create an account' })).toBeVisible();
    expect(await isSignInFormLaidOut(page)).toBe(true);

    await fillSignIn(page, { ...account, password: 'a-wrong-password' });
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByRole('alert')).toHaveText('The email or password is wrong.');

    expect(await isSignInFormLaidOut(page)).toBe(true);

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/tasks');
    await expect(addWindow).toBeHidden();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title))
      .toEqual(['Call the bank']);
  });

  test('saves the editor change refused with 401 after a reload of the sign-in page and a new sign-in', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Lin',
      email: 'expired-editor@example.com',
      password: 'a-long-test-password',
    };
    const editorTitle = page.getByLabel('Title', { exact: true });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await addAndOpenTask(page, 'Call the bank');
    await expect(editorTitle).toHaveValue('Call the bank');
    const editorAddress = new URL(page.url()).pathname;

    await context.clearCookies();
    const refusedSave = page.waitForResponse('**/rpc/tasks/update');
    await editorTitle.fill('Call the bank today');

    expect((await refusedSave).status()).toBe(401);
    await expect(page).toHaveURL('/sign-in');

    await page.reload();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL(editorAddress);
    await expect(editorTitle).toHaveValue('Call the bank today');
    await expect(page.getByText('Saved')).toBeVisible();

    await page.reload();

    await expect(editorTitle).toHaveValue('Call the bank today');
  });

  test('returns to the settings with the chosen day start and saves it', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Kim',
      email: 'expired-settings@example.com',
      password: 'a-long-test-password',
    };
    const dayStartsAt = page.getByRole('button', { name: 'Day starts at' });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await chooseFromAccountMenu(page, 'Settings');
    await page.getByRole('link', { name: /^Day and time/ }).click();
    await expect(dayStartsAt).toContainText('04:00');

    await context.clearCookies();
    await dayStartsAt.click();
    await page.getByRole('menuitem', { name: '06:00', exact: true }).click();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/settings/day-and-time');
    await expect(dayStartsAt).toContainText('06:00');
    await expect(page.getByText('Saving…')).toHaveCount(0);

    await page.reload();

    await expect(dayStartsAt).toContainText('06:00');
  });

  test('sends the task captured before the session expired after signing in', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Sam',
      email: 'expired-capture@example.com',
      password: 'a-long-test-password',
    };
    const dialog = page.getByRole('dialog', { name: 'Add a task' });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    const lastStartRequest = page.waitForResponse('**/rpc/dayAndTime/save');
    await page.getByRole('button', { name: 'Create account' }).click();
    await lastStartRequest;
    await openPlan(page);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await dialog.getByLabel('Task title').fill('Call the dentist');

    await context.clearCookies();
    await dialog.getByLabel('Task title').press('Enter');

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByRole('link', { name: 'Call the dentist', exact: true })).toBeVisible();
    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title))
      .toEqual(['Call the dentist']);
  });
});
