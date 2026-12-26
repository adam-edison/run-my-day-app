import { fillNewAccount } from './_fixtures/account';
import { openStep } from './_fixtures/step-list';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step loop saves', () => {
  test('saves a loop count on the retry after a server error, and shows a loop count set on another device after a reload', async ({
    page,
    openOtherDevice,
  }) => {
    const account = {
      name: 'Ada',
      email: 'loops-tabs@example.com',
      password: 'a-long-test-password',
    };
    const loopButton = page.getByRole('button', { name: /^Change the loop count of / });
    const failedSaves: string[] = [];

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Plank');
    await page.route('**/rpc/tasks/update', async route => {
      if (failedSaves.length === 0) {
        failedSaves.push(route.request().url());
        await route.fulfill({ status: 500, body: '{}' });
        return;
      }
      await route.fallback();
    });

    await openStep(page, 'Plank');
    await loopButton.click();
    await page.keyboard.type('8');
    await page.keyboard.press('Enter');

    await expect.poll(() => failedSaves.length).toBe(1);
    await expect(loopButton).toHaveAccessibleName('Change the loop count of Plank, 8 loops');
    await expect(page.getByText('All changes saved')).toBeVisible();

    const otherDevice = await openOtherDevice();
    await otherDevice.goto(page.url());
    await openStep(otherDevice, 'Plank');
    await otherDevice.getByRole('button', { name: /^Change the loop count of / }).click();
    await otherDevice.keyboard.type('4');
    await otherDevice.keyboard.press('Enter');
    await expect(otherDevice.getByText('All changes saved')).toBeVisible();
    await page.bringToFront();
    await page.reload();

    await expect(page.getByRole('img', { name: 'Loops: 4' })).toBeVisible();
    await expect(page.getByText('1 step, 20 min')).toBeVisible();
  });
});
