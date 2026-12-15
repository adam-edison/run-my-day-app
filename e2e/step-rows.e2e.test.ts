import { fillNewAccount } from './_fixtures/account';
import { rightEdge } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step rows', () => {
  test('fit inside the screen after the window shrinks with the task editor open', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'shrink@example.com', password: 'a-long-test-password' };

    await page.setViewportSize({ width: 1280, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Clean kitchen');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    const stepRows = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    await expect(stepRows).toHaveCount(3);

    await page.setViewportSize({ width: 390, height: 844 });

    for (const stepRow of await stepRows.all()) {
      await expect.poll(() => rightEdge(stepRow)).toBeLessThanOrEqual(390);
    }
  });
});
