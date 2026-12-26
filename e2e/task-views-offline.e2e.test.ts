import { createAccount } from './_fixtures/account';
import { dragTaskOnto, findHandles, findTaskRows } from './_fixtures/manual-order';
import { createManualView, readServerOrder } from './_fixtures/manual-views';
import { addTask as addServerTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { chooseView, closeSheet, openFilters, openViews } from './_fixtures/task-view-tools';
import { listTaskViewNames } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task views offline', () => {
  test('opens, orders, filters, renames, adds, and deletes views offline, and sends every change once back online', async ({
    page,
    context,
    openOtherDevice,
  }, testInfo) => {
    test.setTimeout(60_000);
    const nameField = page.getByLabel('Name', { exact: true });
    await createAccount(page, 'views-offline@example.com');
    const milk = await addServerTask(page, { title: 'Buy milk', status: 'ready' });
    const bank = await addServerTask(page, { title: 'Call bank', status: 'ready' });
    const rent = await addServerTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [milk.id, bank.id, rent.id]);
    await createManualView(page, 'Old list', []);
    await openSignedInAppWithServiceWorker(page);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findHandles(page)).toHaveCount(3);

    await context.setOffline(true);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Call bank/, /^Pay rent/]);

    await dragTaskOnto(page, 'Pay rent', 'Buy milk');
    await expect(page.getByText('Saved on this device.', { exact: true })).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '07-task-dragged-offline');
    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('b');
    await closeSheet(page);
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Call bank/]);
    await expect(page.getByText('Saved on this device.', { exact: true })).toBeVisible();

    const drawer = await openViews(page);
    await drawer.getByRole('button', { name: 'More for My order' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('Errands');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await openViews(page);
    await drawer.getByRole('button', { name: 'More for Old list' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page
      .getByRole('dialog', { name: 'Delete this view?' })
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await chooseView(page, 'All tasks');
    const newFilters = await openFilters(page);
    await newFilters.getByRole('button', { name: 'Add filter' }).click();
    await newFilters.getByLabel('Value').fill('rent');
    await closeSheet(page);
    await page.getByRole('button', { name: 'Save view' }).click();
    await nameField.fill('Bills');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: 'View, Bills, 1 task' })).toBeVisible();

    await page.close();
    const nextTab = await context.newPage();
    await nextTab.goto('/tasks');
    await chooseView(nextTab, 'Bills');
    await expect(findTaskRows(nextTab)).toHaveText([/^Pay rent/]);
    await chooseView(nextTab, 'Errands');
    await expect(findTaskRows(nextTab)).toHaveText([/^Buy milk/, /^Call bank/]);
    const nextDrawer = await openViews(nextTab);
    await expect(nextDrawer.getByRole('button', { name: 'Old list', exact: true })).toHaveCount(0);

    await context.setOffline(false);
    await expect
      .poll(() => listTaskViewNames(nextTab), { timeout: 20_000 })
      .toEqual(['Errands', 'Bills']);
    expect(await readServerOrder(nextTab, 'Errands')).toEqual([
      'Pay rent',
      'Buy milk',
      'Call bank',
    ]);
    const otherDevice = await openOtherDevice();
    await otherDevice.goto('/tasks');
    await chooseView(otherDevice, 'Errands');
    await expect(findTaskRows(otherDevice)).toHaveText([/^Buy milk/, /^Call bank/]);
  });
});
