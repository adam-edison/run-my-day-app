import rootPackage from '../package.json' with { type: 'json' };
import { chooseFromAccountMenu, fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/tasks';

test.describe('app navigation', () => {
  test('closes the account menu by clicking outside it, opens Settings with the server version, moves to Plan and its Tasks tab, opens a task, goes back, and reloads on the tab', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'navigation@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await addTask(page, 'Water plants');

    const tasksTab = page.getByRole('tab', { name: 'Tasks' });
    await expect(tasksTab).toHaveAttribute('aria-selected', 'true');

    const accountButton = page.getByRole('button', { name: 'Account', exact: true });
    await accountButton.click();
    const accountMenu = page.getByRole('menu', { name: 'Account' });
    await expect(accountMenu).toBeVisible();
    const buttonBox = (await accountButton.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    await expect
      .poll(async () => (await accountMenu.boundingBox())?.y ?? 0)
      .toBeGreaterThanOrEqual(buttonBox.y + buttonBox.height);
    await expect
      .poll(async () => {
        const box = (await accountMenu.boundingBox()) ?? { x: 0, width: 0 };
        return Math.abs(box.x + box.width - buttonBox.x - buttonBox.width);
      })
      .toBeLessThanOrEqual(1);

    await page.mouse.click(5, 5);

    await expect(accountMenu).toHaveCount(0);

    await accountButton.click();
    await expect(accountMenu).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(accountMenu).toHaveCount(0);

    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(
      page.getByText(`The server is running version ${rootPackage.version}`)
    ).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Plan pages' })).toHaveCount(0);

    const areas = page.getByRole('tablist', { name: 'Areas' });
    await areas.getByRole('tab', { name: 'Plan' }).click();

    await tasksTab.click();

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page).toHaveURL('/tasks');

    await page.reload();

    await expect(tasksTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('link', { name: 'Water plants', exact: true })).toBeVisible();
  });

  test('keeps the bottom bar on the screen on a phone while the list scrolls down, up, and to the end', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'bottom-bar@example.com',
      password: 'a-long-test-password',
    };
    await page.setViewportSize({ width: 412, height: 915 });

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    for (const title of [
      'One',
      'Two',
      'Three',
      'Four',
      'Five',
      'Six',
      'Seven',
      'Eight',
      'Nine',
      'Ten',
      'Eleven',
      'Twelve',
    ]) {
      await addTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    const areas = page.getByRole('tablist', { name: 'Areas' });
    await expect(areas).toBeVisible();

    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 400);

    await expect(areas).toBeInViewport({ ratio: 1 });

    await page.mouse.wheel(0, -200);

    await expect(areas).toBeVisible();

    await page.mouse.wheel(0, 5000);

    await expect(areas).toBeVisible();
  });
});
