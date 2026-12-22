import { createAccount } from './_fixtures/account';
import { loseNextResponse } from './_fixtures/lost-response';
import { readServerTasks } from './_fixtures/offline';
import { createAccountWithDailyTask } from './_fixtures/repeat-count';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { endsRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('a new task whose server response is lost', () => {
  test('sends the task again and keeps one copy of it on the server', async ({ page }) => {
    const field = page.getByLabel('Task title');
    await createAccount(page, 'lost-save@example.com');
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await loseNextResponse(page, '**/rpc/tasks/create');
    await field.fill('Pay rent');
    await field.press('Enter');

    await expect(field).toHaveValue('');
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(1);
    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title), { timeout: 10_000 })
      .toEqual(['Pay rent']);

    await field.fill('Pay rent');
    await field.press('Enter');

    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title))
      .toEqual(['Pay rent', 'Pay rent']);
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

  test('counts one completion when the response to a completion is lost and it is sent again', async ({
    page,
  }) => {
    await createAccountWithDailyTask(page, 'lost-completion@example.com');

    await loseNextResponse(page, '**/rpc/tasks/complete');
    const resent = page.waitForResponse(
      response => response.url().includes('/rpc/tasks/complete') && response.ok()
    );
    await completeAllSteps(page, 'Ready');
    await resent;

    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');
    const [task] = await readServerTasks(page);
    expect(task?.repeat?.ends).toEqual({ type: 'afterCount', count: 3, completedCount: 1 });
  });
});
