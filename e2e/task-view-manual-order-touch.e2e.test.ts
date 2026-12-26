import { createAccount, fillSignIn } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { dragTaskByTouch, dragTaskOnto, findTaskRows } from './_fixtures/manual-order';
import { createManualView, readServerOrder } from './_fixtures/manual-views';
import { addTask } from './_fixtures/routine-run';
import { chooseView } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test.use({ hasTouch: true });

test.describe('dragging a task by touch, past the top edge, and after the session ends', () => {
  test('drags a task by touch, and then drags the last of 20 tasks to the top in one drag', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const list = page.getByRole('list', { name: 'Tasks', exact: true });
    const taskIds: string[] = [];
    await createAccount(page, 'manual-order-touch@example.com');
    for (let number = 1; number <= 20; number += 1) {
      const title = `Task ${String(number).padStart(2, '0')}`;
      const { id } = await addTask(page, { title, status: 'ready' });
      taskIds.push(id);
    }
    await createManualView(page, 'My order', taskIds);
    await page.reload();
    await chooseView(page, 'My order');

    await dragTaskByTouch(page, 'Task 03', 'Task 01');
    await expect(findTaskRows(page).nth(0)).toHaveText(/^Task 03/);
    await expect(findTaskRows(page).nth(1)).toHaveText(/^Task 01/);
    await expect(findTaskRows(page).nth(2)).toHaveText(/^Task 02/);

    await list.evaluate(scroller => {
      scroller.scrollTop = scroller.scrollHeight;
    });
    const lastHandle = page.getByLabel('Move Task 20', { exact: true });
    await expect(lastHandle).toBeInViewport({ ratio: 1 });
    const listBox = await readBox(list);
    const handle = await readBox(lastHandle);
    const x = handle.x + handle.width / 2;
    await page.mouse.move(x, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, listBox.y + 10, { steps: 10 });
    await expect
      .poll(() => list.evaluate(scroller => scroller.scrollTop), { timeout: 15_000 })
      .toBe(0);
    await page.mouse.up();

    await expect(findTaskRows(page).nth(0)).toHaveText(/^Task 20/);
    await expect(findTaskRows(page).nth(1)).toHaveText(/^Task 03/);
    await expect
      .poll(async () => (await readServerOrder(page, 'My order')).slice(0, 3))
      .toEqual(['Task 20', 'Task 03', 'Task 01']);
  });

  test('still shows and drags every task after a press and a release that reach the app together', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await createAccount(page, 'manual-order-taps@example.com');
    const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
    const bank = await addTask(page, { title: 'Call bank', status: 'ready' });
    const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [milk.id, bank.id, rent.id]);
    await page.reload();
    await chooseView(page, 'My order');

    await page.getByLabel('Move Call bank', { exact: true }).evaluate(handle => {
      const box = handle.getBoundingClientRect();
      const point = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
      const press = { ...point, bubbles: true, pointerId: 1, isPrimary: true, button: 0 };
      handle.dispatchEvent(new PointerEvent('pointerdown', { ...press, buttons: 1 }));
      handle.dispatchEvent(new PointerEvent('pointerup', { ...press, buttons: 0 }));
    });
    await dragTaskOnto(page, 'Pay rent', 'Buy milk');

    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);
    const opacities = await findTaskRows(page).evaluateAll(rows =>
      rows.map(
        row => getComputedStyle(row.closest('[role="listitem"]')?.parentElement ?? row).opacity
      )
    );
    expect(opacities).toEqual(['1', '1', '1']);
  });

  test('sends an order that was dragged after the session ended, once the user signs in again', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'manual-order-session@example.com',
      password: 'a-long-test-password',
    };
    await createAccount(page, account.email);
    const milk = await addTask(page, { title: 'Buy milk', status: 'ready' });
    const rent = await addTask(page, { title: 'Pay rent', status: 'ready' });
    await createManualView(page, 'My order', [milk.id, rent.id]);
    await page.reload();
    await chooseView(page, 'My order');

    await context.clearCookies();
    await dragTaskOnto(page, 'Pay rent', 'Buy milk');
    await expect(page).toHaveURL(/\/sign-in/);
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();

    await expect
      .poll(() => readServerOrder(page, 'My order'), { timeout: 15_000 })
      .toEqual(['Pay rent', 'Buy milk']);
  });
});
