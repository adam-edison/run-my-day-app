import { createAccount, fillNewAccount } from './_fixtures/account';
import { hasNoOverlaps, isInsideScreen } from './_fixtures/boxes';
import { loseNextResponse } from './_fixtures/lost-response';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const CREATE_URL = '**/rpc/tasks/create';
const UNCONFIRMED_MESSAGE = 'The server did not confirm the task.';

test.describe('a task save whose response is lost', () => {
  test('keeps one task when the same title is added again, and adds a new task otherwise', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'lost-save@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByLabel('Task title');
    const message = page.getByText(UNCONFIRMED_MESSAGE);
    const refresh = page.getByRole('button', { name: 'Refresh tasks' });
    const payRent = page.getByRole('link', { name: 'Pay rent', exact: true });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await loseNextResponse(page, CREATE_URL);
    await field.fill('Pay rent');
    await field.press('Enter');
    await expect(message).toBeVisible();
    await expect(field).toHaveValue('Pay rent');

    await refresh.click();
    await expect(payRent).toHaveCount(1);
    await expect(field).toHaveValue('Pay rent');

    await field.press('Enter');
    await expect(field).toHaveValue('');
    await expect(payRent).toHaveCount(1);

    await page.reload();
    await expect(payRent).toHaveCount(1);

    await loseNextResponse(page, CREATE_URL);
    await field.fill('Pay rent');
    await field.press('Enter');
    await refresh.click();
    await expect(payRent).toHaveCount(2);

    await loseNextResponse(page, CREATE_URL);
    await field.fill('Call the bank');
    await field.press('Enter');
    await refresh.click();
    await field.fill('Call the bank today');
    await field.press('Enter');
    await expect(field).toHaveValue('');
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Call the bank today', exact: true })).toHaveCount(
      1
    );
  });

  test('keeps one added step after the response to its save is lost and the save is retried', async ({
    page,
  }) => {
    const steps = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    await createAccount(page, 'lost-step-save@example.com');
    await addAndOpenTask(page, 'Clean kitchen');

    await loseNextResponse(page, '**/rpc/tasks/update');
    const lostSave = page.waitForEvent('requestfailed', request =>
      request.url().includes('/rpc/tasks/update')
    );
    await page.getByRole('button', { name: 'Add step' }).click();
    await lostSave;
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toBeVisible();
    await expect(steps).toHaveCount(2);
  });

  for (const size of [
    { width: 1280, height: 800 },
    { width: 393, height: 659 },
  ]) {
    test(`fits the message for a long unconfirmed title at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const account = {
        name: 'Ada',
        email: `lost-save-${size.width}@example.com`,
        password: 'a-long-test-password',
      };
      const field = page.getByLabel('Task title');
      const message = page.getByText(UNCONFIRMED_MESSAGE);
      const refresh = page.getByRole('button', { name: 'Refresh tasks' });
      await page.setViewportSize(size);
      await page.goto('/create-account');
      await fillNewAccount(page, account);
      await page.getByRole('button', { name: 'Create account' }).click();
      await expect(page.getByText('No tasks yet.')).toBeVisible();

      await loseNextResponse(page, CREATE_URL);
      await field.fill(
        'Renew the passport and the international driving permit before the trip '.repeat(3)
      );
      await field.press('Enter');

      await expect(message).toBeVisible();
      expect(await isInsideScreen(page, message)).toBe(true);
      expect(await isInsideScreen(page, refresh)).toBe(true);
      expect(
        hasNoOverlaps([
          await message.boundingBox(),
          await refresh.boundingBox(),
          await field.boundingBox(),
        ])
      ).toBe(true);
    });
  }
});
