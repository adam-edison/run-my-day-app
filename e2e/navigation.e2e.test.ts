import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { addTask, openPlan } from './_fixtures/tasks';

test.describe('app navigation', () => {
  test('keeps the bottom bar on the screen on a phone while the list scrolls down, up, and to the end', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'bottom-bar@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);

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
