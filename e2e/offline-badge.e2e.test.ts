import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { hasNoOverlaps, isBoxAbove, isBoxLeftOf, isInsideScreen, readBox } from './_fixtures/boxes';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/tasks';

test.describe('offline badge', () => {
  test('shows the Offline badge without a reload when the network drops, lists the reason, fits on every page, and clears it when the network returns', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'offline-network@example.com');
    await addTask(page, 'Call the bank');
    const badge = page.getByRole('button', { name: /^Offline/ });
    const dot = page.getByRole('img', { name: 'New offline reason' });
    const reasons = page.getByRole('dialog', { name: 'Offline' });
    const accountButton = page.getByRole('button', { name: 'Account', exact: true });
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();

    await page.getByRole('tab', { name: 'Progress' }).click();
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
    await chooseFromAccountMenu(page, 'Settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('tab', { name: 'Plan' }).click();
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();

    await context.setOffline(true);

    await expect(badge).toBeVisible();
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);
    await page.getByRole('button', { name: 'Back' }).click();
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

    await page.getByRole('tab', { name: 'Progress' }).click();
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);
    await chooseFromAccountMenu(page, 'Settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect.poll(() => isInsideScreen(page, badge)).toBe(true);

    await context.setOffline(false);

    await expect(badge).toBeHidden({ timeout: 10_000 });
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
