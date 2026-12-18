import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { hasNoOverlaps, isBoxAbove, isBoxLeftOf, isInsideScreen, readBox } from './_fixtures/boxes';
import {
  answerHealthWithError,
  restoreHealthAnswers,
  returnToForeground,
  stopHealthAnswers,
} from './_fixtures/connection';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('offline badge', () => {
  test('shows Connecting… for at least a second when the app opens, then nothing once the server answers', async ({
    page,
  }) => {
    await createAccount(page, 'offline-connecting@example.com');
    const connecting = page.getByText('Connecting…', { exact: true });

    await page.reload();
    const shownAt = Date.now();

    await expect(connecting).toBeVisible();
    await expect(connecting).toBeHidden();
    expect(Date.now() - shownAt).toBeGreaterThanOrEqual(900);
    await expect(page.getByText('Offline', { exact: true })).toBeHidden();
  });

  test('shows the Offline badge without a reload when the network drops, lists the reason, and clears it when the network returns', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'offline-network@example.com');
    const badge = page.getByRole('button', { name: /^Offline/ });
    const dot = page.getByRole('img', { name: 'New offline reason' });
    const reasons = page.getByRole('dialog', { name: 'Offline' });
    const accountButton = page.getByRole('button', { name: 'Account', exact: true });
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();

    await context.setOffline(true);

    await expect(badge).toBeVisible();
    await expect(dot).toBeVisible();
    await expect
      .poll(async () => isBoxLeftOf(await readBox(badge), await readBox(accountButton)))
      .toBe(true);
    await expect
      .poll(async () => hasNoOverlaps([await readBox(badge), await readBox(accountButton)]))
      .toBe(true);
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);

    await badge.click();

    await expect(reasons.getByRole('listitem')).toHaveText([
      'This device lost the network connection.',
    ]);
    await expect(dot).toBeHidden();
    await expect
      .poll(async () => isBoxAbove(await readBox(badge), await readBox(reasons)))
      .toBe(true);
    await expect.poll(() => isInsideScreen(page, reasons)).toBe(true);

    await page.mouse.click(200, 600);

    await expect(reasons).toBeHidden();
    await expect(badge).toBeVisible();
    await expect(dot).toBeHidden();

    await badge.click();
    await expect(reasons).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(reasons).toBeHidden();

    await context.setOffline(false);

    await expect(badge).toBeHidden({ timeout: 10_000 });
  });

  test('shows a server that is not answering 5 seconds after the health check starts, and clears it within 10 seconds of the server answering', async ({
    page,
  }) => {
    await createAccount(page, 'offline-no-answer@example.com');
    const badge = page.getByRole('button', { name: /^Offline/ });
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();

    await stopHealthAnswers(page);
    await returnToForeground(page);
    const checkedAt = Date.now();

    await expect(badge).toBeVisible({ timeout: 8_000 });
    expect(Date.now() - checkedAt).toBeGreaterThanOrEqual(4_500);
    await badge.click();

    await expect(page.getByRole('dialog', { name: 'Offline' }).getByRole('listitem')).toHaveText([
      'The server is not answering.',
    ]);

    await page.keyboard.press('Escape');
    await restoreHealthAnswers(page);

    await expect(badge).toBeHidden({ timeout: 10_000 });
  });

  test('shows a server problem as a new reason, lists it after the lost network, and clears both', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'offline-problem@example.com');
    const badge = page.getByRole('button', { name: /^Offline/ });
    const dot = page.getByRole('img', { name: 'New offline reason' });
    const reasons = page.getByRole('dialog', { name: 'Offline' });
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();

    await context.setOffline(true);
    await badge.click();
    await page.keyboard.press('Escape');
    await context.setOffline(false);
    await expect(badge).toBeHidden({ timeout: 10_000 });

    await answerHealthWithError(page);
    await returnToForeground(page);

    await expect(dot).toBeVisible();
    await badge.click();
    await expect(reasons.getByRole('listitem')).toHaveText(['The server reported a problem.']);
    await page.keyboard.press('Escape');

    await context.setOffline(true);
    await badge.click();

    await expect(reasons.getByRole('listitem')).toHaveText([
      'This device lost the network connection.',
      'The server reported a problem.',
    ]);
    await expect.poll(() => isInsideScreen(page, reasons)).toBe(true);

    await page.keyboard.press('Escape');
    await restoreHealthAnswers(page);
    await context.setOffline(false);

    await expect(badge).toBeHidden({ timeout: 10_000 });
  });

  test('shows the badge in the top bar of the task editor, History, and Settings when each goes offline', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'offline-screens@example.com');
    const badge = page.getByRole('button', { name: /^Offline/ });
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();

    await context.setOffline(true);

    await expect(badge).toBeVisible();
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);

    await context.setOffline(false);
    await expect(badge).toBeHidden({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Back' }).click();
    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();
    await expect(page.getByLabel('Search history')).toBeVisible();

    await context.setOffline(true);

    await expect(badge).toBeVisible();
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);

    await context.setOffline(false);
    await expect(badge).toBeHidden({ timeout: 10_000 });
    await chooseFromAccountMenu(page, 'Settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

    await context.setOffline(true);

    await expect(badge).toBeVisible();
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);
  });

  test('shows no badge on the sign-in page', async ({ page, context }) => {
    await createAccount(page, 'offline-sign-in@example.com');
    await chooseFromAccountMenu(page, 'Sign out');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await context.setOffline(true);

    await expect(page.getByText('Offline', { exact: true })).toBeHidden();
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();
  });

  test('shows only the lost network when the app opens offline from the service worker', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'offline-open@example.com');
    await openSignedInAppWithServiceWorker(page);
    await page.reload();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();

    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', { name: /^Offline/ }).click();

    await expect(page.getByRole('dialog', { name: 'Offline' }).getByRole('listitem')).toHaveText([
      'This device lost the network connection.',
    ]);
  });
});
