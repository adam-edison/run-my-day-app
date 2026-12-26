import { createAccount } from './_fixtures/account';
import { addFirstSort, dragTaskOnto, findHandles, findTaskRows } from './_fixtures/manual-order';
import { createManualView } from './_fixtures/manual-views';
import { addTask } from './_fixtures/routine-run';
import { chooseView, closeSheet } from './_fixtures/task-view-tools';
import { chooseStatus } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('places in a manual task view', () => {
  test('puts the order back with Reset, and never changes the order of another view', async ({
    page,
  }) => {
    await createAccount(page, 'manual-order-reset@example.com');
    const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
    const bank = await addTask(page, { title: 'Call bank', status: 'ready' });
    const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [milk.id, bank.id, rent.id]);
    await createManualView(page, 'Other', [milk.id, bank.id, rent.id]);
    await page.reload();

    await chooseView(page, 'My order');
    await dragTaskOnto(page, 'Pay rent', 'Buy milk');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);
    await chooseView(page, 'Other');
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Call bank/, /^Pay rent/]);

    await chooseView(page, 'My order');
    await expect(page.getByRole('button', { name: 'Reset' })).toHaveCount(0);
    await dragTaskOnto(page, 'Call bank', 'Pay rent');
    await expect(findTaskRows(page)).toHaveText([/^Call bank/, /^Pay rent/, /^Buy milk/]);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);
  });

  test('returns an archived task to its old place, and offers no Manual in the Archived view', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Archive this task?' });
    await createAccount(page, 'manual-order-archive@example.com');
    const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
    const bank = await addTask(page, { title: 'Call bank', status: 'ready' });
    const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [rent.id, bank.id, milk.id]);
    await page.reload();
    await chooseView(page, 'My order');

    await page.getByRole('link', { name: 'Call bank', exact: true }).click();
    await page.getByRole('button', { name: 'Archive task' }).click();
    await dialog.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/]);

    await chooseView(page, 'Archived');
    const sorts = await addFirstSort(page);
    await sorts.getByRole('button', { name: 'Sort field, Title' }).click();
    await expect(page.getByRole('menuitem', { name: 'Status', exact: true })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Manual', exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await closeSheet(page);
    await expect(findHandles(page)).toHaveCount(0);

    await page.getByRole('link', { name: 'Call bank', exact: true }).click();
    await chooseStatus(page, 'Archived', 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Call bank/, /^Buy milk/]);
  });
});
