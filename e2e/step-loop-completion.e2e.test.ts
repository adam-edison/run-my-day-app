import { createAccount } from './_fixtures/account';
import { addTask } from './_fixtures/routine-run';
import { openTask, readGroupedTask } from './_fixtures/step-groups';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('finishing loops in the task editor', () => {
  test('completes a step of 999 loops with one History row for each loop, and History stays usable', async ({
    page,
  }) => {
    await createAccount(page, 'loops-many@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [{ title: 'Jump', estimateSeconds: 1, loopCount: 999 }],
    });
    await openTask(page, task);
    await completeAllSteps(page, 'Ready');
    await expect.poll(async () => (await readGroupedTask(page, task)).status).toBe('done');

    await page.goto('/history');
    await expect(page.getByText('Loop 999 of 999 finished', { exact: true })).toBeVisible();
    expect(await page.getByRole('listitem').count()).toBeLessThanOrEqual(40);
    await page.getByRole('list', { name: 'History' }).hover();
    await page.mouse.wheel(0, 100_000);
    await expect(page.getByText('Loop 1 of 999 finished', { exact: true })).toBeInViewport();
    await page.getByRole('tab', { name: 'Plan' }).click();
    await expect(page).toHaveURL(/\/(tasks|routines)/);
  });
});
