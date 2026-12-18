import rootPackage from '../package.json' with { type: 'json' };
import { chooseFromAccountMenu, fillNewAccount } from './_fixtures/account';
import { readBottomBarChanges, startCountingBottomBarChanges } from './_fixtures/bottom-bar';
import { expect, test } from './_fixtures/test-with-server';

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

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    const tasksTab = page.getByRole('tab', { name: 'Tasks 1' });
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
        return Math.round(box.x + box.width);
      })
      .toBe(Math.round(buttonBox.x + buttonBox.width));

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

  test('hides the bottom bar on a phone while scrolling down, shows it on a scroll up, and keeps it hidden at the bottom', async ({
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

    const titleField = page.getByLabel('Task title');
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
      await titleField.fill(title);
      await titleField.press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    const areas = page.getByRole('tablist', { name: 'Areas' });
    await expect(areas).toBeVisible();

    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 400);

    await expect(areas).toHaveCount(0);

    await page.mouse.wheel(0, -200);

    await expect(areas).toBeVisible();

    await page.mouse.wheel(0, 5000);

    await expect(areas).toHaveCount(0);
  });

  test('hides the bottom bar once when a page a little taller than the phone screen is scrolled to its end in steps', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'bottom-bar-end@example.com',
      password: 'a-long-test-password',
    };
    const filters = page.getByLabel('Filters', { exact: true });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await page.setViewportSize({ width: 393, height: 659 });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    const titleField = page.getByLabel('Task title');
    for (const title of ['Water plants', 'Pay rent']) {
      await titleField.fill(title);
      await titleField.press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('reply');
    await expect(page.getByText('No tasks match.')).toBeVisible();
    await expect(areas).toBeVisible();
    await startCountingBottomBarChanges(page);

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 150);
    for (let step = 0; step < 6; step += 1) {
      await page.mouse.wheel(0, 10);
    }

    await expect(areas).toHaveCount(0);
    expect(await readBottomBarChanges(page)).toBe(1);
  });
});
