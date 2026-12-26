import { createAccount } from './_fixtures/account';
import { findTaskRows } from './_fixtures/manual-order';
import { createManualView } from './_fixtures/manual-views';
import { addTask } from './_fixtures/routine-run';
import { chooseView } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test.describe('ordering a manual task view with the keyboard', () => {
  test('moves the focused task with Alt and an arrow key, and keeps the focus on its handle', async ({
    page,
  }) => {
    const handle = page.getByLabel('Move Pay rent', { exact: true });
    await createAccount(page, 'manual-order@example.com');
    const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
    const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
    const bank = await addTask(page, { title: 'Call bank', status: 'ready' });
    await createManualView(page, 'My order', [rent.id, milk.id, bank.id]);
    await page.reload();
    await chooseView(page, 'My order');

    await handle.focus();
    await page.keyboard.press('Alt+ArrowDown');
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Pay rent/, /^Call bank/]);
    await expect(handle).toBeFocused();
    await page.keyboard.press('Alt+ArrowDown');
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Call bank/, /^Pay rent/]);
    await page.keyboard.press('Alt+ArrowUp');
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Pay rent/, /^Call bank/]);
  });
});
