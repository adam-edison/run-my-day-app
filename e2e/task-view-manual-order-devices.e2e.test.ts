import { createAccount } from './_fixtures/account';
import { returnToForeground } from './_fixtures/connection';
import { dragTaskOnto, findHandles, findTaskRows } from './_fixtures/manual-order';
import { createManualView, readServerOrder } from './_fixtures/manual-views';
import { addTask as addServerTask } from './_fixtures/routine-run';
import { chooseView } from './_fixtures/task-view-tools';
import { deleteTaskViewElsewhere } from './_fixtures/task-views';
import { addTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('a manual order on two devices', () => {
  test('keeps an order from another device when a task is added offline here', async ({
    page,
    context,
    openOtherDevice,
  }) => {
    test.setTimeout(60_000);
    await createAccount(page, 'manual-order-devices@example.com');
    const milk = await addServerTask(page, { title: 'Buy milk', status: 'ready' });
    const bank = await addServerTask(page, { title: 'Call bank', status: 'ready' });
    const rent = await addServerTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [milk.id, bank.id, rent.id]);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findHandles(page)).toHaveCount(3);
    const otherDevice = await openOtherDevice();
    await otherDevice.goto('/tasks');
    await chooseView(otherDevice, 'My order');

    await context.setOffline(true);
    await addTask(page, 'Fix sink');
    await expect(findTaskRows(page)).toHaveText([
      /^Buy milk/,
      /^Call bank/,
      /^Pay rent/,
      /^Fix sink/,
    ]);
    await dragTaskOnto(otherDevice, 'Pay rent', 'Buy milk');
    await expect
      .poll(() => readServerOrder(otherDevice, 'My order'))
      .toEqual(['Pay rent', 'Buy milk', 'Call bank']);
    await context.setOffline(false);

    const order = [/^Pay rent/, /^Buy milk/, /^Call bank/, /^Fix sink/];
    await expect(findTaskRows(page)).toHaveText(order, { timeout: 20_000 });
    await returnToForeground(otherDevice);
    await expect(findTaskRows(otherDevice)).toHaveText(order, { timeout: 20_000 });
  });

  test('sends an order again after a server error, and keeps a refused order on the device', async ({
    page,
  }) => {
    await createAccount(page, 'manual-order-refused@example.com');
    const milk = await addServerTask(page, { title: 'Buy milk', status: 'ready' });
    const rent = await addServerTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [milk.id, rent.id]);
    await page.reload();
    await chooseView(page, 'My order');

    await page.route('**/rpc/taskViews/saveManualOrder', route =>
      route.fulfill({ status: 503, body: '' })
    );
    await dragTaskOnto(page, 'Pay rent', 'Buy milk');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/]);
    expect(await readServerOrder(page, 'My order')).toEqual(['Buy milk', 'Pay rent']);
    await page.unroute('**/rpc/taskViews/saveManualOrder');
    await expect
      .poll(() => readServerOrder(page, 'My order'), { timeout: 15_000 })
      .toEqual(['Pay rent', 'Buy milk']);

    const refusal = { defined: false, code: 'BAD_REQUEST', status: 400, message: 'Bad request' };
    await page.route('**/rpc/taskViews/saveManualOrder', route =>
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ json: refusal }),
      })
    );
    await dragTaskOnto(page, 'Buy milk', 'Pay rent');
    await expect(page.getByText('Not saved. The server refused this change.')).toBeVisible();
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Pay rent/]);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Pay rent/]);
  });

  test('keeps the order without handles when another device deletes the view, and saves it as a new view', async ({
    page,
  }) => {
    const saveDialog = page.getByRole('dialog', { name: 'Save view' });
    await createAccount(page, 'manual-order-deleted@example.com');
    const milk = await addServerTask(page, { title: 'Buy milk', status: 'ready' });
    const rent = await addServerTask(page, { title: 'Pay rent', status: 'ready' });
    const viewId = await createManualView(page, 'My order', [rent.id, milk.id]);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findHandles(page)).toHaveCount(2);

    await deleteTaskViewElsewhere(page, viewId);
    await returnToForeground(page);
    await expect(page.getByText('This view was deleted on another device.')).toBeVisible();
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/]);
    await expect(findHandles(page)).toHaveCount(0);

    await page.getByRole('button', { name: 'Save view' }).click();
    await saveDialog.getByLabel('Name').fill('New order');
    await saveDialog.getByRole('button', { name: 'Save' }).click();
    await expect(findHandles(page)).toHaveCount(2);
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/]);
    await expect.poll(() => readServerOrder(page, 'New order')).toEqual(['Pay rent', 'Buy milk']);
  });
});
