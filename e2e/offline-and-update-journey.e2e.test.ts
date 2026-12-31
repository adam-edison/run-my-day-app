import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { keptRunControls } from './_fixtures/kept-run';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import {
  openAppWithServiceWorker,
  openSignedInAppWithServiceWorker,
  READ_WAITING_WORKER,
  stubLowestSupportedVersion,
  waitForUpdateBar,
} from './_fixtures/service-worker';
import { checkScreen } from './_fixtures/screen-fit';
import { readTaskTitlesThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { publishNewServiceWorkerBuild } from './_fixtures/web-build';

test.use({ isWebBuildCopied: true });

test('the device keeps a run for its account, opens the app without a network, and reloads it into a new build', async ({
  page,
  context,
  webDirectory,
}) => {
  test.setTimeout(90_000);
  const account = {
    name: 'Ada',
    email: 'offline-journey@example.com',
    password: 'a-long-test-password',
  };
  const { current, minimize, runBar } = keptRunControls(page);
  const badge = page.getByRole('button', { name: /^Offline/ });
  const reasons = page.getByRole('dialog', { name: 'Offline' });
  const areas = page.getByRole('tablist', { name: 'Areas' });

  await test.step('a run stays through a sign-out, and another account does not see it', async () => {
    await createAccount(page, account.email);
    await addRoutine(page, 'Morning routine', [await addTask(page, { title: 'Shower' })]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await minimize.click();
    await chooseFromAccountMenu(page, 'Sign out');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await createAccount(page, 'offline-journey-other@example.com');
    await page.getByRole('tab', { name: 'Tasks' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await expect(runBar).toHaveCount(0);
    await chooseFromAccountMenu(page, 'Sign out');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(runBar).toContainText('Shower');
  });

  await test.step('the badge appears when the network drops, and leaves when it returns', async () => {
    await openSignedInAppWithServiceWorker(page);
    await context.setOffline(true);
    await expect(badge).toBeVisible();
    await context.setOffline(false);
    await expect(badge).toBeHidden({ timeout: 10_000 });
  });

  await checkScreen(page, 'the app opens again without a network', async () => {
    await page.reload();
    await expect(areas).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(badge).toBeVisible();
    await expect(areas).toBeVisible();
  });

  await checkScreen(page, 'the reasons under the badge', async () => {
    await badge.click();
    await expect(reasons.getByRole('listitem')).toHaveText([
      'This device lost the network connection.',
    ]);
  });
  await page.keyboard.press('Escape');
  await expect(reasons).toBeHidden();

  await test.step('a change made without a network reaches the server later', async () => {
    await page.getByRole('tab', { name: 'Plan' }).click();
    await page.getByRole('tab', { name: 'Tasks' }).click();
    await page.getByRole('link', { name: 'Shower', exact: true }).click();
    await page.getByLabel('Title', { exact: true }).fill('Cold shower');
    await expect(page.getByText(/^Saved on this device\./)).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('link', { name: 'Cold shower', exact: true })).toBeVisible();
    await context.setOffline(false);
    await expect
      .poll(() => readTaskTitlesThroughApi(page).catch(() => []))
      .toEqual(['Cold shower']);
  });

  await test.step('a change after the session ends is saved after signing in again', async () => {
    const title = page.getByLabel('Title', { exact: true });
    await expect(badge).toBeHidden({ timeout: 10_000 });
    await page.route('**/rpc/calendar/readEvents', route => route.abort());
    await page.getByRole('link', { name: 'Cold shower', exact: true }).click();
    await expect(title).toHaveValue('Cold shower');
    const refusedSave = page.waitForResponse('**/rpc/tasks/update');
    await context.clearCookies();
    await title.fill('Warm shower');
    expect((await refusedSave).status()).toBe(401);
    await expect(page).toHaveURL('/sign-in');
    await page.reload();
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(title).toHaveValue('Warm shower');
    await expect.poll(() => readTaskTitlesThroughApi(page)).toEqual(['Warm shower']);
    await page.getByRole('button', { name: 'Back to tasks' }).click();
  });

  await checkScreen(page, 'the bar of a new build', async () => {
    await expect(badge).toBeHidden({ timeout: 10_000 });
    await waitForUpdateBar(page, webDirectory);
  });

  await checkScreen(page, 'the bar of a new build over a task', async () => {
    await page.getByRole('link', { name: 'Warm shower', exact: true }).click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Warm shower');
    await expect(page.getByRole('button', { name: 'Click Here to Update' })).toBeVisible();
  });

  await test.step('the bar reloads the app into the new build', async () => {
    const pageReloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Click Here to Update' }).click();
    await pageReloaded;
    await expect(areas).toBeVisible();
    await expect(page.getByText('A new version of Run My Day is ready.')).toBeHidden();
    expect(await page.evaluate(READ_WAITING_WORKER)).toBe(false);
  });

  await checkScreen(page, 'the message of a build that the server no longer accepts', async () => {
    await stubLowestSupportedVersion(context, '9999.0.0');
    await openAppWithServiceWorker(page);
    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
  });

  await test.step('Reload opens the build that the server accepts', async () => {
    await context.unrouteAll({ behavior: 'ignoreErrors' });
    await publishNewServiceWorkerBuild(webDirectory);
    const pageReloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Reload' }).click();
    await pageReloaded;
    await expect(areas).toBeVisible();
    expect(await page.evaluate(READ_WAITING_WORKER)).toBe(false);
  });
});
